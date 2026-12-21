# État des lieux d'Ethiket — 21 décembre 2026

Ce document existe pour qu'une conversation neuve n'ait pas à redécouvrir ce
qui est déjà connu. Entre le 15 et le 21 décembre 2026, l'application a été
relue par trois relectures indépendantes, sous trois angles : la hiérarchie
des preuves et des sources, la pédagogie et la clarté, la cohérence avec la
charte et les risques juridiques. Une quatrième, sur la forme et
l'accessibilité, s'est interrompue sur une limite de forfait et n'a pas rendu
de rapport.

Ce qui suit distingue **ce qui a été corrigé et vérifié dans le code** de **ce
qui reste ouvert**. L'état de chaque point a été recontrôlé dans le dépôt le
21 décembre, commit `f0ca460`. Ne pas se fier à ce document seul : il vieillit.

---

## 1. Où se trouve quoi

| Fichier | Rôle |
|---|---|
| `CHARTE.md` | La loi du projet. En cas de divergence avec le code, le signaler plutôt que trancher. |
| `index.html` | Structure et tout le CSS en ligne. La règle qui masque des blocs en vue rapide est autour de la ligne 203. |
| `app.js` | Scanner, appels Open Food Facts, rendu de tous les blocs. |
| `moteur.js` | `norm`, `codes`, `hit`, `analyse`, `fiche`, `blocEnjeu`. Le cœur de la détection. |
| `data.js` | 29 fiches d'additifs, 8 marqueurs, 2 mélanges, et `ROLES` (à quoi sert l'additif au fabricant). |
| `enjeux.js` | Second axe : ce qui est en jeu. Vocabulaire fermé `ENJ_VOC`, liste ANSES, `ENJ_CODE`. |
| `groupes.js` | Marques, groupes, dossiers judiciaires, pratiques vertueuses. |
| `labels.js` | 25 fiches de labels. |
| `incertitudes.html` | Les questions ouvertes, avec ce qui trancherait et où chercher. |
| `filieres.html` | Travail agricole en Europe. Rien n'y est accroché à un produit, volontairement. |
| `tests/` | `marques.js`, `securite.js`, `calculs.js`. Les trois doivent passer avant publication. |

Dépôt : <https://github.com/frelardinois-byte/se-nourrir-informe>

---

## 2. Règles de méthode, nées d'erreurs réelles

Ces règles ne sont pas des principes abstraits : chacune vient d'une faute
commise dans ce projet.

1. **Ne jamais attribuer à une agence un propos qu'elle n'a pas tenu.** La
   formule « risque élevé selon l'EFSA » traduisait un champ calculé par Open
   Food Facts. L'EFSA ne publie aucun classement de ce type.
2. **Vérifier chaque dose et chaque conclusion sur l'avis d'origine.** Sur
   huit entrées recontrôlées, trois étaient fausses, dont une conclusion
   d'agence purement inversée.
3. **« ADI not specified » et « no ADI could be established » disent le
   contraire l'une de l'autre.** La première est une conclusion positive : la
   dose chiffrée est jugée inutile. La seconde signale un manque de données.
   Les confondre range dans la case inquiétante ce que l'agence a rassuré.
4. **Ne pas annoncer une correction sans l'avoir relue.** Un remplacement
   peut échouer silencieusement sur une apostrophe échappée.
5. **Ce qui n'a pas été vérifié va dans `incertitudes.html`**, pas dans
   l'application.
6. **Un rapport de relecture n'est pas une source.** Vérifier ses affirmations
   avant d'écrire quoi que ce soit dans le code.
7. **Toute correction de calcul s'accompagne d'un test dans `tests/`**, et le
   rendu est contrôlé dans les quatre combinaisons : clair/sombre ×
   vue rapide/vue complète.

---

## 3. Corrigé et vérifié

### Faits et niveaux de preuve
- **Sorbates E200/E202** : la dose de 3 mg/kg de 2015 et l'étiquette « Dose
  dépassée » affichaient une conclusion inversée. L'EFSA a relevé la dose à
  11 mg/kg le 1er mars 2019 et conclu qu'elle n'est pas dépassée.
- **Six additifs sortis de « Non tranché »** vers « DJA jugée inutile » :
  E412, E414, E440, E460–E466, E471. Vérifiés un par un sur l'avis. Les
  tocophérols E306–E309 restent en « Non tranché », où c'est exact.
- **Deux attributions interdites retirées** (phosphates, glutamates).
- **Acides gras trans** passés en niveau 1 : la fiche décrivait déjà la
  définition du niveau « établi » tout en affichant le niveau 2.
- **Polysorbate 80** descendu en niveau 3 : aucune donnée humaine en
  population, ce que la fiche reconnaissait elle-même.
- **Deux financements requalifiés** : on ne déclare pas le financement d'une
  étude dont la fiche admet qu'elle n'a pas été lue.

### Sécurité et exactitude du code
- **`esc()`** n'échappait pas les guillemets : exécution de code arbitraire
  depuis Open Food Facts, base publiquement modifiable. Couvert par
  `tests/securite.js`.
