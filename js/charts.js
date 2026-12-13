/* Gráficas SVG del costo y de su derivada, con lectura al pasar el cursor. */
(function () {
  'use strict';
  const F = window.Formato;
  const NS = 'http://www.w3.org/2000/svg';

  const nodo = (tipo, attrs, padre) => {
    const n = document.createElementNS(NS, tipo);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(n);
    return n;
  };

  function marcas(min, max, cuantas) {
    const bruto = (max - min) / cuantas || 1;
    const base = Math.pow(10, Math.floor(Math.log10(bruto)));
    const paso = [1, 2, 2.5, 5, 10].map((m) => m * base).find((v) => v >= bruto);
    const r = [];
    for (let v = Math.ceil(min / paso) * paso; v <= max + paso * 1e-6; v += paso) r.push(v);
    return { valores: r, dec: paso < 1 ? 1 : 0 };
  }

  function crear(contenedor, opciones) {
    let datos = null, escalas = null;
    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.hidden = true;

    function dibujar(d) {
      datos = d || datos;
      if (!datos) return;
      const W = contenedor.clientWidth, H = opciones.alto;
      if (!W) return;
      contenedor.textContent = '';
      const m = { i: 56, d: 14, a: 12, b: 34 };
      const svg = nodo('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opciones.titulo }, contenedor);
      contenedor.appendChild(tip);

      const { x0, x1, f } = datos;
      const pts = Array.from({ length: 161 }, (_, i) => x0 + ((x1 - x0) * i) / 160).map((x) => [x, f(x)]);
      let y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
      if (opciones.cero) { y0 = Math.min(y0, 0); y1 = Math.max(y1, 0); }
      const holgura = (y1 - y0) * 0.08 || 1;
      y0 -= holgura; y1 += holgura;

      const X = (v) => m.i + ((v - x0) / (x1 - x0 || 1)) * (W - m.i - m.d);
      const Y = (v) => m.a + (1 - (v - y0) / (y1 - y0)) * (H - m.a - m.b);
      escalas = { X, Y, W, H, m };

      const ty = marcas(y0, y1, 4), tx = marcas(x0, x1, Math.max(3, Math.floor(W / 90)));
      ty.valores.forEach((v) => {
        nodo('line', { x1: m.i, x2: W - m.d, y1: Y(v), y2: Y(v), class: 'rejilla' }, svg);
        nodo('text', { x: m.i - 8, y: Y(v) + 4, class: 'eje', 'text-anchor': 'end' }, svg).textContent = F.num(v, ty.dec);
      });
      tx.valores.forEach((v) => {
        nodo('text', { x: X(v), y: H - 18, class: 'eje', 'text-anchor': 'middle' }, svg).textContent = F.num(v, tx.dec);
      });
      nodo('text', { x: W - m.d, y: H - 3, class: 'eje', 'text-anchor': 'end' }, svg).textContent = 'lado de la base x (cm)';
      if (opciones.cero) nodo('line', { x1: m.i, x2: W - m.d, y1: Y(0), y2: Y(0), class: 'cero' }, svg);

      nodo('line', { x1: X(datos.optimo), x2: X(datos.optimo), y1: m.a, y2: H - m.b, class: 'guia-optimo' }, svg);
      const linea = nodo('path', {
        d: pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(''),
        class: 'curva', stroke: opciones.color,
      }, svg);
      nodo('circle', { cx: X(datos.optimo), cy: Y(f(datos.optimo)), r: 5, class: 'punto-optimo' }, svg);
      const actual = nodo('circle', { r: 6, fill: opciones.color, class: 'punto-actual' }, svg);
      const cruz = nodo('line', { y1: m.a, y2: H - m.b, class: 'cruz', visibility: 'hidden' }, svg);
      escalas.actual = actual;
      escalas.cruz = cruz;
      escalas.linea = linea;
      marcar(datos.actual);

      const aDato = (e) => {
        const r = svg.getBoundingClientRect();
        const v = x0 + ((e.clientX - r.left - m.i) / (W - m.i - m.d)) * (x1 - x0);
        return Math.min(x1, Math.max(x0, v));
      };
      let abajo = false;
      svg.addEventListener('pointerdown', (e) => { abajo = true; opciones.alElegir(aDato(e)); });
      window.addEventListener('pointerup', () => { abajo = false; }, { once: true });
      svg.addEventListener('pointermove', (e) => {
        const v = aDato(e);
        cruz.setAttribute('x1', X(v));
        cruz.setAttribute('x2', X(v));
        cruz.setAttribute('visibility', 'visible');
        tip.hidden = false;
        tip.innerHTML = `<b>${opciones.formato(f(v))}</b><span>x = ${F.num(v, 1)} cm</span>`;
        tip.style.left = Math.min(W - 130, Math.max(0, X(v) + 10)) + 'px';
        tip.style.top = '6px';
        if (abajo && e.buttons) opciones.alElegir(v);
      });
      svg.addEventListener('pointerleave', () => { tip.hidden = true; cruz.setAttribute('visibility', 'hidden'); });
    }

    function marcar(x) {
      if (!datos || !escalas) return;
      datos.actual = x;
      escalas.actual.setAttribute('cx', escalas.X(x));
      escalas.actual.setAttribute('cy', escalas.Y(datos.f(x)));
    }

    let anchoPrevio = 0;
    new ResizeObserver(() => {
      if (contenedor.clientWidth !== anchoPrevio) { anchoPrevio = contenedor.clientWidth; dibujar(); }
    }).observe(contenedor);

    return { dibujar, marcar, linea: () => escalas && escalas.linea };
  }

  window.Grafica = { crear };
})();
