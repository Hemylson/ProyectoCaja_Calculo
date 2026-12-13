(function () {
  'use strict';
  const { animate, stagger, svg } = window.anime;
  const F = window.Formato;
  const $ = (s) => document.querySelector(s);
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dur = (ms) => (quieto ? 1 : ms);

  const INICIAL = { litros: 27, pc: 6730, pt: 156, d: 5, lmin: 10, lmax: 60, actual: 30, envios: 5000 };
  const CAMPOS = {
    litros: { min: 0.1, max: 100000 },
    pc: { min: 1, max: 1e8, miles: true },
    pt: { min: 0, max: 1e7 },
    d: { min: 0, max: 100 },
    lmin: { min: 1, max: 1000 },
    lmax: { min: 1, max: 1000 },
    actual: { min: 1, max: 1000 },
    envios: { min: 0, max: 1e9, miles: true },
  };

  let p, sol, m, x;

  const vista = window.CajaVista.crear($('#escena'));

  const gCosto = window.Grafica.crear($('#g-costo'), {
    titulo: 'Costo por caja según el lado de la base', alto: 250, color: '#c98a3f',
    formato: (v) => F.num(v) + ' COP', alElegir: (v) => explorar(v),
  });
  const gDerivada = window.Grafica.crear($('#g-derivada'), {
    titulo: 'Derivada del costo según el lado de la base', alto: 220, color: '#3d9be0', cero: true,
    formato: (v) => F.num(v, 1) + ' COP/cm', alElegir: (v) => explorar(v),
  });

  /* ---------- Entradas ---------- */
  function leer() {
    const r = { solapas: $('#f-solapas').checked };
    let bien = true;
    for (const id in CAMPOS) {
      const c = CAMPOS[id], input = $('#f-' + id), aviso = $('#e-' + id);
      let t = input.value.trim().replace(/ /g, ' ');
      if (c.miles && /^\d{1,3}([.,\s]\d{3})+$/.test(t)) t = t.replace(/[.,\s]/g, '');
      t = t.replace(',', '.');
      let error = '';
      if (!/^\d+(\.\d+)?$/.test(t)) error = 'Escribe un número positivo.';
      else if (+t < c.min) error = 'Debe ser al menos ' + c.min + '.';
      else if (+t > c.max) error = 'Ese número es demasiado grande.';
      aviso.textContent = error;
      input.setAttribute('aria-invalid', error ? 'true' : 'false');
      if (error) bien = false; else r[id] = +t;
    }
    if (bien && r.lmin >= r.lmax) {
      $('#e-lmax').textContent = 'Debe ser mayor que el mínimo.';
      $('#f-lmax').setAttribute('aria-invalid', 'true');
      bien = false;
    }
    return bien ? r : null;
  }

  /* ---------- Números que cuentan ---------- */
  const contadores = new Map();
  function contar(sel, destino, dec) {
    const el = $(sel);
    const c = contadores.get(sel) || { v: 0 };
    contadores.set(sel, c);
    if (c.anim) c.anim.pause();
    el.setAttribute('aria-label', F.num(destino, dec));
    c.anim = animate(c, {
      v: destino, duration: dur(900), ease: 'out(4)',
      onUpdate: () => { el.textContent = F.num(c.v, dec); },
      onComplete: () => { el.textContent = F.num(destino, dec); },
    });
  }

  /* ---------- Recalcular todo ---------- */
  function calcular() {
    const nuevo = leer();
    const aviso = $('#aviso');
    if (!nuevo) {
      aviso.textContent = 'Corrige los datos marcados. Se muestran los últimos resultados válidos.';
      return;
    }
    const s = window.Caja.resolver(nuevo);
    if (!s) {
      const min = Math.pow(nuevo.lmin, 3) / 1000, max = Math.pow(nuevo.lmax, 3) / 1000;
      aviso.textContent = `Ese volumen no cabe en los límites de tamaño. Usa entre ${F.corto(min)} y ${F.corto(max)} litros, o cambia los límites.`;
      return;
    }
    aviso.textContent = '';
    p = nuevo; sol = s; m = window.Caja.modelo(p); x = s.x;

    $('#t-litros').textContent = F.corto(p.litros);
    contar('#r-x', sol.x, 1);
    contar('#r-h', sol.h, 1);
    contar('#r-costo', sol.costo, 0);

    const hActual = m.h(p.actual);
    const fuera = [p.actual, hActual].some((v) => v < p.lmin - 1e-9 || v > p.lmax + 1e-9);
    const ahorro = m.costo(p.actual) - sol.costo;
    const gana = ahorro >= 0;
    contar('#r-ahorro', Math.abs(ahorro), 0);
    contar('#r-anual', Math.abs(ahorro) * p.envios, 0);
    $('#l-ahorro').textContent = gana ? 'Ahorro por caja' : 'Sobrecosto por caja';
    $('#l-anual').textContent = (gana ? 'Ahorro' : 'Sobrecosto') + ' al año';
    $('#r-nota').textContent = [
      `Comparado con tu caja actual de ${F.num(p.actual, 1)} × ${F.num(p.actual, 1)} × ${F.num(hActual, 1)} cm.`,
      fuera ? 'Esa caja está fuera de los límites de tamaño.' : '',
      sol.borde ? 'El mejor lado queda en el límite de tamaño, no donde la derivada es cero.' : '',
    ].join(' ').trim();

    const deslizador = $('#f-x');
    deslizador.min = sol.lo.toFixed(2);
    deslizador.max = sol.hi.toFixed(2);

    let x1 = Math.min(sol.hi, Math.max(sol.x * 1.9, Math.min(p.actual * 1.15, sol.x * 3)));
    if (x1 - sol.lo < 1) x1 = sol.hi;
    const comun = { x0: sol.lo, x1: x1 > sol.lo ? x1 : sol.lo + 0.1, optimo: sol.x, actual: sol.x };
    gCosto.dibujar({ ...comun, f: m.costo });
    gDerivada.dibujar({ ...comun, f: m.derivada });

    vista.estado.litros = p.litros;
    vista.estado.d = p.d;
    vista.estado.solapas = p.solapas;
    moverCaja(sol.x);
    explorar(sol.x, true);
    tabla();
    pasos();
  }

  let animCaja;
  function moverCaja(lado) {
    if (animCaja) animCaja.pause();
    animCaja = animate(vista.estado, {
      x: lado, h: m.h(lado), duration: dur(600), ease: 'out(3)', onUpdate: vista.pintar, onComplete: vista.pintar,
    });
  }

  /* ---------- Explorar el lado ---------- */
  function explorar(v, sinCaja) {
    if (!sol) return;
    x = Math.min(sol.hi, Math.max(sol.lo, v));
    const d = m.derivada(x);
    $('#f-x').value = x;
    $('#x-lado').textContent = F.num(x, 1) + ' cm';
    $('#x-alto').textContent = F.num(m.h(x), 1) + ' cm';
    $('#x-costo').textContent = F.num(m.costo(x)) + ' COP';
    $('#x-der').textContent = F.num(d, 1);
    const v$ = $('#x-veredicto');
    const enOptimo = Math.abs(x - sol.x) < 0.06;
    let estado, texto;
    if (enOptimo) { estado = 'optimo'; texto = sol.borde ? 'Este es el costo mínimo dentro de los límites de tamaño.' : 'Este es el costo mínimo: al milímetro, la derivada es casi cero.'; }
    else if (d < 0) { estado = 'baja'; texto = 'La derivada es negativa: si agrandas la base, la caja sale más barata.'; }
    else { estado = 'sube'; texto = 'La derivada es positiva: si achicas la base, la caja sale más barata.'; }
    v$.dataset.estado = estado;
    v$.textContent = texto;
    gCosto.marcar(x);
    gDerivada.marcar(x);
    if (!sinCaja) {
      if (animCaja) animCaja.pause();
      vista.estado.x = x;
      vista.estado.h = m.h(x);
      vista.pintar();
    }
    $('#pie-caja').textContent = `Caja mostrada: ${F.num(x, 1)} × ${F.num(x, 1)} × ${F.num(m.h(x), 1)} cm`;
  }

  /* ---------- Tabla comparativa ---------- */
  function tabla() {
    const cubo = Math.cbrt(m.V), plana = Math.round((cubo * 4) / 3 * 10) / 10;
    const filas = [{ n: 'Óptima', x: sol.x }, { n: 'Tu caja actual', x: p.actual }];
    for (const [n, lado] of [['Cubo', cubo], ['Plana', plana]]) {
      const igual = filas.find((f) => Math.abs(f.x - lado) < 0.05);
      if (igual) igual.n += ` (${n.toLowerCase()})`; else filas.push({ n, x: lado });
    }
    $('#tabla tbody').innerHTML = filas.map((f) => {
      const c = m.costo(f.x), h = m.h(f.x);
      const fuera = [f.x, h].some((v) => v < p.lmin - 1e-9 || v > p.lmax + 1e-9);
      const exceso = 100 * (c / sol.costo - 1);
      return `<tr><th scope="row">${f.n}${fuera ? '<small>fuera de límites</small>' : ''}</th>
        <td>${F.num(f.x, 1)}</td><td>${F.num(h, 1)}</td><td>${F.num(c)}</td>
        <td><span class="barra" style="--v:${Math.min(1, c / (sol.costo * 1.5))}"></span>${Math.abs(exceso) < 0.05 ? 'mínimo' : (exceso > 0 ? '+' : '') + F.num(exceso, 1) + ' %'}</td></tr>`;
    }).join('');
  }

  /* ---------- Paso a paso ---------- */
  const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  function pasos() {
    const k = m.k, V = F.num(m.V), a = F.corto(m.a), b = F.corto(m.b), cuatroV = F.num(4 * m.V);
    const sinCinta = Math.cbrt((2 * m.V) / k);
    const ultimos = sol.pasos.length > 7 ? [...sol.pasos.slice(0, 5), null, ...sol.pasos.slice(-2)] : sol.pasos;
    const filas = ultimos.map((s) => s
      ? `<tr><td>${F.num(s.medio, 3)}</td><td>${F.num(s.pendiente, 2)}</td><td>${s.pendiente < 0 ? 'buscar a la derecha' : 'buscar a la izquierda'}</td></tr>`
      : '<tr><td colspan="3">…</td></tr>').join('');
    const resultado = sol.borde
      ? `<p>La derivada no cambia de signo dentro de los límites, así que el mínimo está en el borde: <b>x = ${F.num(sol.x, 1)} cm</b>.</p>`
      : `<p>El computador parte el intervalo a la mitad una y otra vez y se queda con el lado donde la derivada cambia de signo. Se llama bisección y aquí tomó ${sol.pasos.length} pasos.</p>
         <div class="desliza"><table class="mini"><thead><tr><th>x (cm)</th><th>C′(x)</th><th>Siguiente paso</th></tr></thead><tbody>${filas}</tbody></table></div>
         <p>El cambio de signo está en x ≈ ${F.num(sol.exacto, 2)} cm. Redondeado al milímetro: <b>x = ${F.num(sol.x, 1)} cm</b> y h = ${F.num(sol.h, 1)} cm.</p>`;

    $('#pasos').innerHTML = [
      ['Dejar una sola variable', `<p>La caja tiene base cuadrada y debe guardar ${V} cm³.</p>
        <div class="formula">x²h = ${V} <span>por lo tanto</span> h = ${frac(V, 'x²')}</div>`],
      ['Escribir el área de cartón', `<p>${p.solapas ? 'La lámina con solapas mide 4x de ancho y h + x de alto.' : 'Son dos tapas de área x² y cuatro caras de área xh.'}</p>
        <div class="formula">A(x) = ${k}x² + ${frac(cuatroV, 'x')}</div>`],
      ['Convertir el área en costo', `<p>Se multiplica por el precio del cartón y se suma la cinta.</p>
        <div class="formula">C(x) = ${a} (${k}x² + ${frac(cuatroV, 'x')}) + ${b} (x + ${F.corto(2 * m.d || 0)})</div>`],
      ['Derivar', `<p>Con la regla de la potencia, sabiendo que 1/x = x⁻¹.</p>
        <div class="formula">C′(x) = ${F.corto(m.a * 2 * k)}x − ${frac(F.num(m.a * 4 * m.V), 'x²')} + ${b}</div>
        <p class="nota">Sin la cinta se despeja a mano: x³ = ${F.num((2 * m.V) / k)}, o sea x ≈ ${F.num(sinCinta, 1)} cm.</p>`],
      ['Encontrar dónde la derivada vale cero', resultado],
      ['Comprobar que es un mínimo', `<p>La segunda derivada es positiva para cualquier x mayor que cero, así que la curva tiene forma de U.</p>
        <div class="formula">C″(x) = ${F.corto(m.a * 2 * k)} + ${frac(F.num(m.a * 8 * m.V), 'x³')} &gt; 0</div>
        <p>En x = ${F.num(sol.x, 1)} vale ${F.num(m.segunda(sol.x), 1)}.</p>`],
    ].map(([t, c]) => `<li><h3>${t}</h3>${c}</li>`).join('');
  }

  /* ---------- Plegado ---------- */
  let animPlegado;
  const rango = $('#f-plegado'), boton = $('#b-plegar');
  const etiquetar = () => { boton.textContent = vista.estado.plegado > 0.5 ? 'Desarmar caja' : 'Armar caja'; };
  function plegar(a, ms) {
    if (animPlegado) animPlegado.pause();
    animPlegado = animate(vista.estado, {
      plegado: a, duration: dur(ms), ease: 'inOut(2)',
      onUpdate: () => { rango.value = vista.estado.plegado * 100; vista.pintar(); },
      onComplete: () => { rango.value = a * 100; vista.pintar(); etiquetar(); },
    });
  }
  rango.addEventListener('input', () => {
    if (animPlegado) animPlegado.pause();
    vista.estado.plegado = rango.value / 100;
    vista.pintar();
    etiquetar();
  });
  boton.addEventListener('click', () => plegar(vista.estado.plegado > 0.5 ? 0 : 1, 2200));

  /* ---------- Eventos ---------- */
  let espera;
  $('#datos').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(calcular, 300); });
  $('#datos').addEventListener('submit', (e) => e.preventDefault());
  $('#b-reiniciar').addEventListener('click', () => {
    for (const id in INICIAL) $('#f-' + id).value = INICIAL[id];
    $('#f-solapas').checked = true;
    calcular();
  });
  $('#f-x').addEventListener('input', (e) => explorar(+e.target.value));
  $('#b-optimo').addEventListener('click', () => { explorar(sol.x, true); moverCaja(sol.x); });

  calcular();
  vista.pintar();
  setTimeout(() => plegar(1, 2800), dur(500));

  /* Las curvas se trazan cuando aparecen en pantalla. */
  const observador = new IntersectionObserver((entradas) => {
    if (!entradas[0].isIntersecting || quieto) return;
    observador.disconnect();
    [gCosto.linea(), gDerivada.linea()].forEach((linea) => {
      if (linea) animate(svg.createDrawable(linea), { draw: ['0 0', '0 1'], duration: 1600, ease: 'inOut(2)' });
    });
  }, { threshold: 0.4 });
  observador.observe($('#g-costo'));

  const listaPasos = new IntersectionObserver((entradas) => {
    if (!entradas[0].isIntersecting || quieto) return;
    listaPasos.disconnect();
    animate('#pasos > li', { opacity: [0, 1], x: [-18, 0], delay: stagger(110), duration: 600, ease: 'out(3)' });
  }, { threshold: 0.05 });
  listaPasos.observe($('#pasos'));
})();