- **`groupeDe()`** rattachait par sous-chaîne : « Prince de Bretagne »
  recevait l'amende de Mondelez, « Kinder » allait à Mars via « kind ».
  Couvert par `tests/marques.js`.
- **Groupe NOVA** était écrit en dur à 4. Le groupe réel est affiché, attribué
  à Open Food Facts, et la divergence avec les marqueurs d'Ethiket est dite
  en toutes lettres quand elle existe.
- **Multipacks** : « 6 × 33 cl » valait 330 g au lieu de 1980, le prix aux
  100 g était multiplié par le nombre d'unités.
- **Poudres** jugées comme des liquides, avec la mention « pour 100 ml »
  apposée sur des grammes.
- **« vitamine E 300 mg »** était lu comme l'additif E300, et « vitamine E
  100 % » comme la curcumine.
- **Carraghénanes** engendraient E407 et E407a, et ce total gonflé déclenchait
  un profil de mélange sur un additif inventé.
- Les trois derniers sont couverts par `tests/calculs.js` (30 cas).

### Charte et présentation
- Le mot **« crime »**, que la charte s'interdit à l'article 6, retiré partout.
- Un **chiffre sans auteur** sur les exportations agricoles israéliennes,
  retiré et versé aux incertitudes.
- **Contraste** : en thème sombre, les liens prenaient le bleu par défaut du
  navigateur sur fond brun, à 1,66 pour 1 — les liens vers les sources
  primaires étaient quasi invisibles. Tous les petits textes passent
  désormais 4,5 pour 1.
- **Pastilles d'additifs** portées de 32 à 62 px de haut.
- **Légende des niveaux** rendue permanente dans les deux modes, avec la
  phrase qui dit qu'elle gradue la certitude et non la gravité. Un bouton mène
  au détail depuis la vue rapide.
- **Les deux tuiles « 4 »** : la seconde porte « 4 sur 4 » et nomme le
  classement, pour qu'on ne lise pas un cumul.
- **Rattachement de marque** : la phrase ne nomme plus que la marque
  effectivement vérifiée, et non la chaîne `brands` entière.
- **Trois limites cardinales** visibles dans les deux modes.
- **Service worker** : réseau d'abord pour le code et les pages, cache d'abord
  pour la police, le wasm et les icônes. Pas de blocage sur une vieille
  version.

---

## 4. Ouvert — par ordre d'exposition

### 4.1 Le volet mises en cause ne tient pas ses propres règles

C'est le chantier le plus exposé juridiquement.

- **Le champ « réponse de l'entreprise » n'existe pas.** La charte §4.4 en
  fait l'une des six mentions obligatoires et pose que « aucune entrée n'est
  affichée si l'une manque ». Aucune entrée de `DOSSIERS` ne le porte. Le
  champ `r` sert à autre chose : il est rendu sous « Ce que cela ne dit pas ».
  Une charte publique affichée et non respectée est, devant un juge, une
  preuve d'engagement non tenu fournie par le défendeur lui-même.
- **Aucun contrôle d'intégrité.** `ligneDossier` concatène les champs sans
  vérifier qu'ils existent : un champ vide produit un libellé vide, pas une
  abstention. Il faudrait une fonction `dossierValide()` et un test qui échoue
  sur une entrée incomplète.
- **Cinq dossiers sur sept citent la presse**, pas la source primaire que la
  charte §4.4-6 exige sans réserve. Trois sont rattrapables : la convention
  judiciaire Nestlé est publiée par l'Agence française anticorruption,
  l'arrêt *Nestlé USA v. Doe* est sur supremecourt.gov, et la décision
  complète AT.40632 est publique sur le site concurrence de la Commission.
- **Six groupes sur quinze** sont rattachés sur une page institutionnelle non
  datée, que la charte §4.2 déclare insuffisante — dont Danone, Mondelez,
  Nestlé et Ferrero, qui portent des dossiers.
- **Le vocabulaire des statuts diverge de la charte.** `ST` emploie huit
  termes, dont cinq absents de la liste publiée, et n'utilise que deux des
  sept annoncés. Le code a raison, c'est la charte qu'il faut aligner.
- **Aucun mécanisme de péremption.** La charte promet deux fois qu'une
  vérification de plus d'un an s'affiche comme ancienne. Rien dans le code ne
  compare une date au jour. Les quinze rattachements portent la même date et
  périmeront donc le même jour. Une fonction `ancien(dateISO)` tient en trente
  lignes et referme trois règles d'un coup — à condition de stocker les dates
  en ISO et non en français.
- **Le registre public des corrections** promis au §7 n'existe pas. Un
  `CORRECTIONS.md` daté suffirait.
- **Contradiction Bel / Materne** : `incertitudes.html` dit ne pas savoir si
  Materne appartient encore à Bel, tandis que `groupes.js` range « pom'potes »
  et « gogo squeez » chez Bel sur la foi de la même page non datée.

### 4.2 Le risque absolu est absent de toute l'application

