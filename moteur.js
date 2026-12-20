function norm(s){return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[’']/g,"'").replace(/\s+/g," ")}
/* Un « E » suivi d'un nombre n'est pas toujours un code d'additif :
   « vitamine E 300 mg » et « vitamine E 100 % AJR » n'en sont pas. On écarte
   donc ce qui est précédé de « vitamine » et ce qui est suivi d'une unité. */
const UNITE=/^\s*(mg|µg|ug|kcal|kj|kg|ml|cl|dl|ui|%|g|l)\b/;
function codes(t){
  const s=new Set();let m;const r=/(^|[^a-z0-9])e\s?-?\s?(\d{3,4})/g;
  while((m=r.exec(t))!==null){
    const avant=t.slice(Math.max(0,m.index-12),m.index+m[1].length);
    if(/\bvit(?:amines?|\.)?\s*$/.test(avant))continue;
    const apres=t.slice(r.lastIndex,r.lastIndex+10);
    if(UNITE.test(apres))continue;
    s.add("e"+m[2]);
    const suf=apres.match(/^\s?([a-z]{1,2})\b/);
    if(suf)s.add("e"+m[2]+suf[1]);
  }
  return s;
}
function hit(entry,t,cs){for(const k of entry.k){if(/^e\d/.test(k)){if(cs.has(k))return k}else if(t.includes(k))return k}return null}

function analyse(raw){
  const t=norm(raw),cs=codes(t),inf=new Set(),out={add:[],mar:[],mel:[],cs:cs,inf:inf};
  for(const a of ADDITIFS){const h=hit(a,t,cs);if(h){out.add.push(a);
    const ec=a.ec||a.k.filter(k=>/^e\d/.test(k));
    /* Un ingrédient reconnu par son nom ne vaut qu'un seul code. « Carraghénanes »
       engendrait E407 et E407a, deux additifs distincts dont un seul peut être là :
       le total gonflé déclenchait un profil de mélange sur une substance inventée. */
    if(!/^e\d/.test(h)&&ec.length&&ec.length<=2&&!cs.has(ec[0])){cs.add(ec[0]);inf.add(ec[0])}}}
  for(const m of MARQUEURS){const h=hit(m,t,cs);if(h)out.mar.push(m)}
  for(const x of MELANGES){const f=x.codes.filter(c=>cs.has(c));if(f.length>=x.seuil)out.mel.push({...x,trouves:f,deduits:f.filter(c=>inf.has(c))})}
  return out
}

const DATE_VERIF="15 décembre 2026";
const LIEN_ERREUR="https://github.com/frelardinois-byte/se-nourrir-informe/issues/new";
function pied_fiche(){return '<p class="vfd">Vérifié le '+DATE_VERIF+' &middot; <a href="'+LIEN_ERREUR+'">signaler une erreur</a></p>'}
const NIV={1:{t:"Établi",c:"n1",d:"reconnu par une autorité publique"},2:{t:"Convergent",c:"n2",d:"plusieurs types de preuves concordent"},3:{t:"Signal à confirmer",c:"n3",d:"une seule étude ou données précliniques"}};

function plus(t,c){return '<details class="plus"><summary>'+t+'</summary><div class="dc">'+c+"</div></details>"}
function esc(x){return String(x==null?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}

/* ---- Second axe : ce qui est en jeu. Jamais fusionné avec le niveau de preuve. ---- */
function enjeuxDe(o){
  if(typeof ENJEUX==="undefined"||!o||!o.k)return null;
  const e=ENJEUX[o.k[0]];
  if(!e)return null;
  const anses=(typeof ANSES_INT!=="undefined")&&o.k.some(k=>ANSES_INT.indexOf(k)>=0);
  return {enj:e.enj||[],txt:e.txt||"",anses:anses};
}
/* Étiquettes pour un code précis. Une fiche de regroupement hétérogène (het)
   ne transmet jamais ses étiquettes à ses codes : seule une entrée ENJ_CODE le fait. */
function enjeuxPourCode(code,ficheDuCode){
  const c=String(code).toLowerCase();
  if(typeof ENJ_CODE!=="undefined"&&ENJ_CODE[c])return ENJ_CODE[c];
  if(!ficheDuCode||typeof ENJEUX==="undefined")return [];
  const e=ENJEUX[ficheDuCode.k[0]];
  if(!e||e.het)return [];
  return e.enj||[];
}
const ANSES_TXT="L'ANSES range cet additif parmi ses \u00ab additifs d'int\u00e9r\u00eat \u00bb (rapport Oqali, valid\u00e9 le 6 septembre 2019). Quatre crit\u00e8res y conduisent : une dose d\u00e9pass\u00e9e par une partie des consommateurs, une dose fix\u00e9e sans quantit\u00e9 maximale d'incorporation, une dose abaiss\u00e9e apr\u00e8s r\u00e9\u00e9valuation de l'EFSA entre 2011 et 2015, ou l'existence av\u00e9r\u00e9e d'au moins une dimension nanom\u00e9trique. Le drapeau signale un additif \u00e0 suivre, pas un additif plus grave.";
function blocEnjeu(o){
  const e=enjeuxDe(o);
  if(!e)return "";
  let h='<h4>Ce qui est en jeu</h4>';
  if(e.enj.length)h+='<p class="enjl">'+e.enj.map(x=>'<span class="enjt">'+esc(x)+'</span>').join("")+'</p>';
  if(e.txt)h+="<p>"+esc(e.txt)+"</p>";
  if(e.anses)h+='<p class="ans">'+esc(ANSES_TXT)+"</p>";
  const defs=e.enj.filter(x=>typeof ENJ_VOC!=="undefined"&&ENJ_VOC[x])
    .map(x=>"<p><b>"+esc(x)+"</b> &mdash; "+esc(ENJ_VOC[x])+"</p>").join("");
  if(defs)h+=plus("Ce que veulent dire ces mots",defs);
  return h;
}

function fiche(o,i){
  const n=NIV[o.niv];
  const ej=enjeuxDe(o);
  const lgn=(ej&&ej.enj.length)?'<span class="fe">En jeu : '+ej.enj.map(esc).join(" &middot; ")+"</span>":"";
  return `<article class="f f${o.niv}">
  <button class="fh" aria-expanded="false" data-i="${i}">
    <span class="pa pa-${n.c}" aria-hidden="true"></span>
    <span class="ft"><span class="fn">${esc(o.nom)}</span><span class="fl">${n.t}${o.fam?" &middot; "+esc(o.fam).toLowerCase():""}</span>${lgn}</span>
    <span class="fc" aria-hidden="true">+</span>
  </button>
  <div class="fb" hidden>
    <h4>Ce que c'est</h4><p>${esc(o.quoi)}</p>
    ${blocEnjeu(o)}
    <h4>Ce qui est associé</h4><p>${esc(o.assoc)}</p>
    <h4>Pourquoi ce niveau</h4><p>${esc(o.pourquoi)}</p>
    <h4>Qui a financé l'étude</h4><p>${esc(o.fin)}</p>
    <h4>Ce qui est contesté</h4><p>${esc(o.cont)}</p>
    ${pied_fiche()}
  </div></article>`
}
