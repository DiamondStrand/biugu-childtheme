# BIUGU 2026 – Core Engine (Child Theme) 🚀

Välkommen till hjärtat av Barn i Uppsala & Gratis Uppsala. Detta barntema är inte bara en samling stilmallar, det är en skräddarsydd, högpresterande och helt modulär motor byggd för att hantera plattformens komplexa eventlogik – utan "software bloat" från tunga tredjepartsplugins.

## 🏗️ Arkitektur & Filosofi

Projektet bygger på en strikt separering av data och presentation:
* **Databas & Logik (Backend):** Hanteras exklusivt via **Pods Framework (v3.x)** och anpassad PHP/Vanilla JS i detta barntema. Vi använder Pods "Table Storage" för att lagra miljontals event-tillfällen i egna, blixtsnabba databastabeller (`wp_pods_event_occurrence`).
* **Presentation (Frontend):** Hanteras helt av **Divi 5**. Divi hämtar data från vår motor, vilket gör att redaktörer och designers kan arbeta fritt utan att någonsin röra koden.

## ⚠️ Systemkrav & Förutsättningar
Detta är ett **barntema (child theme) för Divi 5**. För att temat och all dess bakomliggande funktionalitet ska fungera krävs:
1. En aktiv installation av **WordPress**.
2. Ett installerat och aktivt **Divi 5-modertema** (temat stöder inte äldre versioner som Divi 4 på grund av den nya renderingsmotorn).
3. Ett installerat och aktivt **Pods Framework-plugin**.

## ⚖️ Databasnormalisering & Affärsregler

Vi följer strikta regler för databasnormalisering för att hålla databasen snabb och sökningarna effektiva:
1. **Ingen redundant data:** Egenskaper lagras där de logiskt hör hemma.
2. **Platslogiken:** Ett "Område" (Taxonomi) är strikt kopplat till en "Plats" (CPT), *inte* till ett "Event" eller "Tillfälle". Området traverseras (följer relationstråden/vandra steg för steg från Event ➔ Plats ➔ Område) fram dynamiskt vid sökning (`location.area_id.name`).
3. **Paket (Parent/Child):** Övergripande eventpaket (t.ex. "Sommarlov") har egna ID:n. Del-event kopplas in i paketet, och tillfällen genereras automatiskt. Ett paket har inga egna tids-instanser.

## 📝 Namngivnings- & Bidragsregler

För att koden ska vara enhetlig, lättläst och fri från krockar med andra system följer vi strikta namngivningsregler. 

### Filer och Mappar
* **Kebab-case:** Alla filnamn ska skrivas med små bokstäver och bindestreck (t.ex. `ajax-search.php`).
* **Symmetri:** Om en funktion kräver både PHP, JS och/eller CSS, SKA filerna heta exakt samma sak och ligga i sina respektive mappar (t.ex. `inc/admin-event-editor.php` och `js/admin-event-editor.js`).

### PHP (Backend)
* **Prefix:** Alla funktioner, klasser och globaler MÅSTE ha prefixet `biu_` för att undvika namnkrockar i WordPress.
* **Snake_case:** Funktioner och variabler skrivs med understreck (t.ex. `biu_sync_occurrences_normalized()`).

### JavaScript (Frontend & Admin)
* **CamelCase:** Variabler och funktioner skrivs i camelCase (t.ex. `renderTaxonomiesUI`).
* **Ingen global nedskräpning:** Variabler får inte läcka ut globalt. Använd alltid IIFE (Immediately Invoked Function Expression). Måste data skickas från PHP till JS, använd en tydlig global struktur som `window.biuTaxData`.

### CSS / HTML-klasser
* **Prefix:** Alla anpassade CSS-klasser och ID:n ska börja med `biu-`.
* **Kebab-case:** Skrivs med bindestreck (t.ex. `class="biu-generator-box"` eller `id="biu-btn-submit"`). Undvik camelCase eller understreck i CSS.

## 📂 Filstruktur

```text
biugu-childtheme/
├── functions.php                   # Bootstrapper (Inkluderar endast filer från /inc)
├── style.css                       # Temats metadata (Deklarerar Divi som template)
├── setup/
│   └── pods-schema.json            # Single Source of Truth för hela Pods-databasen
├── inc/                            # All PHP-logik (Business logic & API)
│   ├── pods-init.php               # Auto-synkar pods-schema.json vid aktivering
│   ├── admin-event-editor.php      # Rensar native WP-UI och bygger data-arrays för JS
│   └── advanced-occurrences.php    # Hanterar CRUD-logik för tillfällen till Table Storage
├── js/                             # All JavaScript (STRIKT Vanilla ES6+)
│   ├── admin-event-editor.js       # Ritar UI för taxonomier, tagg-sök och paket-toggling
│   └── advanced-occurrences.js     # Ritar UI och logik för den dynamiska tillfällesgeneratorn
└── styles/                         # CSS specifikt för admin eller anpassade komponenter
    └── advanced-occurrences.css    # Styling för generatorn i wp-admin
```

