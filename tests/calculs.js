/* Non-régression sur quatre calculs qui affichaient un chiffre faux.
   Lancer : node tests/calculs.js */
const fs=require("fs"),path=require("path"),R=path.join(__dirname,"..");
const lire=f=>fs.readFileSync(path.join(R,f),"utf8");

/* app.js suppose un DOM. On n'en extrait que les deux fonctions testées. */
const srcApp=lire("app.js");
const extrait=nom=>{
  const i=srcApp.indexOf("function "+nom+"(");
  if(i<0)throw new Error(nom+" introuvable dans app.js");
  let d=0,j=srcApp.indexOf("{",i);
  for(let k=j;k<srcApp.length;k++){
    if(srcApp[k]==="{")d++;else if(srcApp[k]==="}"){d--;if(!d)return srcApp.slice(i,k+1)}
  }
  throw new Error(nom+" : accolade non refermée");
};
const prelude=[
  srcApp.match(/const U_MASSE=[^;]+;/)[0],
  srcApp.match(/const U_RE="[^"]+";/)[0],
  srcApp.match(/const PAS_LIQUIDE=[^;]+;/)[0],
].join("\n");

const env=new Function(
  lire("data.js")+lire("moteur.js")+prelude+extrait("qteGrammes")+extrait("estBoisson")
  +";return{qteGrammes,estBoisson,codes,norm,analyse}")();

let ko=0;
const eq=(titre,obtenu,attendu)=>{
  const a=JSON.stringify(obtenu),b=JSON.stringify(attendu);
  if(a!==b){ko++;console.log("ÉCHEC  "+titre+"\n       obtenu   "+a+"\n       attendu  "+b)}
};

/* 1. Multipacks : le multiplicateur était ignoré, le prix aux 100 g
      se trouvait multiplié par le nombre d'unités. */
eq("6 x 33 cl",        env.qteGrammes("6 x 33 cl"), 1980);
eq("4x125g",           env.qteGrammes("4x125g"), 500);
eq("2 x 200 g",        env.qteGrammes("2 x 200 g"), 400);
eq("125 g x 4",        env.qteGrammes("125g x 4"), 500);
eq("6×25 cl (×)",      env.qteGrammes("6\u00d725 cl"), 1500);
eq("total avant parenthèse", env.qteGrammes("75 cl (6x12,5 cl)"), 750);
eq("quantité simple",  env.qteGrammes("500 g"), 500);
eq("virgule décimale", env.qteGrammes("1,5 kg"), 1500);
eq("cc vaut 1 ml",     env.qteGrammes("20 cc"), 20);
eq("rien à lire",      env.qteGrammes("lot de 3"), null);
eq("vide",             env.qteGrammes(""), null);
/* Plutôt rien qu'un chiffre faux quand le « x » n'a pas été compris. */
eq("x non interprété", env.qteGrammes("pack x assorti 250 g"), null);

/* 2. Les poudres recevaient les seuils des liquides sous « pour 100 ml ». */
const cat=t=>env.estBoisson({categories_tags:t});
eq("préparations",     cat(["en:beverage-preparations"]), false);
eq("boissons instantanées", cat(["en:instant-drinks"]), false);
eq("cacao en poudre",  cat(["en:beverages","en:cocoa-powders"]), false);
eq("sirop",            cat(["en:beverages","en:syrups"]), false);
eq("soda",             cat(["en:sodas"]), true);
eq("eau",              cat(["en:waters"]), true);
eq("jus",              cat(["en:juices"]), true);
eq("biscuit",          cat(["en:biscuits"]), false);

/* 3. « vitamine E 300 » était lu comme l'additif E300. */
const c=t=>[...env.codes(env.norm(t))].sort();
eq("vitamine E 300 mg",   c("vitamine E 300 mg"), []);
eq("vitamine E 100 %",    c("riche en vitamine E 100 % AJR"), []);
eq("vit. E 400 UI",       c("vit. E 400 UI"), []);
eq("vrai conservateur",   c("conservateur E300"), ["e300"]);
eq("code avec lettre",    c("colorant E150a"), ["e150","e150a"]);
eq("code espacé",         c("sans E 471"), ["e471"]);
eq("suffixe séparé",      c("E 160 b"), ["e160","e160b"]);

/* 4. Un ingrédient nommé engendrait deux codes E, et le total gonflé
      déclenchait un profil de mélange sur une substance inventée. */
const a=env.analyse("Eau, sucre, carraghenanes, gomme de guar, amidon modifie");
eq("carraghénanes : un seul code", [...a.cs].filter(x=>/^e407/.test(x)), ["e407"]);
eq("pas de profil sur deux substances", a.mel.length, 0);
const b=env.analyse("E407, E412, E415, E440");
eq("profil sur codes déclarés", b.mel.length>0, true);

console.log(ko? "\n"+ko+" cas en échec." : "Tous les cas passent.");
process.exit(ko?1:0);
