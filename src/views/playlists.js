import { el, icon, vlist, dialog, onBack } from '../util.js';
import { db } from '../db.js';
import { lib, onLibrary } from '../library.js';
import { play, playShuffled } from '../player.js';
import { bindSong } from '../components.js';
import { listPlaylists, createPlaylist, savePlaylist, deletePlaylist } from '../playlists.js';

export default {
  id: 'playlists', label: 'Playlists', icon: 'list',
  mount(host) {
    let cur = null, vl = null, rm = null, tk = 0;
    const head = el('div', { class: 'head' }), body = el('div', { class: 'body' });
    host.append(head, body);

    const close = () => { cur = null; rm?.(); rm = null; render(); };

    async function render() {
      const my = ++tk;
      if (cur) cur = await db.get('playlists', cur.id) || null;
      const pls = cur ? null : await listPlaylists();
      if (my !== tk) return;
      vl?.destroy(); vl = null; head.replaceChildren(); body.replaceChildren();
      if (!cur) { rm?.(); rm = null; return overview(pls); }
      detail();
    }

    function overview(pls) {
      head.append(el('h1', {}, 'Playlists'), el('button', { class: 'ic', 'aria-label': 'Nueva playlist', onclick: async () => {
        const n = await dialog({ title: 'Nueva playlist', input: '', ok: 'Crear' });
        if (n) createPlaylist(n);
      } }, icon('plus')));
      const sc = el('div', { class: 'scroll' });
      if (!pls.length) sc.append(el('div', { class: 'empty' }, el('p', {}, 'Crea tu primera playlist con +, o desde el menú ⋮ de cualquier canción.')));
      pls.forEach(p => sc.append(el('div', { class: 'item', onclick: () => { cur = p; rm = onBack(close); render(); } },
        el('div', { class: 'art' }, icon('list')),
        el('div', { class: 't' }, el('b', {}, p.name), el('span', {}, p.songIds.length + ' canciones')))));
      body.append(sc);
    }

    function detail() {
      const p = cur, songs = p.songIds.map(id => lib.byId.get(id)).filter(Boolean);
      head.append(
        el('button', { class: 'ic', onclick: close }, icon('back')), el('h1', {}, p.name),
        el('button', { class: 'ic', 'aria-label': 'Renombrar', onclick: async () => {
          const n = await dialog({ title: 'Renombrar playlist', input: p.name, ok: 'Guardar' });
          if (n) { p.name = n; savePlaylist(p); }
        } }, icon('edit')),
        el('button', { class: 'ic', 'aria-label': 'Eliminar', onclick: async () => {
          if (await dialog({ title: '¿Eliminar «' + p.name + '»?', message: 'Las canciones no se borran del teléfono.', ok: 'Eliminar' })) {
            await deletePlaylist(p.id); close();
          }
        } }, icon('trash')));
      body.append(el('div', { class: 'bar' },
        el('button', { class: 'btn', onclick: () => play(songs, 0) }, 'Reproducir'),
        el('button', { class: 'btn ghost', onclick: () => songs.length && playShuffled(songs) }, 'Aleatorio')));
      const lh = el('div');
      body.append(lh);

      const move = (id, d) => {
        const a = p.songIds, i = a.indexOf(id), j = i + d;
        if (j < 0 || j >= a.length) return;
        [a[i], a[j]] = [a[j], a[i]];
        savePlaylist(p);
      };
      const remove = id => { p.songIds = p.songIds.filter(x => x !== id); savePlaylist(p); };
      vl = vlist(lh, 56, songs.length, (i, n) => {
        const s = songs[i];
        bindSong(n, s, () => play(songs, i), [
          { label: 'Subir en la lista', onClick: () => move(s.id, -1) },
          { label: 'Bajar en la lista', onClick: () => move(s.id, 1) },
          { label: 'Quitar de la playlist', danger: true, onClick: () => remove(s.id) }
        ]);
      });
    }

    window.addEventListener('playlists', render);
    onLibrary(render);
    render();
  }
};
