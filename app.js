'use strict';
{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const iso = (dias = 0) => { const d = new Date(); d.setDate(d.getDate() + dias); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const azarEn = n => Math.floor(Math.random() * n);

/* ---------- Datos guardados en el movil ---------- */
const VACIO = () => ({ series: {}, votos: {}, azar: 25, ultima: '' });
let E;
try { E = { ...VACIO(), ...JSON.parse(localStorage.getItem('estado') || '{}') }; } catch { E = VACIO(); }
const guardar = () => { try { localStorage.setItem('estado', JSON.stringify(E)); } catch { aviso('No se ha podido guardar'); } };

/* Peso de cada voto en los gustos. Los indiferentes son neutros. */
const V = { apunto: ['La apunto', 1], no: ['No la apunto', -.7], igualno: ['Indiferente, sin ver', 0], gusta: ['Me gustó', 2], disgusta: ['No me gustó', -2], igualsi: ['Indiferente, vista', 0] };

/* ---------- Lista de series publicada en internet ---------- */
const LISTA = 'https://raw.githubusercontent.com/sherranz/lista-series/main/lista.json';

function meter(x) {
  if (!x.id || !x.title || !Array.isArray(x.plats)) return 0;
  const s = E.series[x.id];
  E.series[x.id] = { id: x.id, title: x.title, sin: x.sin || '', g: x.g || [], pais: x.pais || '', fecha: x.fecha || '', plats: x.plats, nueva: x.proxima && x.proxima <= iso() ? x.proxima : x.nueva || '', proxima: x.proxima || '', tipo: x.tipo || 'serie', img: x.img || '', urls: x.urls || {}, alta: s?.alta || iso() };
  return s ? 0 : 1;
}

let buscando = false, fallo = '';
/* Se lanza al arrancar y al volver a la app: como mucho una descarga al dia, salvo que se fuerce. */
async function actualizar(forzar) {
  if (buscando || (!forzar && E.ultima === iso())) return;
  buscando = true; fallo = ''; estado(); if (!cur) carta();
  try {
    const r = await fetch(LISTA, { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const lista = (await r.json()).series;
    if (!lista?.length) throw new Error('lista vacia');
    let nuevas = 0;
    for (const x of lista) nuevas += meter(x);
    const ids = new Set(lista.map(x => x.id));
    for (const id in E.series) if (!ids.has(id) && !E.votos[id]) delete E.series[id];
    E.ultima = iso(); guardar();
    if (nuevas) aviso(nuevas === 1 ? '1 serie nueva en el mazo' : nuevas + ' series nuevas en el mazo');
  } catch { fallo = 'red'; }
  buscando = false; estado();
  if (cur && !E.series[cur]) cur = null;
  if (!cur) { elegir(); carta(); }
}

/* ---------- Eleccion de cartas ---------- */
let cur = null, modo = '', pila = [], vuela = false, g = null;
const futura = s => s.fecha > iso();
const reciente = s => s.fecha >= iso(-90);
const rasgos = s => [...s.g, s.pais && 'País: ' + s.pais].filter(Boolean);
function pesos() {
  const m = {};
  for (const [id, v] of Object.entries(E.votos)) { const s = E.series[id]; if (s && V[v.v]?.[1]) for (const r of rasgos(s)) { (m[r] ??= [0, 0]); m[r][0] += V[v.v][1]; m[r][1]++; } }
  for (const k in m) m[k] = m[k][0] / (m[k][1] + 1);
  return m;
}
function elegir() {
  const p = $('plat').value, k = $('tipo').value, q = Object.values(E.series).filter(s => ($('prox').checked ? vienePronto(s) && E.votos[s.id]?.prox !== estreno(s) : pendiente(s)) && (!p || s.plats.includes(p)) && (!k || (s.tipo || 'serie') === k));
  if (!q.length) return cur = null;
  if ($('prox').checked) { modo = ''; return cur = q.sort((a, b) => estreno(a).localeCompare(estreno(b)))[0].id; }
  const w = pesos(), n = Object.keys(E.votos).length;
  if (n < 4 || Math.random() * 100 < E.azar) { modo = n < 4 ? '' : 'azar'; cur = q[azarEn(q.length)].id; }
  else {
    modo = 'gusto';
    const punt = s => { const r = rasgos(s); return r.reduce((a, x) => a + (w[x] || 0), 0) / (r.length || 1) + (reciente(s) ? .3 : 0) + (s.nota ? (s.nota - 6.5) * .08 : 0) + Math.random() * .35; };
    cur = q.map(s => [punt(s), s.id]).sort((a, b) => b[0] - a[0])[0][1];
  }
}

/* ---------- Pantallas ---------- */
const aviso = t => { const a = $('aviso'); a.textContent = t; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.hidden = true, 2600); };
const dia = f => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); };
/* Una serie votada vuelve al mazo si estrena temporada despues del voto, o si era
   "indiferente, sin ver" y han pasado 30 dias. */
const DIAS_INDIFERENTE = 30;
const diaDe = ts => new Date(ts).toLocaleDateString('sv-SE');
const conTemporada = (s, v) => !!s.nueva && s.nueva <= iso() && s.nueva > diaDe(v.ts);
const pendiente = s => { const v = E.votos[s.id]; return !v || conTemporada(s, v) || (v.v === 'igualno' && Date.now() - v.ts >= DIAS_INDIFERENTE * 864e5); };
/* Proximos estrenos: titulos sin estrenar y temporadas anunciadas (aunque la serie ya este votada). */
const vienePronto = s => futura(s) || (s.proxima || '') > iso();
const estreno = s => (s.proxima || '') > iso() ? s.proxima : s.fecha;
const cuando = s => (s.proxima || '') > iso() ? 'Nueva temporada el ' + dia(s.proxima) : !s.fecha ? '' : futura(s) ? 'Se estrena el ' + dia(s.fecha) : reciente(s) ? 'Estrenada el ' + dia(s.fecha) : s.fecha.slice(0, 4);

function vacio() {
  const v = $('vacio');
  if (buscando) v.innerHTML = '<h2>Buscando series…</h2>';
  else if (fallo) v.innerHTML = '<h2>No se puede descargar la lista</h2><p>Comprueba internet y vuelve a probar.</p><button class="lleno" id="otra">Reintentar</button>';
  else v.innerHTML = `<h2>No quedan cartas</h2><p>${$('prox').checked ? 'No hay próximos estrenos en la lista.' : $('plat').value || $('tipo').value ? 'Prueba con otro filtro o busca más.' : 'Ya las has votado todas.'}</p><button class="lleno" id="otra">Buscar más</button>`;
}
function carta() {
  const c = $('carta'), s = cur && E.series[cur];
  c.className = ''; c.style.cssText = ''; $('sello').style.opacity = 0; c.hidden = !s; $('vacio').hidden = !!s;
  document.querySelectorAll('.votos button').forEach(b => b.disabled = !s);
  if (!s) return vacio();
  $('vista').querySelectorAll('button').forEach(b => b.disabled = futura(s));
  const w = pesos(), top = s.g.filter(x => w[x] > 0).sort((a, b) => w[b] - w[a])[0];
  const v = E.votos[s.id];
  const por = s.nueva && s.nueva <= iso() && s.nueva >= iso(-90) ? 'Nueva temporada' : v ? 'La dejaste en indiferente: ¿y ahora?' : modo === 'azar' ? 'Carta al azar, a ver si cuela' : modo === 'gusto' && top ? 'Porque te va: ' + top.toLowerCase() : reciente(s) ? 'Novedad' : '';
  c.innerHTML = `<div class="arte">${cartel(s)}<span class="pl">${tipoDe(s)} · ${esc(s.plats.join(' · '))}</span></div><div class="txt"><h2>${esc(s.title)}</h2><p class="meta">${esc([s.g.join(', '), s.pais, s.temp && (s.temp === 1 ? '1 temporada' : s.temp + ' temporadas')].filter(Boolean).join(' · '))}</p><p class="sin">${esc(s.sin || 'Sin sinopsis en español.')}</p>${s.reparto ? `<p class="rep">Con ${esc(s.reparto)}</p>` : ''}<p class="rep">${esc([cuando(s), s.nota && 'Nota ' + s.nota.toFixed(1).replace('.', ',')].filter(Boolean).join(' · '))} · <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.title + ({ pelicula: ' película', documental: ' documental' }[s.tipo] || ' serie') + ' tráiler')}">Tráiler</a></p>${por ? `<p class="porque">${esc(por)}</p>` : ''}</div>`;
}
const cartel = s => /^https:\/\//.test(s.img || '') ? `<img src="${esc(s.img)}" alt="" draggable="false">` : '';
const BUSCA = {
  'Netflix': q => 'https://www.netflix.com/search?q=' + q,
  'Prime Video': q => 'https://www.primevideo.com/search?phrase=' + q,
  'Movistar Plus+': q => 'https://www.google.com/search?q=site%3Amovistarplus.es+' + q,
};
/* Ficha directa si la lista la trae y es de la web de esa plataforma; si no, busqueda. */
const WEB = { 'Netflix': /^https:\/\/www\.netflix\.com\//, 'Prime Video': /^https:\/\/www\.primevideo\.com\//, 'Movistar Plus+': /^https:\/\/www\.movistarplus\.es\// };
const enlace = (s, p) => WEB[p].test(s.urls?.[p] || '') ? esc(s.urls[p]) : BUSCA[p](encodeURIComponent(s.title));
const tipoDe = s => ({ pelicula: 'Película', documental: 'Documental' }[s.tipo] || 'Serie');
const verEn = s => s.plats.filter(p => BUSCA[p]).map(p => `<a class="plano nf" target="_blank" rel="noopener" href="${enlace(s, p)}">Ver en ${p}</a>`).join('');
function listas() {
  const fila = (s, a) => `<div class="fila"><div class="mini">${cartel(s)}</div><div><b>${esc(s.title)}</b><small>${esc([tipoDe(s), s.plats.join(', '), cuando(s)].filter(Boolean).join(' · '))}</small></div><div class="acc">${a}</div></div>`;
  const vs = Object.entries(E.votos).filter(([i]) => E.series[i]).sort((a, b) => b[1].ts - a[1].ts), ap = vs.filter(([, v]) => v.v === 'apunto');
  const bt = (i, c, t) => `<button class="plano" data-id="${i}" data-c="${c}">${t}</button>`;
  $('pend').innerHTML = ap.length ? ap.map(([i]) => { const s = E.series[i]; return fila(s, verEn(s) + bt(i, 'gusta', 'Vista, me gustó') + bt(i, 'igualsi', 'Vista, indiferente') + bt(i, 'disgusta', 'Vista, no me gustó') + bt(i, 'no', 'Quitar')); }).join('') : '<p>Aún no has apuntado ninguna. Desliza una carta a la derecha y aparecerá aquí.</p>';
  $('hist').innerHTML = vs.length ? vs.map(([i, v]) => fila(E.series[i], `<select data-id="${i}" aria-label="Voto">${Object.keys(V).map(k => `<option value="${k}"${k === v.v ? ' selected' : ''}>${V[k][0]}</option>`).join('')}<option value="">Borrar voto</option></select>`)).join('') : '<p>Todavía nada.</p>';
  const w = Object.entries(pesos()).filter(([k]) => !k.startsWith('País')).sort((a, b) => b[1] - a[1]);
  $('barras').innerHTML = w.length ? w.map(([k, x]) => `<div class="barra"><span>${esc(k)}</span><div><i class="${x > 0 ? 'mas' : ''}" style="width:${Math.min(50, Math.abs(x) / 2 * 50)}%;${x > 0 ? 'left' : 'right'}:50%"></i></div></div>`).join('') + '<div class="ejes"><span>Menos</span><span>Más</span></div>' : '<p>Vota unas cuantas cartas y aquí verás qué géneros te van.</p>';
}
function estado() {
  const q = Object.values(E.series).filter(pendiente).length;
  $('estado').textContent = buscando ? 'Buscando…' : fallo ? 'No se ha podido descargar la lista.' : (E.ultima ? 'Última búsqueda: ' + (E.ultima === iso() ? 'hoy' : dia(E.ultima)) + '. ' : '') + `Quedan ${q} cartas por votar.`;
  $('buscar').disabled = buscando;
}

/* ---------- Votar ---------- */
function anotar(id, v) { if (v) E.votos[id] = { v, ts: Date.now(), prox: E.series[id] && estreno(E.series[id]) }; else delete E.votos[id]; guardar(); listas(); estado(); }
const DIR = { apunto: [1, 0], no: [-1, 0], gusta: [0, -1], disgusta: [0, 1], igualno: [0, 0], igualsi: [0, 0] };
function votar(v) {
  if (!cur || vuela) return;
  if (document.querySelector(`.votos [data-v=${v}]`).disabled) { aviso('Aún no se ha estrenado'); return carta(); }
  vuela = true; const c = $('carta'), [x, y] = DIR[v];
  pila.push([cur, E.votos[cur]]); $('undo').disabled = false;
  $('sello').textContent = V[v][0]; $('sello').style.opacity = 1;
  c.classList.add('suelta'); c.style.transform = `translate(${x * 130}%,${y * 130}%) rotate(${x * 18}deg)`; c.style.opacity = 0;
  anotar(cur, v);
  setTimeout(() => { vuela = false; elegir(); carta(); }, 300);
}
document.querySelector('.votos').onclick = e => { const b = e.target.closest('button'); if (b) votar(b.dataset.v); };
$('undo').onclick = () => { if (vuela) return; const [id, antes] = pila.pop() || []; $('undo').disabled = !pila.length; if (!id) return; cur = id; modo = ''; if (antes) E.votos[id] = antes; else delete E.votos[id]; guardar(); listas(); estado(); carta(); };

const c = $('carta');
const hacia = (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 70 ? '' : Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'apunto' : 'no') : (y < 0 ? 'gusta' : 'disgusta');
c.onpointerdown = e => { if (e.target.closest('a') || vuela || !e.isPrimary) return; g = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); c.classList.remove('suelta'); };
c.onpointermove = e => { if (!g) return; const x = e.clientX - g[0], y = e.clientY - g[1], v = hacia(x, y); c.style.transform = `translate(${x}px,${y}px) rotate(${x / 18}deg)`; $('sello').style.opacity = v ? 1 : 0; if (v) $('sello').textContent = V[v][0]; };
const fin = e => { if (!g) return; const v = e.type === 'pointerup' ? hacia(e.clientX - g[0], e.clientY - g[1]) : ''; g = null; if (v) return votar(v); c.classList.add('suelta'); c.style.transform = ''; $('sello').style.opacity = 0; };
c.onpointerup = fin; c.onpointercancel = fin;

/* ---------- Resto de controles ---------- */
const tab = t => { document.body.dataset.tab = t; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); scrollTo(0, 0); };
document.querySelector('nav').onclick = e => { const t = e.target.dataset.t; if (t) tab(t); };
window.atras = () => document.body.dataset.tab !== 'ver' && (tab('ver'), true); // boton Atras de Android
$('plat').onchange = $('tipo').onchange = $('prox').onchange = () => { elegir(); carta(); };
$('pend').onclick = e => { const b = e.target.closest('button'); if (b) anotar(b.dataset.id, b.dataset.c); };
$('hist').onchange = e => { anotar(e.target.dataset.id, e.target.value); if (!cur) { elegir(); carta(); } };
const pinta = () => $('azarv').textContent = $('azar').value + ' de cada 100';
$('azar').value = E.azar; pinta();
$('azar').oninput = () => { E.azar = +$('azar').value; pinta(); };
$('azar').onchange = guardar;
$('buscar').onclick = () => actualizar(true);
$('reponer').onclick = () => {
  const ids = Object.keys(E.votos).filter(i => E.votos[i].v === 'igualno');
  for (const i of ids) delete E.votos[i];
  guardar(); listas(); estado(); if (!cur) { elegir(); carta(); }
  aviso(!ids.length ? 'No hay ninguna en indiferente sin ver' : ids.length === 1 ? '1 vuelve al mazo' : ids.length + ' vuelven al mazo');
};
$('vacio').onclick = e => { if (e.target.id === 'otra') actualizar(true); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizar(); });

tab('ver'); elegir(); carta(); listas(); estado(); actualizar();
}
