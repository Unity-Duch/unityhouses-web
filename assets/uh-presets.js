/* =========================================================================
   UNITYHOUSES — PŘEDPŘIPRAVENÉ SESTAVY (katalog modulů)
   -------------------------------------------------------------------------
   Jeden zdroj sestav pro hlavní stránku (showroom) i konfigurátor.
   cells = buňky modulů (i,j); plochu a cenu dopočítá UH_MODULE z ceníku.
   ========================================================================= */
window.UH_PRESETS = {
  // pořadí dlaždic v katalogu na hlavní stránce
  catalog: ['studio', 'linka', 'L3', 'kompakt4', 'U5', 'atrium'],

  items: {
    studio:   { label: 'Studio',      desc: 'Kompaktní 1+kk pro start',      cells: [[0,0]] },
    linka:    { label: 'Linka 2',     desc: 'Dva moduly v řadě',             cells: [[0,0],[1,0]] },
    paralel3: { label: 'Paralelní 3', desc: 'Trojmodul do délky',            cells: [[0,0],[1,0],[2,0]] },
    L3:       { label: 'Tvar L',      desc: 'Rohová dispozice se zákoutím',  cells: [[0,0],[0,1],[1,1]] },
    kompakt4: { label: 'Kompakt 4',   desc: 'Rodinný čtverec 2×2',           cells: [[0,0],[1,0],[0,1],[1,1]] },
    kriz:     { label: 'Kříž 5',      desc: 'Centrální hala se čtyřmi křídly',cells: [[1,0],[0,1],[1,1],[2,1],[1,2]] },
    U5:       { label: 'Tvar U',      desc: 'U dispozice kolem terasy',      cells: [[0,0],[0,1],[0,2],[1,2],[1,0]] },
    T4:       { label: 'Tvar T',      desc: 'Tři moduly s přístavkem',       cells: [[0,0],[1,0],[2,0],[1,1]] },
    atrium:   { label: 'Atrium',      desc: 'Dům kolem vnitřního dvora',     cells: [[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]] },
  },

  /* vrátí kompletní data pro UH_MODULE (build/price) — s auto-fasádou */
  data: function (name) {
    var it = this.items[name];
    if (!it) return null;
    var d = {
      name: it.label,
      module: { size: 4.1, height: 3.0 }, overhang: 0.8,
      cells: it.cells.map(function (c) { return [c[0], c[1]]; }),
      openings: [], partitions: [], furniture: [],
    };
    if (window.UH_MODULE && UH_MODULE.autoFacade) d.openings = UH_MODULE.autoFacade(d.cells);
    return d;
  },
};
