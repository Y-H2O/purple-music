import './style.css';
import { App } from '@capacitor/app';
import { tabs } from './tabs.js';
import { el, icon, popBack } from './util.js';
import { loadLibrary, refreshLibrary, lib } from './library.js';
import { restore, on, current } from './player.js';
import { mountPlayerUI } from './playerui.js';

const app = document.getElementById('app');
const views = el('main', { id: 'views' }), nav = el('nav'), dock = el('div');
app.append(views, dock, nav);

const hosts = [], btns = [];
function show(i) {
  hosts.forEach((h, j) => { h.hidden = j !== i; btns[j].classList.toggle('on', j === i); });
  window.dispatchEvent(new Event('resize')); // las listas virtuales se redibujan al volver a ser visibles
}
tabs.forEach((t, i) => {
  const h = el('section', { class: 'view', hidden: i > 0 });
  const b = el('button', { class: 'tab' + (i ? '' : ' on'), onclick: () => show(i) }, icon(t.icon), el('span', {}, t.label));
  views.append(h); nav.append(b); hosts.push(h); btns.push(b);
  t.mount(h);
});
mountPlayerUI(dock);

// Marca la canción en reproducción en las filas visibles
on('state', () => {
  const id = current()?.id;
  document.querySelectorAll('[data-id]').forEach(r => r.classList.toggle('on', r.dataset.id == id));
});

// Botón atrás: cierra capas; si no hay ninguna, minimiza (la música sigue)
try { App.addListener('backButton', () => { if (!popBack()) App.minimizeApp(); }); } catch {}

(async () => {
  await loadLibrary();
  restore(lib.byId);
  if (!localStorage.getItem('scanned')) {
    try { await refreshLibrary(); localStorage.setItem('scanned', '1'); } catch {}
  }
})();
