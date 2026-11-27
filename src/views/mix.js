import { el, icon, norm, vlist, dialog, toast } from '../util.js';
import { lib, onLibrary } from '../library.js';
import { playShuffled } from '../player.js';
import { thumb } from '../components.js';
import { createPlaylist } from '../playlists.js';

export default {
  id: 'mix', label: 'Combinar', icon: 'group',
  mount(host) {
    const sel = new Set();
    let q = '', vl = null;

    const search = el('input', { class: 'search', type: 'search', placeholder: 'Buscar artistas…',
      oninput: e => { q = norm(e.target.value.trim()); draw(); } });
    const lh = el('div');
    const info = el('span');
    const bMix = el('button', { class: 'btn', onclick: () => {
      const s = songs(); if (s.length) { playShuffled(s); toast('Mix: ' + s.length + ' canciones'); }
    } }, 'Mezclar');
    const bSave = el('button', { class: 'btn ghost', onclick: async () => {
      const names = [...sel];
      const n = await dialog({ title: 'Guardar mix como playlist', input: 'Mix: ' + names.slice(0, 3).join(' + '), ok: 'Guardar' });
      if (n) { await createPlaylist(n, songs().map(s => s.id)); toast('Playlist guardada'); }
    } }, 'Guardar');
    const bClear = el('button', { class: 'ic', 'aria-label': 'Limpiar', onclick: () => { sel.clear(); draw(); } }, '✕');

    host.append(
      el('div', { class: 'head' }, el('h1', {}, 'Combinar artistas')),
      el('p', { class: 'hint' }, 'Marca 2 o más artistas y genera al instante una cola mezclada.'),
      search, lh, el('div', { class: 'mixbar' }, info, bClear, bSave, bMix));

    const songs = () => lib.artists.filter(a => sel.has(a.name)).flatMap(a => a.songs);
    function stats() {
      info.textContent = `${sel.size} artistas · ${songs().length} canciones`;
      bMix.disabled = bSave.disabled = sel.size < 2;
    }
    function draw() {
      vl?.destroy(); lh.replaceChildren();
      const it = q ? lib.artists.filter(a => a.q.includes(q)) : lib.artists;
      vl = vlist(lh, 56, it.length, (i, n) => {
        const a = it[i], cb = el('input', { type: 'checkbox' });
        cb.checked = sel.has(a.name);
        n.append(thumb(a.songs[0]), el('div', { class: 't' }, el('b', {}, a.name), el('span', {}, a.songs.length + ' canciones')), cb);
        n.onclick = e => {
          if (e.target !== cb) cb.checked = !cb.checked;
          cb.checked ? sel.add(a.name) : sel.delete(a.name);
          stats();
        };
      });
      stats();
    }
    onLibrary(() => { for (const n of [...sel]) if (!lib.artists.some(a => a.name === n)) sel.delete(n); draw(); });
    draw();
  }
};
