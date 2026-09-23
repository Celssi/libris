export const copy = {
  brand: {
    name: "Libris",
    tagline: "Oma kirjasto",
    description: "Lue EPUB-kirjasi selaimessa, puhelimessa tai asennettuna sovelluksena.",
  },
  meta: {
    appTitle: "Libris · EPUB-kirjasto",
    appDescription: "Oma kirjasto ja lukija EPUB-kirjoille.",
    homeTitle: "Kirjasto · Libris",
    homeDescription: "Selaa ja lue EPUB-kirjojasi.",
    readerTitle: "Lukija · Libris",
    readerDescription: "Lue EPUB-kirjaa kirjastostasi.",
    manifestName: "Libris — EPUB-kirjasto",
    manifestDescription: "Oma kirjasto ja lukija EPUB-kirjoille.",
  },
  auth: {
    opening: "Avataan kirjastoa…",
    heading: "Tervetuloa",
    lead: "Kirjaudu Google-tililläsi, niin pääset selaamaan ja lukemaan kirjastoasi.",
    signIn: "Kirjaudu Googlella",
    signingIn: "Kirjaudutaan…",
    signInFailed: "Kirjautuminen epäonnistui. Yritä uudelleen.",
    accessDenied: "Pääsy evätty. Tämä kirjasto on vain sallituille käyttäjille.",
    signOut: "Kirjaudu ulos",
  },
  nav: {
    browse: "Selaa",
    catalog: "Kirjasto",
    catalogHint: "Kaikki kirjat",
    continue: "Jatka",
    continueHint: "Kesken olevat",
    settings: "Asetukset",
    settingsHint: "Kirjaston lähde",
    primary: "Päänavigaatio",
    openMenu: "Avaa valikko",
    closeMenu: "Sulje valikko",
    menu: "Valikko",
    sidebarNote:
      "Kirjat ovat Cloud Storagessa. Skannaa kirjasto, kun lisäät uusia EPUB-tiedostoja.",
  },
  library: {
    catalogKicker: "Kirjasto",
    catalogTitle: "Kaikki kirjat",
    catalogLead: "Avaa kirja lukeaksesi. Skannaa uudelleen, kun lisäät uusia tiedostoja.",
    continueKicker: "Kesken",
    continueTitle: "Jatka siitä, mihin jäit",
    continueLead: "Aloitetut kirjat, tuorein ensin.",
    searchPlaceholder: "Hae nimeä, tekijää, sarjaa tai kansiota…",
    searchLabel: "Hae kirjastosta",
    scan: "Skannaa",
    scanning: "Skannataan…",
    scanAria: "Skannaa kirjasto",
    closeNotice: "Sulje ilmoitus",
    catalogError: "Kirjastoa ei voitu ladata",
  },
  filters: {
    allAuthors: "Kaikki tekijät",
    authorAria: "Suodata tekijän mukaan",
    readStatus: "Lukutila",
    readStatusAria: "Suodata lukutilan mukaan",
    allBooks: "Kaikki kirjat",
    read: "Luetut",
    unread: "Lukemattomat",
    sortAria: "Lajittelu",
    sort: "Järjestä",
    recent: "Viimeksi luetut",
    title: "Nimi A–Ö",
    series: "Sarja",
    author: "Tekijä",
    viewMode: "Näkymä",
    grid: "Ruudukko",
    list: "Lista",
    menu: "Suodattimet",
    menuAria: "Suodattimet ja lajittelu",
  },
  empty: {
    noMatchesTitle: "Ei osumia",
    noMatchesLead: "Kokeile toista hakua tai tyhjennä suodattimet.",
    clearFilters: "Tyhjennä suodattimet",
    noProgressTitle: "Ei kesken olevia kirjoja",
    noProgressLead: "Kun avaat kirjan, se ilmestyy tänne, jotta voit jatkaa siitä, mihin jäit.",
    emptyTitle: "Hylly on tyhjä",
    emptyLead: "Lisää EPUB-tiedostoja Cloud Storageen ja skannaa kirjasto.",
    scanNow: "Skannaa nyt",
  },
  book: {
    read: "Luettu",
    unread: "Aloittamatta",
    reading: "Kesken",
    series: "Sarja",
    inProgress: "Kesken",
    info: "Tiedot",
    loading: "Ladataan…",
    markRead: "Merkitse luetuksi",
    markUnread: "Merkitse lukemattomaksi",
    saving: "Tallennetaan…",
    download: "Lataa",
    downloading: "Ladataan…",
    resetProgress: "Nollaa edistyminen",
    resetting: "Nollataan…",
    moreActions: "Lisää toimintoja",
    hideActions: "Piilota toiminnot",
    showActions: "Näytä toiminnot",
    open: "Avaa kirja",
    select: "Valitse",
    selectAll: "Valitse kaikki",
    selectBook: "Valitse kirja",
    clearSelection: "Tyhjennä valinta",
    deleteSelected: "Poista",
    deleting: "Poistetaan…",
    deleteConfirmLead: "Kirjat poistetaan kirjastosta ja Cloud Storagesta. Tätä ei voi perua.",
    deleteCancel: "Peruuta",
    deleteConfirm: "Poista kirjat",
  },
  hero: {
    kicker: "Jatka lukemista",
    open: "Jatka",
  },
  scan: {
    progressTitle: "Skannataan kirjastoa…",
    progressMessage: "Luetaan EPUB-metatietoja Cloud Storagesta.",
    successTitle: "Kirjasto päivitetty",
    partialTitle: "Kirjasto päivitetty — rikkinäisiä tiedostoja",
    failedTitle: "Skannaus epäonnistui",
    buildingTitle: "Rakennetaan kirjastoa",
    buildingMessage: "Kirjoja ei ole vielä indeksoitu — käynnistetään automaattinen skannaus.",
    loadFailed: "Kirjoja ei voitu ladata.",
    progressRemoveFailed: "Edistymistä ei voitu poistaa",
    readToggleFailed: "Lukutilaa ei voitu päivittää",
    deleteFailed: "Kirjoja ei voitu poistaa",
    deleteSuccessTitle: "Kirjat poistettu",
  },
  settings: {
    title: "Asetukset",
    libraryTitle: "Kirjasto",
    libraryLead:
      "EPUB-tiedostot ovat Cloud Storagessa. Skannaa kirjasto, kun lisäät tai poistat kirjoja.",
    libraryHint: "Käytä Skannaa-painiketta päivittääksesi nimet, kannet ja metatiedot.",
    close: "Sulje",
  },
  details: {
    title: "Kirjan tiedot",
    fetching: "Haetaan esittelyä ja arvioita…",
    fetchFailed: "Tietoja ei saatu haettua",
    ratings: "Arviot",
    ratingUnavailable: "Arviota ei ole tälle painokselle.",
    openLibrary: "Avaa Open Libraryssa",
    googleBooks: "Avaa Google Booksissa",
    blurb: "Esittely",
    noBlurb: "Esittelytekstiä ei löytynyt.",
  },
  dialog: {
    close: "Sulje",
  },
  reader: {
    loading: "Avataan lukijaa…",
    preparing: "Valmistellaan lukijaa…",
    notFoundTitle: "Kirjaa ei löytynyt",
    notFoundLead:
      "Kirja ei ole enää kirjastossa. Se on ehkä poistettu tai nimetty uudelleen. Skannaa kirjasto uudelleen.",
    backToLibrary: "Takaisin kirjastoon",
    library: "Kirjasto",
    openFailed: "Kirjaa ei voitu avata",
    tryAgain: "Yritä uudelleen",
    back: "Takaisin",
    reading: "Lukemassa",
    contents: "Sisällys",
    toolsAria: "Lukuasetukset",
    fullscreen: "Kokoruutu",
    exitFullscreen: "Poistu kokoruudusta",
    themeLabel: "Teema",
    textLabel: "Teksti",
    playing: "Toistetaan",
    paused: "Tauolla",
    readAloud: "Lukuääni",
    error: "Virhe",
    saveFailed: "Tallennus epäonnistui · yritä uudelleen",
    saving: "Tallennetaan…",
    saved: "Tallennettu",
  },
  bookmarks: {
    add: "Lisää kirjanmerkki",
    toggle: "Näytä kirjanmerkit",
    title: "Kirjanmerkit",
    name: "Kirjanmerkin nimi",
    save: "Tallenna kirjanmerkki",
    defaultLabel: "Kirjanmerkki",
    empty: "Ei kirjanmerkkejä.",
    addShort: "Lisää",
    remove: "Poista kirjanmerkki",
  },
  theme: {
    light: "Vaalea",
    sepia: "Seepia",
    dark: "Tumma",
  },
  typography: {
    decrease: "Pienennä tekstiä",
    increase: "Suurenna tekstiä",
    serif: "Antiikva",
    sans: "Groteski",
    mono: "Tasalevyinen",
    bionic: "Bioninen",
  },
  tts: {
    voice: "Ääni",
    speed: "Nopeus",
    play: "Toista",
    pause: "Tauko",
    resume: "Jatka",
    stop: "Pysäytä",
    playAria: "Aloita lukuääni",
    needPage: "Avaa ensin sivu ja käynnistä sitten lukuääni.",
    synthesizing: "Syntetisoidaan…",
    failed: "Lukuääni epäonnistui",
    endOfBook: "Kirja päättyi",
    loadingModel: "Ladataan Kokoro-mallia…",
    tooManyTurns: "Lukuääni pysäytettiin: liian monta sivunvaihtoa",
    playbackFailed: "Toisto epäonnistui",
    loadFailed: "Kokoro-mallia ei voitu ladata",
  },
  api: {
    bookNotFound: "Kirjaa ei löytynyt.",
    unableToReadEpub: "EPUB-tiedostoa ei voitu lukea.",
    unableToReadCover: "Kansikuvaa ei voitu lukea.",
    noBlurb: "Tälle kirjalle ei vielä löytynyt esittelyä tai arviota.",
    invalidBookmark: "Virheellinen kirjanmerkin tunnus.",
    bookmarkNotFound: "Kirjanmerkkiä ei löytynyt.",
    signInRequired: "Kirjautuminen vaaditaan.",
    notAuthorized: "Ei käyttöoikeutta.",
    invalidSession: "Istunto ei ole voimassa.",
    invalidDelete: "Virheellinen poistopyyntö.",
  },
  status: {
    dismiss: "Sulje",
  },
} as const;

