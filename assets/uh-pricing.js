/* =========================================================================
   UNITYHOUSES — SPOLEČNÝ CENÍK   (jeden zdroj pravdy pro všechny nástroje)
   -------------------------------------------------------------------------
   >>> TENTO SOUBOR JE JEDINÉ MÍSTO, KDE SE UPRAVUJÍ CENY. <<<
   Změníš číslo tady → promítne se do editoru modulu i do konfigurátoru.

   POZNÁMKA K PŘESNOSTI (čti):
   Ceny označené  [PŮVODNÍ]  pocházejí z původního konfigurátoru (orientační).
   Ceny označené  [DOPLŇ]    jsou NOVĚ zavedené orientační odhady — v původním
                             ceníku nebyly. Než půjdeš do ostrého provozu,
                             nahraď je reálnými čísly z kalkulace Unity Craft.
   ========================================================================= */

window.UH_PRICING = {
  dphSazba: 0.21,            // [PŮVODNÍ] DPH (21 % = 0.21)

  /* ---- MODUL (editor modulu) ---------------------------------------- */
  modul: {
    cenaM2:      50000,      // [PŮVODNÍ] Kč / m² modulové (půdorysné) plochy
    cenaPrickaBm: 2500,      // [DOPLŇ]   Kč / běžný metr vnitřní příčky

    // Okna — příplatek za kus podle typu (Kč/ks)
    okna: {
      small:    18000,       // [DOPLŇ]   Malé   (1,00 × 1,00 m)
      standard: 28000,       // [DOPLŇ]   Standard (1,50 × 1,20 m)
      french:   52000,       // [DOPLŇ]   Francouzské (2,00 × 2,30 m)
    },
    // Dveře — příplatek za kus podle typu (Kč/ks)
    dvere: {
      single:   22000,       // [DOPLŇ]   Jednokřídlé (0,90 m)
      double:   38000,       // [DOPLŇ]   Dvoukřídlé (1,60 m)
      sliding:  65000,       // [DOPLŇ]   Posuvné HS  (2,40 m)
    },
  },

  /* ---- PLOCHY A EXTERIÉR (konfigurátor pozemku) --------------------- */
  pozemek: {
    cenaTerasyM2:   10000,   // [PŮVODNÍ] terasa: Kč / m²
    cenaZpevneneM2:  1800,   // [PŮVODNÍ] zpevněná plocha: Kč / m²
    cenaPlotuBm:     3500,   // [PŮVODNÍ] plot: Kč / běžný metr
    cenaPristresku: 95000,   // [PŮVODNÍ] přístřešek: Kč / ks
  },

  /* ---- VYBAVENÍ (příplatky k domu v konfigurátoru) ----------------- */
  vybaveni: {
    kuchyne:    { name: 'Kuchyňská linka',    cena: 185000 }, // [PŮVODNÍ]
    koupelna:   { name: 'Koupelna + WC',      cena: 165000 }, // [PŮVODNÍ]
    podlahovka: { name: 'Podlahové vytápění', cena:  95000 }, // [PŮVODNÍ]
    fve:        { name: 'Fotovoltaika 3 kWp', cena: 145000 }, // [PŮVODNÍ]
    klima:      { name: 'Klimatizace',        cena:  55000 }, // [PŮVODNÍ]
    interier:   { name: 'Interiér na klíč',   cena: 230000 }, // [PŮVODNÍ]
  },

  /* ---- HOTOVÉ MODELY DOMŮ (rychlé umístění v konfigurátoru) -------- */
  // VNITŘNÍ (užitné) rozměry v metrech. Plocha = sirka × delka.
  moduly: {
    mini: { sirka: 4, delka: 4,  name: 'Unity Mini' }, // [PŮVODNÍ]
    one:  { sirka: 4, delka: 8,  name: 'Unity One'  }, // [PŮVODNÍ]
    plus: { sirka: 4, delka: 12, name: 'Unity Plus' }, // [PŮVODNÍ]
  },
  vnejsiNavyseni: 1.15,      // [PŮVODNÍ] model je o 15 % větší po vnější straně

  kontakt: 'jan.duchecek@unitycraft.cz',
};

/* ---- Pomocné formátovací funkce (sdílené) -------------------------- */
window.UH_FMT = {
  kc:   n => new Intl.NumberFormat('cs-CZ').format(Math.round(n)) + ' Kč',
  m2:   a => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 }).format(a) + ' m²',
  bm:   a => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 }).format(a) + ' bm',
};
