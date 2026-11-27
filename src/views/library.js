import { el, icon, norm, vlist, modal, toast, onBack } from '../util.js';
import { lib, refreshLibrary, setExcluded, folders, onLibrary } from '../library.js';
import { play, playShuffled } from '../player.js';
import { bindSong, thumb } from '../components.js';

const LABELS = { songs: 'Canciones', artists: 'Artistas', albums: 'Álbumes' };

export default {
  id: 'library', label: 'Biblioteca', icon: 'music',
  mount(host) {
    let mode = 'songs', q = '', detail = null, vl = null, rmBack = null;

    const head = el('div', { class: 'head' });
    const search = el('input', { class: 'search', type: 'search', placeholder: 'Buscar…',
      oninput: e => { q = norm(e.target.value.trim()); render(); } });
    const segs = el('div', { class: 'segs' }, ...Object.entries(LABELS).map(([m, l]) =>
      el('button', { class: 'seg', 'data-m': m, onclick: () => { mode = m; render(); } }, l)));
    const body = el('div', { class: 'body' });
    host.append(head, search, segs, body);

    const rescan = async () => {
      toast('Escaneando biblioteca…');
      try { toast((await refreshLibrary()) + ' canciones indexadas'); }
      catch (e) { toast('Error: ' + e.message); }
    };
    const closeDetail = () => { detail = null; rmBack?.(); rmBack = null; render(); };
    const open = d => { detail = d; rmBack = onBack(closeDetail); render(); };

    function foldersModal() {
      const list = folders();
      if (!list.length) return toast('Primero escanea la biblioteca');
      modal('Carpetas incluidas', el('div', {}, ...list.map(([f, n]) => {
        const cb = el('input', { type: 'checkbox' });
        cb.checked = !lib.excluded.has(f);
        cb.onchange = () => { cb.checked ? lib.excluded.delete(f) : lib.excluded.add(f); setExcluded(lib.excluded); };
        return el('label', { class: 'chk' }, cb, el('span', {}, f.replace('/storage/emulated/0/', '') + ' (' + n + ')'));
      })));
    }

    function render() {
      vl?.destroy(); vl = null;
      body.replaceChildren(); head.replaceChildren();
      search.hidden = segs.hidden = !!detail;
      segs.querySelectorAll('.seg').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
      if (detail) return renderDetail();

      head.append(el('h1', {}, 'Biblioteca'),
        el('button', { class: 'ic', 'aria-label': 'Actualizar biblioteca', onclick: rescan }, icon('refresh')),
        el('button', { class: 'ic', 'aria-label': 'Carpetas', onclick: foldersModal }, icon('folder')));

      if (!lib.all.length) {
        body.append(el('div', { class: 'empty' }, el('p', {}, 'Aún no hay música indexada.'),
          el('button', { class: 'btn', onclick: rescan }, 'Escanear música')));
        return;
      }
      if (mode === 'songs') {
        const it = q ? lib.songs.filter(s => s.q.includes(q)) : lib.songs;
        vl = vlist(body, 56, it.length, (i, n) => bindSong(n, it[i], () => play(it, i)));
      } else if (mode === 'artists') {
        const it = q ? lib.artists.filter(a => a.q.includes(q)) : lib.artists;
        vl = vlist(body, 56, it.length, (i, n) => {
          const a = it[i];
          n.append(thumb(a.songs[0]), el('div', { class: 't' }, el('b', {}, a.name),
            el('span', {}, `${a.albums.length} álbumes · ${a.songs.length} canciones`)));
          n.onclick = () => open({ type: 'artist', ref: a });
        });
      } else {
        const it = q ? lib.albums.filter(a => a.q.includes(q)) : lib.albums;
        vl = vlist(body, 56, it.length, (i, n) => {
          const a = it[i];
          n.append(thumb(a.songs[0]), el('div', { class: 't' }, el('b', {}, a.name),
            el('span', {}, `${a.artist} · ${a.songs.length} canciones`)));
          n.onclick = () => open({ type: 'album', ref: a });
        });
      }
    }

    function renderDetail() {
      const { type, ref } = detail;
      const entries = []; let flat = [];
      if (type === 'artist') {
        for (const al of ref.albums) {
          entries.push({ h: al.name });
          for (const s of al.songs) { entries.push({ s, i: flat.length }); flat.push(s); }
        }
      } else { flat = ref.songs; flat.forEach((s, i) => entries.push({ s, i })); }

      head.append(el('button', { class: 'ic', onclick: closeDetail }, icon('back')), el('h1', {}, ref.name));
      body.append(el('div', { class: 'bar' },
        el('button', { class: 'btn', onclick: () => play(flat, 0) }, 'Reproducir'),
        el('button', { class: 'btn ghost', onclick: () => playShuffled(flat) }, 'Aleatorio')));
      const lh = el('div');
      body.append(lh);
      vl = vlist(lh, 56, entries.length, (i, n) => {
        const e = entries[i];
        if (e.h) { n.classList.add('h'); n.textContent = e.h; }
        else bindSong(n, e.s, () => play(flat, e.i));
      });
    }

    onLibrary(() => { detail = null; rmBack?.(); rmBack = null; render(); });
    render();
  }
};