Aucune occurrence de « risque absolu », aucun taux de base, aucun effectif
rapporté à une population. Tout l'axe santé est en risques relatifs : +58 %,
+46 %, +70 %. Un lecteur non spécialiste ne peut pas les situer, et la lecture
de plusieurs fiches à la suite construit un risque cumulé que rien ne
soutient. Il faudrait une quatrième limite permanente et une phrase de mise à
l'échelle sur chaque fiche portant un pourcentage élevé.

### 4.3 Le compteur met la vitamine C au rang des nitrites

Comptent à égalité comme marqueurs : l'acide ascorbique, les tocophérols,
l'acide citrique, les acétates, les pectines, la curcumine, le bêta-carotène.
Chacune de ces fiches dit elle-même qu'un effet propre est invraisemblable —
celle des ascorbates écrit qu'elle est « l'exemple qui montre pourquoi une
appli ne doit pas transformer chaque association en alerte ». Une confiture
affiche pourtant « 3 marqueurs à confirmer » et trois pastilles. À l'inverse,
le dioxyde de titane E171, dont l'autorisation a été retirée, et les six
colorants de Southampton, qui portent un avertissement obligatoire sur
l'emballage, sont enfouis dans une fiche fourre-tout « Autres colorants » au
niveau 3. Les deux cas où une autorité a réellement agi sont les moins
visibles du dispositif.

### 4.4 Quatre fiches à reprendre sur le fond

- **Glutamates E621** : la fiche parle d'une « dose sans effet observé »
  dépassée, là où l'EFSA parle de doses *associées à des effets indésirables*
  — c'est l'inverse logique. Le « dès la consommation moyenne » est étendu à
  tous les groupes alors que l'agence le réserve aux tout-petits et aux
  enfants. Et la dose de 30 mg/kg n'est jamais affichée.
- **Sulfites E220** : les pourcentages « jusqu'à 12,5 % » et « jusqu'à 60 % »
  convertissent une marge d'exposition en dépassement de dose, ce qui n'a pas
  de sens et ne figure dans aucun avis.
- **Carraghénanes E407** : les dépassements viennent du scénario « fidèle à la
  marque », pas d'un « scénario affiné » ; et la fiche affirme une proximité
  avec le carraghénane dégradé que l'EFSA dit non démontrée.
- **Nitrites** : le badge « Établi » couvre visuellement des associations
  (prostate, diabète) qui viennent d'une seule cohorte et ne sont établies par
  personne. Seul le lien viandes transformées / cancer colorectal l'est. Il
  manque, pour le groupe 1 du CIRC, la clé de lecture déjà parfaitement
  écrite pour l'aspartame.
- **Incohérence de barème** : l'aspartame est en niveau 2 pour « trois
  pathologies », les sorbates en niveau 3 pour les mêmes « trois pathologies
  dans une seule cohorte ». Le critère « plusieurs pathologies » est faible :
  dans une même cohorte, multiplier les issues multiplie surtout les tests.

### 4.5 Langue et lisibilité

- **EFSA n'est développé nulle part** : 37 occurrences dans `enjeux.js`, et
  « Autorité européenne de sécurité des aliments » apparaît zéro fois dans
  tout le projet. Même constat pour JECFA, Oqali et CIRC.
- **« Non renseigné » et « Non tranché »** sont presque indistinguables et se
  lisent tous deux comme « rien à signaler », donc « sans danger ».
  Propositions : « Pas de fiche ici » et « Aucune dose fixée ».
- **« huitante »** figure encore deux fois dans `filieres.html` : c'est suisse,
  la Belgique dit quatre-vingts — et la même page écrit « quatre-vingt-six »
  ailleurs.
- **Des nombres en toutes lettres** dans `filieres.html` (« huit mille sept
  cent cinquante-deux manquements ») alors que tout le reste du projet est en
  chiffres.
- **Tutoiement rompu** par trois textes qui vouvoient.
- Le **panneau d'additif**, que l'application invite explicitement à ouvrir,
  affiche le mot « Cancer » nu sous un numéro E, sans glossaire, et omet le
  financement de l'étude que la charte §3 rend obligatoire.
- `nova_group` est le seul champ d'Open Food Facts inséré dans le HTML sans
  passer par `esc`. Risque faible, hygiène à coût nul.

---

## 5. Ce qui a été vérifié sur source primaire, et ce qui ne l'a pas été

**Recontrôlé sur l'avis** : E200/E202, E220, E306–E309, E407, E412, E414,
E440, E460–E466, E471, E621, et les cohortes NutriNet sur les nitrites et
nitrates.

**Non recontrôlé** : E249, E251, E331, E339, E950, E951, E955, E1404, les
caramels E150a à E150d et les colorants E100 à E172. Les doses et dates sont
données telles qu'elles ont été recueillies. Vu le taux d'erreur de
l'échantillon vérifié — trois sur huit — un contrôle exhaustif avis par avis
est nécessaire avant toute diffusion large, et devrait être tracé dans
`incertitudes.html` avec la date et l'avis consulté.
