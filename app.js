if(window.BarcodeDetectionAPI&&BarcodeDetectionAPI.setZXingModuleOverrides){
  BarcodeDetectionAPI.setZXingModuleOverrides({
    locateFile:(p,prefix)=>p.endsWith(".wasm")?new URL("vendor/zxing_reader.wasm",location.href).href:prefix+p
  });
}

const FORMATS=["ean_13","ean_8","upc_a","upc_e"];
const $=id=>document.getElementById(id);
let stream=null,loop=null,busy=false;

function say(t,bad){const e=$("st");e.textContent=t;e.className="st on"+(bad?" bad":"")}
function clearSay(){$("st").className="st"}

async function startScan(){
  if(stream)return stopScan();
  if(!window.isSecureContext)return say("Le scan exige une connexion sécurisée en https.",true);
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return say("Ce navigateur ne donne pas accès à la caméra. Utilise la saisie du code.",true);
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}}});
  }catch(e){
    const m=e&&e.name==="NotAllowedError"?"Accès à la caméra refusé. Autorise-le dans les réglages du navigateur, ou saisis le code à la main.":"Caméra indisponible : "+(e&&e.name||"erreur")+". Tu peux saisir le code à la main.";
    return say(m,true);
  }
  const v=$("vid");v.srcObject=stream;
  try{await v.play()}catch(e){}
  $("cam").classList.add("on");$("scan").textContent="Arrêter le scan";clearSay();
  let det;
  try{det=new BarcodeDetector({formats:FORMATS})}catch(e){
    try{det=new BarcodeDetector()}catch(e2){stopScan();return say("Décodeur indisponible sur ce navigateur. Saisis le code à la main.",true)}
  }
  const tick=async()=>{
    if(!stream)return;
    if(!busy&&v.readyState>=2){
      busy=true;
      try{
        const r=await det.detect(v);
        if(r&&r.length){
          const code=r[0].rawValue.replace(/\D/g,"");
          if(code.length>=8){stopScan();lookup(code);return}
        }
      }catch(e){}
      busy=false;
    }
    loop=requestAnimationFrame(tick);
  };
  loop=requestAnimationFrame(tick);
}

function stopScan(){
  if(loop)cancelAnimationFrame(loop);loop=null;busy=false;
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  $("vid").srcObject=null;$("cam").classList.remove("on");$("scan").textContent="Scanner un code-barres";
}

const CHAMPS=["code","product_name","product_name_fr","brands","quantity","nutriscore_grade","nova_group","additives_tags","ingredients_text","ingredients_text_fr","labels_tags","ingredients_analysis_tags","ecoscore_grade","completeness"].join(",");

async function lookup(code){
  say("Recherche du produit "+code+"…");
  let d;
  try{
    const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json?fields="+CHAMPS,{headers:{Accept:"application/json"}});
    d=await r.json();
  }catch(e){
    return say("Impossible de joindre Open Food Facts. Vérifie ta connexion, ou saisis les ingrédients à la main.",true);
  }
  const p=d&&d.product;
  if(!p||d.status===0||d.status_verbose==="product not found"){
    $("res").innerHTML="";
    return say("Ce produit n'est pas encore dans Open Food Facts (code "+code+"). Tu peux saisir sa liste d'ingrédients à la main, et l'ajouter ensuite à la base.",true);
  }
  clearSay();
  rendreProduit(p);
}

function texteIng(p){
  const t=p.ingredients_text_fr||p.ingredients_text||"";
  const add=(p.additives_tags||[]).map(x=>" "+String(x).replace(/^[a-z]{2}:/,"").toUpperCase()+" ").join(" ");
  return t+" "+add;
}

const NSNOTE={a:"meilleure qualité nutritionnelle",b:"bonne qualité nutritionnelle",c:"qualité nutritionnelle moyenne",d:"qualité nutritionnelle médiocre",e:"qualité nutritionnelle la plus faible"};
const LABELS=[
 ["en:organic","Bio certifié"],["fr:ab-agriculture-biologique","Bio (AB)"],["en:eu-organic","Bio européen"],
 ["en:fair-trade","Commerce équitable"],["en:fairtrade-international","Fairtrade"],["fr:bio-equitable","Bio équitable"],
 ["en:max-havelaar","Max Havelaar"],["en:msc","Pêche certifiée MSC"],["en:asc","Aquaculture certifiée ASC"],
 ["en:rainforest-alliance","Rainforest Alliance"],["en:palm-oil-free","Sans huile de palme"],["en:vegan","Végane"],["en:vegetarian","Végétarien"]
];

