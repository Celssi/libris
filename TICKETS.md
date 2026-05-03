# Libris — Tiketit

Priorisoitu tikettilista. Jokainen tiketti on itsenäinen työyksikkö.
Prioriteetti: P0 = kriittinen puute, P1 = tärkeä, P2 = kiva olla, P3 = harkittava.

---

## P1 — Tärkeät parannukset

### T-015: Fonttikoon ja fonttiperheen säätö lukijassa

Käyttäjä ei voi muuttaa tekstin kokoa tai fonttia.

**Toteutus:**

- Lisää lukijan headeriin kontrollipaneeli: fonttikoko (slider/painikkeet, 80%-150%), fonttiperhe (serif, sans-serif, monospace)
- Käytä `rendition.themes.fontSize()` ja `rendition.themes.font()` epubjs-API:a
- Tallenna asetukset `app_settings`-tauluun (`reader_font_size`, `reader_font_family`)
- Lataa asetukset kun lukija avataan

**Tiedostot:** `src/components/book-reader.tsx`, `src/lib/db.ts`

### T-016: Äänikirjatiedostojen tuki (MP3/M4B)

Tällä hetkellä äänikirjat toimivat vain TTS:n kautta. Oikeiden äänikirjatiedostojen tuki puuttuu.

**Toteutus:**

- Laajenna skannaus tunnistamaan `.mp3`, `.m4b`, `.m4a` tiedostot kirjastosta
- M4B: yksi tiedosto per kirja, sisältää chapter-metadata → parsitaan chapter-rakenne
- MP3-kansio: kansio täynnä MP3-tiedostoja = yksi äänikirja, tiedostojärjestys = chapter-järjestys
- Uusi DB-taulu: `audiobook_chapters (id, book_id, chapter_index, title, file_path, duration_ms)`
- Audio player -komponentti: play/pause, chapter-navigointi, nopeuden säätö, sleep timer
- Toistopositio tallennetaan: `audio_progress (book_id, chapter_index, position_ms, updated_at)`
- API: `GET /api/library/book/[id]/audio/[chapter]` — striimaa audiotiedosto (Range-header tuki)
- Kirjastossa näytetään äänikirjat eri ikonilla/badgella

**Tiedostot:** Uudet moduulit `src/lib/catalog/audio-scan.ts`, `src/components/audio-player.tsx`, DB-laajennukset

### T-017: EPUB-teksti + äänikirja synkronointi (WhisperSync-tyylinen)

Jos kirjasta on sekä EPUB että äänikirja, käyttäjä voi seurata tekstiä kuunnellessaan.

**Edellytykset:** T-016 (audiotuki). Highlight-infrastruktuuri on jo toteutettu.

**Toteutus:**

- Yhdistä kirjat EPUB + audio pariksi (sama title/author tai manuaalinen linkitys)
- Synkronointidata: word/sentence-tason aikaleimat (voidaan generoida Whisper-mallilla tai manuaalisella SMIL-tiedostolla)
- Lukijanäkymässä: audio player + synkronoitu teksti jossa aktiivinen lause korostetaan
- Kun käyttäjä vaihtaa EPUB→audio tai toisinpäin, jatka samasta kohdasta

**Tiedostot:** Uusi moduuli `src/lib/sync/`, reader-komponenttien laajennus

### T-018: Lukuedistymisen visualisointi

Käyttäjä ei näe kuinka paljon kirjaa on jäljellä tai kuinka nopeasti lukeminen etenee.

**Toteutus:**

- Lukijanäkymän footeriin: progress bar, "sivu X / Y", arvioitu lukuaika jäljellä
- Käytä epubjs:n `book.locations.generate()` luomaan tarkat sivunumerot
- Kirjastossa: prosentti ja progress-palkki book-cardissa (osittain jo olemassa `percentage`-kenttänä, mutta sitä ei aina näytetä)
- Lukuhistoria: tallennetaan sessioiden kesto → voidaan arvioida lukunopeus

**Tiedostot:** `src/components/book-reader.tsx`, `src/components/library/book-card.tsx`

---

## P2 — Kiva olla

### T-020: Error boundary -komponentit

React error boundary puuttuu kokonaan. Jos komponentti kaatuu, koko sovellus hajoaa.

**Toteutus:**

- Luo `src/components/error-boundary.tsx` (class component, React:n `componentDidCatch`)
- Kääri lukijanäkymä omaan error boundaryyn (EPUB-renderöinti on herkin virheille)
- Kääri kirjastonäkymä omaan error boundaryyn
- Näytä käyttäjäystävällinen virheilmoitus ja "yritä uudelleen" -painike

**Tiedostot:** Uusi `src/components/error-boundary.tsx`, `src/app/layout.tsx`, `src/app/book/[id]/page.tsx`

### T-021: Keyboard-navigointi lukijassa

Lukija tukee vain klikkausta sivujen vaihtoon. Näppäinoikotiet puuttuvat.

**Toteutus:**

- Vasen/oikea nuoli = edellinen/seuraava sivu
- Välilyönti = seuraava sivu
- `T` = toggle TTS
- `Escape` = palaa kirjastoon
- `B` = lisää kirjanmerkki (kun T-013 tehty)
- Näytä oikotiet tooltip/help-painikkeesta

**Tiedostot:** `src/components/book-reader.tsx`

### T-022: Haku kirjan sisällöstä

Käyttäjä ei voi etsiä tekstiä avoinna olevasta kirjasta.

**Toteutus:**

- Hakupalkki lukijanäkymän headeriin (Ctrl+F / Cmd+F override tai oma painike)
- Käytä epubjs:n `book.spine.each()` + `section.load()` + tekstihaku
- Näytä hakutulokset listana (luku + ote), klikkaus navigoi kohtaan
- Korostaa hakutermit näkyvässä tekstissä epubjs:n annotations-API:lla

