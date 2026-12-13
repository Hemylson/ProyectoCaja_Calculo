/* Caja 3D hecha con CSS: cuatro caras unidas y sus solapas, que se pliegan. */
(function () {
  'use strict';
  const F = window.Formato;

  function crear(escena) {
    const giro = escena.querySelector('.giro');
    const lamina = escena.querySelector('.lamina');

    const el = (clase, padre) => {
      const n = document.createElement('div');
      n.className = clase;
      padre.appendChild(n);
      return n;
    };

    const caras = [];
    let padre = lamina;
    for (let i = 0; i < 4; i++) {
      const cara = el('cara cara-' + i, padre);
      const arriba = el('solapa arriba', cara);
      const abajo = el('solapa abajo', cara);
      caras.push({ cara, arriba, abajo });
      padre = cara;
    }
    const sello = el('sello', caras[0].cara);
    sello.innerHTML =
      '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M10 26V6M3 13l7-9 7 9M30 26V6M23 13l7-9 7 9M3 29h34"/></svg><span></span>';
    const cintaTapa = el('cinta cinta-tapa', caras[0].arriba);
    const cintaDer = el('cinta cinta-lado', caras[1].cara);
    const cintaIzq = el('cinta cinta-lado', caras[3].cara);

    const estado = { plegado: 0, rx: -24, ry: -32, x: 23.6, h: 48.5, d: 5, litros: 27, solapas: true };

    /* Reparte el plegado en tres tiempos: paredes, solapas y cinta. */
    const tramo = (t, ini, fin) => Math.min(1, Math.max(0, (t - ini) / (fin - ini)));

    function pintar() {
      const { plegado: t, x, h, solapas } = estado;
      const ancho = escena.clientWidth, alto = escena.clientHeight;
      if (!ancho || !alto) return;

      const tapa = solapas ? x / 2 : x;
      const sPlana = Math.min((ancho * 0.9) / (4 * x), (alto * 0.86) / (h + 2 * tapa));
      const sCaja = Math.min((ancho * 0.54) / (x * 1.35), (alto * 0.7) / (h + x * 0.55));
      const paredes = tramo(t, 0, 0.55);
      const s = sPlana + (sCaja - sPlana) * paredes;
      const w = x * s, H = h * s, T = tapa * s;

      lamina.style.setProperty('--w', w + 'px');
      lamina.style.setProperty('--h', H + 'px');
      lamina.style.setProperty('--t', T + 'px');

      const tx = -2 * w + (2 * w - w / 2) * paredes;
      const tz = (w / 2) * paredes;
      lamina.style.transform = `translate3d(${tx}px, ${-H / 2}px, ${tz}px)`;
      giro.style.transform = `rotateX(${estado.rx * paredes}deg) rotateY(${estado.ry * paredes}deg)`;

      const ang = 90 * paredes;
      for (let i = 1; i < 4; i++) caras[i].cara.style.transform = `rotateY(${ang}deg)`;

      const dentro = 90 * tramo(t, 0.55, 0.75);
      const fuera = 90 * tramo(t, 0.72, 0.9);
      caras.forEach((c, i) => {
        const exterior = i % 2 === 0;
        const a = solapas ? (exterior ? fuera : dentro) : fuera;
        const sep = exterior ? 1 : 0;
        c.arriba.style.transform = `translateY(${-sep}px) rotateX(${a}deg)`;
        c.abajo.style.transform = `translateY(${sep}px) rotateX(${-a}deg)`;
        /* Sin solapas solo la primera cara lleva tapa y fondo. */
        c.arriba.hidden = c.abajo.hidden = !solapas && i !== 0;
      });

      const cinta = tramo(t, 0.9, 1);
      const anchoCinta = Math.max(5, Math.min(4.8 * s, w * 0.22));
      const bajada = Math.min(estado.d, h) * s;
      cintaTapa.style.height = anchoCinta + 'px';
      cintaTapa.style.top = (solapas ? 0 : T / 2) - anchoCinta / 2 + 'px';
      cintaTapa.style.transform = `translateZ(1.5px) scaleX(${cinta})`;
      cintaTapa.style.opacity = cinta > 0 ? 1 : 0;
      [cintaDer, cintaIzq].forEach((c) => {
        c.style.width = anchoCinta + 'px';
        c.style.height = bajada * cinta + 'px';
        c.style.opacity = cinta > 0 ? 1 : 0;
      });

      sello.style.fontSize = Math.max(9, Math.min(15, w * 0.11)) + 'px';
      sello.querySelector('span').textContent = F.corto(estado.litros) + ' L';
      sello.style.opacity = w > 46 ? 1 : 0;
    }

    /* Girar la caja arrastrando. */
    let ultimo = null;
    escena.addEventListener('pointerdown', (e) => { ultimo = e; escena.setPointerCapture(e.pointerId); });
    escena.addEventListener('pointermove', (e) => {
      if (!ultimo) return;
      estado.ry += (e.clientX - ultimo.clientX) * 0.5;
      estado.rx = Math.max(-75, Math.min(20, estado.rx - (e.clientY - ultimo.clientY) * 0.35));
      ultimo = e;
      pintar();
    });
    ['pointerup', 'pointercancel'].forEach((n) => escena.addEventListener(n, () => { ultimo = null; }));
    escena.addEventListener('keydown', (e) => {
      const giros = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
      if (!giros[e.key]) return;
      e.preventDefault();
      estado.ry += giros[e.key][0];
      estado.rx += giros[e.key][1];
      pintar();
    });
    new ResizeObserver(pintar).observe(escena);

    return { estado, pintar };
  }

  window.CajaVista = { crear };
})();