function rendreProduit(p){
  const nom=p.product_name_fr||p.product_name||"Produit sans nom",
        r=analyse(texteIng(p)),
        tous=[...r.add,...r.mar].sort((a,b)=>a.niv-b.niv),
        n=tous.length,
        ns=(p.nutriscore_grade||"").toLowerCase(),
        nova=p.nova_group,
        sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  let h="";

  h+='<section class="bloc prod"><h2>'+esc(nom)+"</h2>";
  const mk=[p.brands,p.quantity].filter(Boolean).join(" · ");
  if(mk)h+='<p class="mk">'+esc(mk)+"</p>";
  h+='<div class="scores">';
  h+='<div class="sc"><span class="lb">Nutri-Score</span><span class="vl">'+(ns?ns.toUpperCase():"non calculé")+'</span><span class="nt">'+(NSNOTE[ns]||"données nutritionnelles incomplètes")+"</span></div>";
  h+='<div class="sc"><span class="lb">Transformation</span><span class="vl">'+(nova?"Groupe "+nova:"non calculé")+'</span><span class="nt">'+(nova==4?"ultra-transformé":nova==3?"transformé":nova==2?"ingrédient culinaire":nova==1?"peu ou pas transformé":"catégorie ou ingrédients manquants")+"</span></div>";
  h+="</div>";
  const lb=[];
  const tg=[].concat(p.labels_tags||[],p.ingredients_analysis_tags||[]);
  for(const [k,v] of LABELS){if(tg.includes(k)&&!lb.includes(v))lb.push(v)}
  if(lb.length)h+='<div class="lab">'+lb.map(x=>"<span>"+esc(x)+"</span>").join("")+"</div>";
  h+="</section>";

  if(sansIng){
    h+='<section class="bloc"><h2>Liste d\'ingrédients absente</h2><p class="muted">Open Food Facts ne connaît pas encore la liste d\'ingrédients de ce produit, donc aucun additif ne peut être repéré. Ce n\'est pas un bon signe de qualité, seulement une fiche incomplète. Recopie la liste à la main, ou photographie l\'étiquette dans l\'application Open Food Facts pour compléter la base.</p></section>';
  } else if(n===0){
    h+='<section class="bloc"><h2>Aucun marqueur repéré</h2><p class="muted">La liste d\'ingrédients connue ne contient aucun additif ni ingrédient d\'usage industriel que cette application sache reconnaître. Vérifie tout de même sur l\'emballage : la fiche peut être partielle ou dater.</p></section>';
  } else {
    h+=bandeau(tous,n);
  }

  if(r.mel.length){
    h+='<section class="bloc mel"><h2>Combinaison repérée</h2><p class="muted">Les additifs sont presque toujours évalués un par un, faute de données sur leurs effets quand ils sont avalés ensemble. Les travaux sur les mélanges sont récents, et ce produit correspond à un profil identifié.</p>';
    r.mel.forEach((m,j)=>{h+=fiche(m,"m"+j)});
    h+="</section>";
  }
  if(n)h+=liste(tous);
  h+=pied(p);
  poser(h);
}

function rendreTexte(txt){
  const r=analyse(txt),tous=[...r.add,...r.mar].sort((a,b)=>a.niv-b.niv),n=tous.length;
  let h="";
  if(n===0)h+='<section class="bloc"><h2>Aucun marqueur repéré</h2><p class="muted">Cette liste ne contient aucun additif ni ingrédient d\'usage industriel que l\'application sache reconnaître. Cela ne veut pas dire que le produit soit peu transformé : la liste peut être incomplète, mal recopiée, ou contenir une formulation non encore couverte.</p></section>';
  else h+=bandeau(tous,n);
  if(r.mel.length){
    h+='<section class="bloc mel"><h2>Combinaison repérée</h2><p class="muted">Les additifs sont presque toujours évalués un par un. Ce produit correspond à un profil de mélange identifié par la recherche.</p>';
    r.mel.forEach((m,j)=>{h+=fiche(m,"m"+j)});
    h+="</section>";
  }
  if(n)h+=liste(tous);
  h+=pied(null);
  poser(h);
}

