function norm(s){return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[’']/g,"'").replace(/\s+/g," ")}
function codes(t){const s=new Set();let m;const r=/\be\s?-?\s?(\d{3,4})\s?([a-z]{1,2})?\b/g;while((m=r.exec(t))!==null){s.add("e"+m[1]);if(m[2])s.add("e"+m[1]+m[2])}return s}
function hit(entry,t,cs){for(const k of entry.k){if(/^e\d/.test(k)){if(cs.has(k))return k}else if(t.includes(k))return k}return null}

function analyse(raw){
  const t=norm(raw),cs=codes(t),out={add:[],mar:[],mel:[],cs:cs};
  for(const a of ADDITIFS){const h=hit(a,t,cs);if(h){out.add.push(a);
    const ec=a.ec||a.k.filter(k=>/^e\d/.test(k));
    if(!/^e\d/.test(h)&&ec.length<=2){for(const k of ec)cs.add(k)}}}
  for(const m of MARQUEURS){const h=hit(m,t,cs);if(h)out.mar.push(m)}
  for(const x of MELANGES){const f=x.codes.filter(c=>cs.has(c));if(f.length>=x.seuil)out.mel.push({...x,trouves:f})}
  return out
}

const DATE_VERIF="15 décembre 2026";
const LIEN_ERREUR="https://github.com/frelardinois-byte/se-nourrir-informe/issues/new";
function pied_fiche(){return '<p class="vfd">Vérifié le '+DATE_VERIF+' &middot; <a href="'+LIEN_ERREUR+'">signaler une erreur</a></p>'}
const NIV={1:{t:"Établi",c:"n1",d:"reconnu par une autorité publique"},2:{t:"Convergent",c:"n2",d:"plusieurs types de preuves concordent"},3:{t:"Signal à confirmer",c:"n3",d:"une seule étude ou données précliniques"}};

function plus(t,c){return '<details class="plus"><summary>'+t+'</summary><div class="dc">'+c+"</div></details>"}
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}

function fiche(o,i){
  const n=NIV[o.niv];
  return `<article class="f f${o.niv}">
  <button class="fh" aria-expanded="false" data-i="${i}">
    <span class="pa pa-${n.c}" aria-hidden="true"></span>
    <span class="ft"><span class="fn">${esc(o.nom)}</span><span class="fl">${n.t}${o.fam?" &middot; "+esc(o.fam).toLowerCase():""}</span></span>
    <span class="fc" aria-hidden="true">+</span>
  </button>
  <div class="fb" hidden>
    <h4>Ce que c'est</h4><p>${esc(o.quoi)}</p>
    <h4>Ce qui est associé</h4><p>${esc(o.assoc)}</p>
    <h4>Pourquoi ce niveau</h4><p>${esc(o.pourquoi)}</p>
    <h4>Qui a financé l'étude</h4><p>${esc(o.fin)}</p>
    <h4>Ce qui est contesté</h4><p>${esc(o.cont)}</p>
    ${pied_fiche()}
  </div></article>`
}
