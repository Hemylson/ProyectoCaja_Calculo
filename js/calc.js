/* Cálculos de la caja. Unidades: x y h en cm, costo en COP.
   Este archivo no toca la página: se puede probar solo con Node. */
(function (raiz) {
  'use strict';

  function modelo(p) {
    const V = p.litros * 1000;        // cm3
    const k = p.solapas ? 4 : 2;      // 4x² con solapas, 2x² sin solapas
    const a = p.pc / 10000;           // COP por cm2 de cartón
    const b = p.pt / 50;              // COP por cm (dos líneas de cinta)
    const d = p.d;                    // cm de cinta que baja por cada costado
    const h = (x) => V / (x * x);
    const area = (x) => k * x * x + (4 * V) / x;
    const costo = (x) => a * area(x) + b * (x + 2 * d);
    const derivada = (x) => a * (2 * k * x - (4 * V) / (x * x)) + b;
    const segunda = (x) => a * (2 * k + (8 * V) / (x * x * x));
    return { V, k, a, b, d, h, area, costo, derivada, segunda };
  }

  /* Lados posibles para que x y h queden entre los límites. */
  function dominio(p) {
    const V = p.litros * 1000;
    const lo = Math.max(p.lmin, Math.sqrt(V / p.lmax));
    const hi = Math.min(p.lmax, Math.sqrt(V / p.lmin));
    return lo <= hi + 1e-9 ? { lo, hi: Math.max(lo, hi) } : null;
  }

  /* Busca dónde la derivada cambia de signo (bisección). */
  function resolver(p) {
    const dom = dominio(p);
    if (!dom) return null;
    const m = modelo(p);
    const { lo, hi } = dom;
    const pasos = [];
    let exacto, borde = null;

    if (m.derivada(lo) >= 0) { exacto = lo; borde = 'min'; }
    else if (m.derivada(hi) <= 0) { exacto = hi; borde = 'max'; }
    else {
      let a = lo, c = hi;
      while (c - a > 0.001) {
        const medio = (a + c) / 2;
        const pendiente = m.derivada(medio);
        pasos.push({ a, c, medio, pendiente });
        if (pendiente < 0) a = medio; else c = medio;
      }
      exacto = (a + c) / 2;
    }

    /* La caja se fabrica con precisión de milímetro, como en el informe. */
    const candidatos = [Math.floor(exacto * 10) / 10, Math.ceil(exacto * 10) / 10]
      .filter((x) => x >= lo - 1e-9 && x <= hi + 1e-9);
    const x = candidatos.length
      ? candidatos.reduce((mejor, v) => (m.costo(v) < m.costo(mejor) ? v : mejor))
      : exacto;

    return { x, exacto, borde, pasos, lo, hi, h: m.h(x), costo: m.costo(x) };
  }

  const api = { modelo, dominio, resolver };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Caja = api;
})(typeof window !== 'undefined' ? window : globalThis);