function bandeau(tous,n){
  const n1=tous.filter(x=>x.niv===1).length,n2=tous.filter(x=>x.niv===2).length,n3=tous.filter(x=>x.niv===3).length;
  return '<section class="bloc"><h2>Degré de transformation</h2><p class="gr">Groupe NOVA 4 · aliment ultra-transformé</p><p class="muted">Au moins un marqueur d\'ultra-transformation est présent, ce qui suffit à classer le produit en groupe 4 selon la règle de la classification NOVA. '+n+" marqueur"+(n>1?"s":"")+" repéré"+(n>1?"s":"")+'.</p><div class="tally">'+
  (n1?'<span class="tv"><span class="pa pa-n1"></span>'+n1+" établi"+(n1>1?"s":"")+"</span>":"")+
  (n2?'<span class="tv"><span class="pa pa-n2"></span>'+n2+" convergent"+(n2>1?"s":"")+"</span>":"")+
  (n3?'<span class="tv"><span class="pa pa-n3"></span>'+n3+" à confirmer</span>":"")+"</div></section>";
}
function liste(tous){
  let h='<section class="bloc"><h2>Ce que l\'on sait de chaque marqueur</h2><p class="muted">Classés du plus établi au plus incertain. Touche une ligne pour tout lire.</p>';
  tous.forEach((o,j)=>{h+=fiche(o,j)});
  return h+"</section>";
}
function pied(p){
  let h='<section class="bloc alt"><h2>Le réflexe utile</h2><p>Plutôt que d\'écarter un produit, compare-le à ses voisins du même rayon : dans une même catégorie, choisis le meilleur Nutri-Score et la liste d\'ingrédients la plus courte. C\'est la recommandation constante des équipes qui publient ces travaux, et la seule qui transforme l\'information en choix possible.</p></section>';
  if(p){
    const c=Math.round((p.completeness||0)*100);
    h+='<section class="bloc"><h2>Fiabilité de la fiche</h2><p class="muted">Fiche Open Food Facts complétée à '+c+" %. Une fiche incomplète peut masquer des ingrédients. Vérifie sur l'emballage avant de conclure.</p>";
    if(p.code)h+='<p class="muted"><a href="https://world.openfoodfacts.org/product/'+esc(p.code)+'">Voir ou corriger cette fiche sur Open Food Facts</a></p>';
    h+="</section>";
  }
  return h;
}
function poser(h){
  const el=$("res");el.innerHTML=h;
  el.querySelectorAll(".fh").forEach(b=>{
    b.addEventListener("click",()=>{
      const open=b.getAttribute("aria-expanded")==="true";
      b.setAttribute("aria-expanded",open?"false":"true");
      b.nextElementSibling.hidden=open;
      b.querySelector(".fc").textContent=open?"+":"−";
    });
  });
  el.scrollIntoView({behavior:"smooth",block:"start"});
}

$("scan").addEventListener("click",startScan);
$("tcode").addEventListener("click",()=>{$("mcode").classList.toggle("on");$("ming").classList.remove("on");clearSay()});
$("ting").addEventListener("click",()=>{$("ming").classList.toggle("on");$("mcode").classList.remove("on");clearSay()});
$("gocode").addEventListener("click",()=>{
  const v=$("code").value.replace(/\D/g,"");
  if(v.length<8)return say("Un code-barres compte au moins 8 chiffres.",true);
  lookup(v);
});
$("going").addEventListener("click",()=>{
  const v=$("ing").value.trim();
  if(!v)return say("Entre d'abord une liste d'ingrédients.",true);
  clearSay();rendreTexte(v);
});
$("code").addEventListener("keydown",e=>{if(e.key==="Enter")$("gocode").click()});
window.addEventListener("pagehide",stopScan);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopScan()});