## 💻 Strikta Kodstandarder

För att bibehålla maximal prestanda, säkerhet och en pedagogisk kodbas för Våga Webba, gäller följande regler vid all vidareutveckling i detta tema:

### 1. JAVASCRIPT: Endast Vanilla ES6+ & HTML-rendering
* **INGEN JQUERY.** Det är strikt förbjudet att skriva ny logik med `$` eller `jQuery`. Vi bygger moderna, snabba gränssnitt med ren JavaScript.
* **HTML Renderas i JS:** All skräddarsydd HTML (gränssnitt, formulär, knappar) MÅSTE renderas i JavaScript. PHP-filernas enda uppgift för gränssnittet är att leverera ren data via `wp_localize_script()`. PHP får inte användas för att skriva ut HTML-strängar.
* Använd `const` och `let` (aldrig `var`).
* Använd `fetch()` för AJAX/API-anrop.
* All kod MÅSTE kapslas in i IIFE (`(() => { 'use strict'; ... })();`).
* Använd Event Delegation (`document.addEventListener`) för att hantera element som renderas dynamiskt.

### 2. PHP & Databas (Pods API)
* **Direkta Databasanrop:** Eftersom vi använder "Table Storage" ska vi *inte* använda WordPress standard `WP_Query` eller `get_posts` för högfrekvent relationell data. Använd uteslutande Pods API: `$pod = pods('event_occurrence', $params);`.
* **Table Aliases:** Vid egna SQL-villkor i Pods (`where`), kom ihåg att Pods splittrar tabellerna. Standard WP-kolumner ligger i `t`, anpassade fält ligger i `d` (t.ex. `d.event_id`).
* **Guards:** Använd tidiga `return` och säkerhetskontroller (`if (!empty())`, Nonce-validering) innan databasoperationer utförs.

## 🚀 Installation & Deployment

Detta barntema är utformat för att vara 100 % portabelt och enkelt att installera direkt via WordPress adminpanel, utan att du behöver serveråtkomst (FTP/SFTP).

### För Redaktörer / Administratörer (Installation)
1. Gå till projektets GitHub-repository.
2. Ladda ner hela kodbasen som en ZIP-fil (Klicka på den gröna knappen **"Code"** -> **"Download ZIP"**).
3. Logga in i din WordPress-panel och navigera till: **Utseende -> Teman -> Lägg till nytt tema -> Ladda upp tema**.
4. Välj den nedladdade ZIP-filen och klicka på **Installera nu**.
5. Klicka på **Aktivera**.
6. *Magi:* Kärnan (`inc/pods-init.php`) kommer automatiskt att läsa in `setup/pods-schema.json` och bygga upp/synkronisera hela databasstrukturen första gången temat aktiveras! Inga manuella import-steg eller databas-klick krävs.

### För Utvecklare (Bidra via Pull Requests)
Vi välkomnar bidrag till motorn! För att hålla huvudgrenen (`main`) stabil och skottsäker, jobbar vi uteslutande med Pull Requests (PR).
1. **Fork & Clone:** Skapa en "fork" av detta repository till ditt eget GitHub-konto och klona det lokalt.
2. **Skapa en branch:** Utgå alltid från senaste och uppdaterade `main`. Namnge din branch tydligt efter syftet (t.ex. `feature/ajax-search` eller `fix/tax-ui-bug`).
3. **Koda enligt standard:** See till att du följer våra strikta namngivningsregler och kodstandarder ovan (Vanilla JS, ingen jQuery, symmetrisk filstruktur).
4. **Commit & Push:** Beskriv dina funktioner och ändringar tydligt i dina commit-meddelanden.
5. **Skapa en Pull Request:** Gå till original-repot på GitHub och skapa en ny PR. Länka till eventuella wireframes, specifikationer eller uppgifter i ert Google Sheet och invänta kodgranskning (Code Review) från systemarkitekten.

---
*Byggt med ❤️ och strukturell perfektion för Initcia och Våga Webba.*