export function bookCountLabel(count: number): string {
  return count === 1 ? "kirja" : "kirjaa";
}

export function ratingCountLabel(count: number): string {
  return count === 1 ? "arvio" : "arviota";
}

export function scanSummary(data: {
  inserted: number;
  updated: number;
  removed: number;
  scanned: number;
  failed?: number;
  failedFiles?: string[];
}): string {
  const base = `${data.inserted} lisätty, ${data.updated} päivitetty, ${data.removed} poistettu · ${data.scanned} skannattu`;
  if (!data.failed) {
    return `${base}.`;
  }
  const names = (data.failedFiles ?? []).map((file) => file.split("/").pop() ?? file);
  const shown = names.slice(0, 5).join(", ");
  const extra = names.length > 5 ? "…" : "";
  return `${base} · ${data.failed} rikkinäistä: ${shown}${extra}.`;
}

export function themeAria(label: string): string {
  return `${label} teema`;
}

export function fontAria(label: string): string {
  return `Kirjasin: ${label}`;
}

export function aboutBookAria(title: string): string {
  return `Tietoja kirjasta ${title}`;
}

export function selectedCountLabel(count: number): string {
  return count === 1 ? "1 valittu" : `${count} valittu`;
}

export function deleteConfirmTitle(count: number): string {
  return count === 1 ? "Poistetaanko kirja?" : `Poistetaanko ${count} kirjaa?`;
}

export function deleteSuccessMessage(count: number): string {
  return count === 1 ? "1 kirja poistettiin." : `${count} kirjaa poistettiin.`;
}

export function filteredCountLabel(visible: number, total: number, filtered: boolean): string {
  const unit = bookCountLabel(visible);
  if (!filtered) return `${visible} ${unit}`;
  return `${visible} / ${total} ${unit}`;
}
