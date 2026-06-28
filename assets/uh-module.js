/* =========================================================================
   UNITYHOUSES — SPOLEČNÝ MODEL MODULU
   -------------------------------------------------------------------------
   Jeden kód, dvě použití:
     1) metriky + cena návrhu   (editor modulu i konfigurátor)
     2) postavení reálné 3D stavby z JSON exportu editoru (konfigurátor)

   JSON formát (export z editoru, app:'unityhouses-modul', version:3):
     { module:{size,height}, overhang,
       cells:[[i,j],...],
       openings:[{o:'V'|'H', i, j, kind:'door'|'window', v, off}],
       partitions:[{x1,y1,x2,y2, door:{v}|null}],
       furniture:[...] }

   Závislost: globální THREE (r128) — jen pro build().  Metriky/cena bez THREE.
   ========================================================================= */
(function (global) {
  'use strict';

  /* ---- geometrie modulu (musí odpovídat editoru) ------------------- */
  var GEO = {
    size: 4.1, height: 3.0,
    wallT: 0.15, overhang: 0.80,
    postS: 0.22, postOv: 0.12,
    roofT: 0.18, floorT: 0.22,
  };

  /* ---- katalog otvorů (rozměry — musí odpovídat editoru) ----------- */
  var DOORS = {
    single:  { w: 0.90, h: 2.10, label: 'Jednokřídlé' },
    double:  { w: 1.60, h: 2.10, label: 'Dvoukřídlé' },
    sliding: { w: 2.40, h: 2.30, label: 'Posuvné HS' },
  };
  var WINDOWS = {
    small:    { w: 1.00, h: 1.00, sill: 1.20, label: 'Malé' },
    standard: { w: 1.50, h: 1.20, sill: 0.90, label: 'Standardní' },
    french:   { w: 2.00, h: 2.30, sill: 0.00, label: 'Francouzské' },
  };

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* =====================================================================
     METRIKY — spočítá plochu, příčky, okna, dveře z dat (bez THREE)
     ===================================================================== */
  function metrics(data) {
    var S = (data.module && data.module.size) || GEO.size;
    var cells = (data.cells || []);
    var moduly = cells.length;
    var plocha = moduly * S * S;

    // příčky — součet délek (bm)
    var prickyBm = 0;
    (data.partitions || []).forEach(function (p) {
      prickyBm += Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
    });

    // okna / dveře — počet podle typu
    var okna = {}, dvere = {};
    var oknaN = 0, dvereN = 0;
    (data.openings || []).forEach(function (o) {
      if (o.kind === 'window') { okna[o.v] = (okna[o.v] || 0) + 1; oknaN++; }
      else if (o.kind === 'door') { dvere[o.v] = (dvere[o.v] || 0) + 1; dvereN++; }
    });
    // dveře vsazené do příček
    (data.partitions || []).forEach(function (p) {
      if (p.door && p.door.v) { dvere[p.door.v] = (dvere[p.door.v] || 0) + 1; dvereN++; }
    });

    return {
      moduly: moduly, plocha: plocha, prickyBm: prickyBm,
      okna: okna, oknaN: oknaN, dvere: dvere, dvereN: dvereN,
    };
  }

  /* =====================================================================
     CENA — z metrik a ceníku (UH_PRICING.modul)
     vrací { plocha, okna, dvere, pricky, celkem, rozpis:[...] }
     ===================================================================== */
  function price(data, pricing) {
    pricing = pricing || (global.UH_PRICING && global.UH_PRICING.modul) || {};
    var m = (data && data.cells) ? metrics(data) : data; // přijme i hotové metriky
    var oknaC = pricing.okna || {}, dvereC = pricing.dvere || {};

    var cPlocha = m.plocha * (pricing.cenaM2 || 0);
    var cPricky = m.prickyBm * (pricing.cenaPrickaBm || 0);

    var cOkna = 0, rozpisOkna = [];
    Object.keys(m.okna).forEach(function (t) {
      var c = (oknaC[t] || 0) * m.okna[t];
      cOkna += c;
      rozpisOkna.push({ typ: t, ks: m.okna[t], jc: oknaC[t] || 0, cena: c });
    });
    var cDvere = 0, rozpisDvere = [];
    Object.keys(m.dvere).forEach(function (t) {
      var c = (dvereC[t] || 0) * m.dvere[t];
      cDvere += c;
      rozpisDvere.push({ typ: t, ks: m.dvere[t], jc: dvereC[t] || 0, cena: c });
    });

    return {
      metrics: m,
      plocha: cPlocha, pricky: cPricky, okna: cOkna, dvere: cDvere,
      rozpisOkna: rozpisOkna, rozpisDvere: rozpisDvere,
      celkem: cPlocha + cPricky + cOkna + cDvere,
    };
  }

  /* =====================================================================
     BUILD — postaví reálnou 3D stavbu (THREE.Group) z dat
     Vrací Group vycentrovanou na střed půdorysu, podlahou na y=0.
     opts.colors — volitelně přepíše barvy.
     ===================================================================== */
  function build(data, opts) {
    var THREE = global.THREE;
    if (!THREE) { console.error('UH_MODULE.build: chybí THREE'); return null; }
    opts = opts || {};

    var S  = (data.module && data.module.size)   || GEO.size;
    var H  = (data.module && data.module.height) || GEO.height;
    var OV = (typeof data.overhang === 'number') ? data.overhang : GEO.overhang;
    var wallT = GEO.wallT, roofT = GEO.roofT, floorT = GEO.floorT, postS = GEO.postS, postOv = GEO.postOv;

    var C = Object.assign(
      { ext: 0x2f3033, oak: 0xc49a5e, post: 0x1c1d1f, roof: 0x232427, floor: 0x3c3d40, glass: 0xaad4e2, door: 0x6b6c70 },
      opts.colors || {}
    );
    var M = function (c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, metalness: 0.1 }, o || {})); };
    var MAT = {
      ext:  M(C.ext,  { roughness: 0.7, metalness: 0.28 }),
      oak:  M(C.oak,  { roughness: 0.85 }),
      post: M(C.post, { roughness: 0.55, metalness: 0.45 }),
      roof: M(C.roof, { roughness: 0.8, metalness: 0.2 }),
      floor:M(C.floor,{ roughness: 0.95 }),
      door: M(C.door, { roughness: 0.5, metalness: 0.3 }),
      glass:new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38 }),
    };

    var inner = new THREE.Group();

    /* --- stav z dat --- */
    var cellSet = new Set((data.cells || []).map(function (c) { return c[0] + ',' + c[1]; }));
    var edges = new Map();
    (data.openings || []).forEach(function (o) { edges.set(o.o + ':' + o.i + ':' + o.j, { kind: o.kind, v: o.v, off: o.off || 0 }); });

    /* --- pomocné --- */
    function panelToBox(e, u0, u1, y0, y1, t, mat) {
      var w = u1 - u0, h = y1 - y0, uc = (u0 + u1) / 2, yc = (y0 + y1) / 2;
      var geo = (e.o === 'V') ? new THREE.BoxGeometry(t, h, w) : new THREE.BoxGeometry(w, h, t);
      var mesh = new THREE.Mesh(geo, mat), x, z;
      if (e.o === 'V') { x = e.i * S; z = e.j * S + S / 2 + uc; }
      else { z = e.j * S; x = e.i * S + S / 2 + uc; }
      mesh.position.set(x, yc, z); mesh.castShadow = true; mesh.receiveShadow = true;
      return mesh;
    }
    function wallMats(interiorIndex) {
      var a = [MAT.ext, MAT.ext, MAT.ext, MAT.ext, MAT.ext, MAT.ext];
      a[interiorIndex] = MAT.oak; return a;
    }
    function openingCenter(off, w) { var lim = Math.max(0, S / 2 - w / 2); return clamp(off || 0, -lim, lim); }

    function enumerateEdges() {
      var ext = [], seen = new Set();
      cellSet.forEach(function (c) {
        var p = c.split(',').map(Number), i = p[0], j = p[1];
        var list = [{ o: 'V', i: i, j: j }, { o: 'V', i: i + 1, j: j }, { o: 'H', i: i, j: j }, { o: 'H', i: i, j: j + 1 }];
        list.forEach(function (e) {
          var k = e.o + ':' + e.i + ':' + e.j; if (seen.has(k)) return; seen.add(k);
          var a, b;
          if (e.o === 'V') { a = (e.i - 1) + ',' + e.j; b = e.i + ',' + e.j; }
          else { a = e.i + ',' + (e.j - 1); b = e.i + ',' + e.j; }
          var oa = cellSet.has(a), ob = cellSet.has(b);
          if (oa && ob) { /* vnitřní hrana = otevřeno */ } else ext.push({ e: e, k: k, plus: ob });
        });
      });
      return ext;
    }
    function enumeratePosts() {
      var nodes = new Set();
      cellSet.forEach(function (c) {
        var p = c.split(',').map(Number), i = p[0], j = p[1];
        [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].forEach(function (n) { nodes.add(n[0] + ',' + n[1]); });
      });
      return [...nodes].map(function (s) { return s.split(',').map(Number); });
    }

    function buildEdge(rec) {
      var e = rec.e, val = edges.get(rec.k), W = S;
      var interiorIndex = (e.o === 'V') ? (rec.plus ? 0 : 1) : (rec.plus ? 4 : 5);
      var add = function (u0, u1, y0, y1) { inner.add(panelToBox(e, u0, u1, y0, y1, wallT, wallMats(interiorIndex))); };
      if (!val) { add(-W / 2, W / 2, 0, H); return; }
      if (val.kind === 'door') {
        var dz = DOORS[val.v] || DOORS.single, w = Math.min(dz.w, W - 0.2), h = Math.min(dz.h, H), c = openingCenter(val.off, w);
        add(-W / 2, c - w / 2, 0, H); add(c + w / 2, W / 2, 0, H); add(c - w / 2, c + w / 2, h, H);
        if (val.v === 'sliding') { var g = panelToBox(e, c - w / 2, c + w / 2, 0, h, 0.05, MAT.glass); g.castShadow = false; inner.add(g); }
        else inner.add(panelToBox(e, c - w / 2, c + w / 2, 0, h, 0.06, MAT.door));
      } else {
        var wz = WINDOWS[val.v] || WINDOWS.standard, ww = Math.min(wz.w, W - 0.2), hh = wz.h,
            sl = Math.max(0, Math.min(wz.sill, H - hh)), cc = openingCenter(val.off, ww);
        add(-W / 2, cc - ww / 2, 0, H); add(cc + ww / 2, W / 2, 0, H);
        if (sl > 0.01) add(cc - ww / 2, cc + ww / 2, 0, sl);
        if (sl + hh < H - 0.01) add(cc - ww / 2, cc + ww / 2, sl + hh, H);
        var gw = panelToBox(e, cc - ww / 2, cc + ww / 2, sl, sl + hh, 0.05, MAT.glass); gw.castShadow = false; inner.add(gw);
      }
    }
    function buildRoofsFloors() {
      cellSet.forEach(function (c) {
        var p = c.split(',').map(Number), i = p[0], j = p[1];
        var x0 = i * S, x1 = (i + 1) * S, z0 = j * S, z1 = (j + 1) * S;
        if (!cellSet.has((i - 1) + ',' + j)) x0 -= OV;
        if (!cellSet.has((i + 1) + ',' + j)) x1 += OV;
        if (!cellSet.has(i + ',' + (j - 1))) z0 -= OV;
        if (!cellSet.has(i + ',' + (j + 1))) z1 += OV;
        var roof = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, roofT, z1 - z0), MAT.roof);
        roof.position.set((x0 + x1) / 2, H + roofT / 2, (z0 + z1) / 2); roof.castShadow = true; roof.receiveShadow = true; inner.add(roof);
        var fl = new THREE.Mesh(new THREE.BoxGeometry(S, floorT, S), MAT.floor);
        fl.position.set(i * S + S / 2, -floorT / 2, j * S + S / 2); fl.receiveShadow = true; inner.add(fl);
      });
    }
    function buildPosts() {
      enumeratePosts().forEach(function (n) {
        var col = new THREE.Mesh(new THREE.BoxGeometry(postS, H + 2 * postOv, postS), MAT.post);
        col.position.set(n[0] * S, H / 2, n[1] * S); col.castShadow = true; col.receiveShadow = true; inner.add(col);
      });
    }
    function buildPartition(p) {
      var T = GEO.wallT, h = H, mat = MAT.oak;
      var dx = p.x2 - p.x1, dy = p.y2 - p.y1, L = Math.hypot(dx, dy); if (L < 0.06) return;
      var ang = Math.atan2(-dy, dx), cx = (p.x1 + p.x2) / 2, cz = (p.y1 + p.y2) / 2;
      var place = function (lx, ly, w, hh) {
        if (w <= 0 || hh <= 0) return;
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, T * 0.7), mat);
        m.position.set(cx + lx * Math.cos(ang), ly, cz - lx * Math.sin(ang)); m.rotation.set(0, ang, 0);
        m.castShadow = true; m.receiveShadow = true; inner.add(m);
      };
      if (!p.door) { place(0, h / 2, L, h); return; }
      var dz = DOORS[p.door.v] || DOORS.single, dw = Math.min(dz.w, L - 0.1), dh = Math.min(dz.h, h);
      var sideL = (L / 2 - dw / 2);
      place(-(dw / 2 + sideL / 2), h / 2, sideL, h);
      place((dw / 2 + sideL / 2), h / 2, sideL, h);
      place(0, (dh + h) / 2, dw, h - dh);
    }

    /* --- sestavení --- */
    var ext = enumerateEdges();
    buildRoofsFloors();
    buildPosts();
    ext.forEach(buildEdge);
    (data.partitions || []).forEach(buildPartition);

    /* --- vycentrování na střed půdorysu, podlaha na zem --- */
    var cells = (data.cells || []);
    var maxI = 0, maxJ = 0;
    cells.forEach(function (c) { if (c[0] + 1 > maxI) maxI = c[0] + 1; if (c[1] + 1 > maxJ) maxJ = c[1] + 1; });
    var cx = (maxI * S) / 2, cz = (maxJ * S) / 2;
    inner.position.set(-cx, floorT, -cz);

    var g = new THREE.Group();
    g.add(inner);
    return g;
  }

  /* =====================================================================
     EXTERIÉROVÉ HRANY + AUTO-FASÁDA
     autoFacade(cells) → openings[]: osadí vnější stěny vchodem a okny,
     aby showroom modely nevypadaly jako holé bedny.
     ===================================================================== */
  function exteriorEdges(cells) {
    var set = new Set((cells || []).map(function (c) { return c[0] + ',' + c[1]; }));
    var ext = [], seen = new Set();
    set.forEach(function (c) {
      var p = c.split(',').map(Number), i = p[0], j = p[1];
      [{ o: 'V', i: i, j: j }, { o: 'V', i: i + 1, j: j }, { o: 'H', i: i, j: j }, { o: 'H', i: i, j: j + 1 }].forEach(function (e) {
        var k = e.o + ':' + e.i + ':' + e.j; if (seen.has(k)) return; seen.add(k);
        var a, b;
        if (e.o === 'V') { a = (e.i - 1) + ',' + e.j; b = e.i + ',' + e.j; }
        else { a = e.i + ',' + (e.j - 1); b = e.i + ',' + e.j; }
        var oa = set.has(a), ob = set.has(b);
        if (oa && ob) { /* vnitřní */ } else ext.push({ o: e.o, i: e.i, j: e.j, plus: ob });
      });
    });
    return ext;
  }
  function autoFacade(cells) {
    var ext = exteriorEdges(cells);
    if (!ext.length) return [];
    var doorIdx = 0, bestJ = -Infinity;
    ext.forEach(function (e, idx) { if (e.o === 'H' && e.j > bestJ) { bestJ = e.j; doorIdx = idx; } });
    var ops = [];
    ext.forEach(function (e, idx) {
      if (idx === doorIdx) ops.push({ o: e.o, i: e.i, j: e.j, kind: 'door', v: 'single', off: 0 });
      else if (idx % 2 === 0) ops.push({ o: e.o, i: e.i, j: e.j, kind: 'window', v: 'standard', off: 0 });
    });
    return ops;
  }

  global.UH_MODULE = {
    GEO: GEO, DOORS: DOORS, WINDOWS: WINDOWS,
    metrics: metrics, price: price, build: build,
    exteriorEdges: exteriorEdges, autoFacade: autoFacade,
  };
})(window);
