# Magic Portal Web Component 🌌

Tai yra atskiras, pilnai inkapsuliuotas Web Component (`<magic-portal>`), kuris bet kokį YouTube vaizdo įrašą apgaubia magišku, procedūriškai generuojamu ir pilnai konfigūruojamu 3D portalu.

Portalas naudoja **Three.js** ir modifikuotus **WebGL Shaders** su FBM (Fractal Brownian Motion), kad sukurtų organiško plazmos srauto ir tikroviškų žaibų efektus.

## 🔥 Pagrindinės savybės

* **Visiška inkapsuliacija**: Komponentas veikia naudojant `Shadow DOM`, todėl CSS ir aplikacijos logika niekada nesusidurs su host programos (pvz., React, Vue ar paprasto HTML) stiliais.
* **Organiški FBM šešėliai (Shaders)**: Vietoje statiškų animacijų naudojamas matematinis triukšmas, sukeliantis neprognozuojamus blyksnius ir plazmą.
* **Žaibų generatorius**: Tikri, vietoje atsirandantys žaibų lankai.
* **Kelių žiedų sistema**: Palaikomas neribotas portalo žiedų skaičius – kiekvienas su savo greičiu, kryptimi, storiu ir spalvomis.
* **3D perspektyva (CSS 3D Transforms)**: Vaizdo įrašą (iframe) ir portalą galite akimirksniu pasukti norimu 3D kampu (Pitch, Yaw, Roll) išlaikant idealią perspektyvą.

## 🚀 Įdiegimas ir paleidimas

1. Įdiekite projekto priklausomybes:
   ```bash
   npm install
   ```
2. Paleiskite kūrimo (dev) serverį demonstracijai:
   ```bash
   npm run dev
   ```
3. Sukompiliuokite paruoštą biblioteką:
   ```bash
   npm run build
   ```
   *Po kompiliacijos gausite `dist/magic-portal.es.js` (ir `umd` variantą), kurį galėsite importuoti į bet kurį projektą.* Komponentas naudoja standartinį Vanilla JavaScript, todėl veiks iškart.

## 📖 Naudojimo instrukcija

### HTML integracija

Paprasčiausiai įkelkite skriptą ir naudokite žymą `<magic-portal>`.

```html
<script type="module" src="dist/magic-portal.es.js"></script>

<!-- Naudojimas su 3D CSS atributais ir video-id -->
<magic-portal 
    video-id="xxYJONmXE8w" 
    pitch="15" 
    yaw="-20" 
    roll="0" 
    scale="1.0"
    width="800px"
    height="450px">
</magic-portal>
```

### Konfigūruojami HTML atributai

Galite laisvai nustatyti ir keisti šiuos HTML atributus net komponentui veikiant:
* `video-id`: YouTube vaizdo įrašo ID (pvz., `xxYJONmXE8w`).
* `pitch`, `yaw`, `roll`: 3D pasukimo kampai laipsniais.
* `scale`: Mastelis (pvz., `1.2`).
* `width`, `height`: Portalo dydis (gali būti nurodytas pikseliais, procentais ar kitais CSS parametrais).
* `no-interaction`: Standartinis (boolean) HTML atributas. Jį pridėjus (pvz. `<magic-portal no-interaction>`) atjungiama galimybė spaudyti ar valdyti vaizdo įrašo valdiklius pele, vizualiai paverčiant jį permatomu erdviniu „langeliu“.

### Dinaminis Javascript konfigūravimas (Žiedų kūrimas)

Galite pridėti kiek tik norite vizualinių žiedų dinamiškai naudodami komponento klasės API:

```javascript
const portal = document.querySelector('magic-portal');

// Paimame esamą konfigūraciją
const config = portal.portalConfig;

// Pridedame naują žiedą!
config.rings.push({
    colorBase: 0xffd700,    // Vidinė spalva (Hex formatu)
    colorGlow: 0xffa500,    // Išorinis švytėjimas
    speed: 2.0,             // Sukimosi greitis (neigiamas skaičius suka į kitą pusę)
    thickness: 0.005,       // Rėmelio storis (linija)
    radiusOffset: 0.04,     // Atstumas nuo pagrindo centruojant rėmelį (0.0 yra vidury)
    intensity: 1.5,         // Švytėjimo stiprumas
    organicComplexity: 0.3  // Kiek stipriai žiedas „išsikraipo“ dėka FBM (chaosas)
});

// Nustačius konfigūraciją komponentas pats perkraus ir atnaujins WebGL shaders kodą realiu laiku!
portal.portalConfig = config;
```