**Tiedostot:** `src/components/book-reader.tsx`, uusi `src/components/reader-search.tsx`

### T-023: Kokoelmien hallinta

Yksinkertainen tapa ryhmitellä kirjoja omiin kokoelmiin (esim. "Luettavat", "Fantasiat", "Scifi").

**Toteutus:**

- DB: `collections (id, name, created_at)`, `collection_books (collection_id, book_id)`
- API: CRUD `/api/library/collections`
- UI: kirjakortista voi lisätä kokoelmaan, sidebar listaa kokoelmat, suodatus kokoelman mukaan

**Tiedostot:** `src/lib/db.ts`, uudet API-reitit, `src/components/library/`

### T-024: Sleep timer

TTS/äänikirja sammuu automaattisesti määrätyn ajan jälkeen.

**Toteutus:**

- Timer-valitsin TTS-kontrolleihin: 15min, 30min, 45min, 60min, kappaleen lopussa
- Ajastin näkyy kontrollipaneelissa countdown-tyylillä
- Kun aika loppuu, fadeout ja TTS/audio pysähtyy

**Tiedostot:** `src/components/reader-tts-controls.tsx`, mahdollisesti `src/components/audio-player.tsx`

### T-025: Offline-tuki (PWA cache)

Service worker on pass-through eikä cacheta mitään. Sovellus ei toimi offline.

**Toteutus:**

- Cacheta app shell (HTML, CSS, JS bundlet) service workerissa
- Cacheta avattujen kirjojen EPUB-tiedostot (on-demand caching)
- Cacheta kansikuvat
- Näytä offline-indikaattori kun verkko ei ole käytettävissä
- Synkronoi lukuedistyminen kun verkko palaa (background sync)

**Tiedostot:** `public/sw.js` (kirjoitetaan uudelleen Workbox-pohjaiseksi), `src/app/manifest.ts`

### T-026: Viimeksi luetut -osio kirjastossa

"Continue reading" -osio näyttää kaikki aloitetut kirjat, mutta ei korosta viimeksi avattua kirjaa erityisesti.

**Toteutus:**

- Kirjastosivun yläosaan: "Jatka lukemista" -kortti joka näyttää viimeksi luetun kirjan isompana, kansineen ja edistymispalkkineen
- Yksi klikkaus avaa suoraan lukijaan oikeaan kohtaan
- Näytetään vain jos lukuedistymistä on olemassa

**Tiedostot:** `src/components/library-home.tsx`, uusi `src/components/library/last-read-hero.tsx`

### T-027: Tyyppien parantaminen API-vastauksissa

Osa API-vastauksista parsitaan `as`-castilla ilman ajonaikaista validointia. Zod on jo käytössä `progress`-reitissä mutta ei muualla.

**Toteutus:**

- Luo Zod-skeemat kaikille API-vastauksille: `BooksResponse`, `BlurbResponse`, `ValidateResponse`, `ScanResult`
- Käytä skeemoja sekä palvelin- että asiakaspuolella
- Yhteinen tyyppikirjasto `src/lib/api-schemas.ts` josta sekä reitit että komponentit importtaavat

**Tiedostot:** Uusi `src/lib/api-schemas.ts`, kaikki API-reitit, `src/components/library-home.tsx`

### T-028: TTS-moottorin parempi virhetilanhallinta ja uudelleenyritys

Jos Kokoro-mallin lataus epäonnistuu (verkkovirhe), käyttäjälle näytetään vain virheilmoitus ilman uudelleenyritystä.

**Toteutus:**

- Lisää automaattinen retry (3 kertaa, exponential backoff) mallin lataukseen
- Jos Kokoro epäonnistuu lopullisesti, tarjoa automaattista fallbackia Web Speech -moottoriin
- Näytä selkeä viesti: "Kokoro ei latautunut — käytetään selainääntä"
- Latauksen edistyminen: näytä MB ladattu / kokonaismäärä

**Tiedostot:** `src/lib/tts/kokoro-engine.ts`, `src/components/reader-tts-controls.tsx`

---

## P3 — Harkittavat

### T-030: OPDS-katalogin tuki

Mahdollisuus lisätä OPDS-feed kirjalähteeksi paikallisen kansion lisäksi (esim. Calibre-palvelimelta).

### T-031: Lukutilastot ja -historia

Dashboard joka näyttää: luetut kirjat kuukausittain, luetut sivut, lukuaika, lempigenret. Tallenna sessiot DB:hen.

### T-032: Kirjan metadata-editori

Mahdollisuus korjata kirjan nimi, tekijä, sarja suoraan käyttöliittymästä (tallennetaan DB:hen, ei EPUB-tiedostoon).

### T-033: Drag & drop -kirjan tuonti

Raahaa EPUB-tiedosto selaimeen → kopioidaan kirjastokansioon ja indeksoidaan automaattisesti.

### T-034: Lukijan asetuksien pilvisynkronointi

Synkronoi lukuedistyminen ja asetukset laitteiden välillä (esim. SQLite → Turso/Litestream tai yksinkertainen JSON-backup).

### T-035: Responsiivisen lukijanäkymän parantaminen

Mobiililla EPUB-lukija käyttää liikaa marginaalia ja kontrollit vievät tilaa. Optimoi touch-ystävälliseksi: swipe-sivunvaihto, piiloutuvat kontrollit.

### T-036: Useamman käyttäjän tuki

Vaikka projekti on yhdelle käyttäjälle, tulevaisuudessa voisi tukea useampaa profiilia (perheen jäsenet) ilman varsinaista kirjautumista — vain profiilinvalitsin.
