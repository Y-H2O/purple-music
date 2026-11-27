import { el, icon, sheet, dialog, toast } from './util.js';
import { getArt } from './art.js';
import { current, addNext, addEnd } from './player.js';
import { listPlaylists, createPlaylist, savePlaylist } from './playlists.js';

// Miniatura con carga diferida; si la fila se recicla antes de tocar el disco, se cancela.
export function thumb(song, cls = 'art') {
  const d = el('div', { class: cls }, '♪');
  getArt(song, () => !d.isConnected).then(a => {
    if (a && d.isConnected) { d.textContent = ''; d.append(el('img', { src: a, alt: '' })); }
  });
  return d;
}

export function bindSong(n, song, onPlay, extra = []) {
  n.dataset.id = song.id;
  n.classList.toggle('on', current()?.id === song.id);
  n.append(
    thumb(song),
    el('div', { class: 't' }, el('b', {}, song.title), el('span', {}, `${song.artist} · ${song.album}`)),
    el('button', { class: 'ic', onclick: e => { e.stopPropagation(); songMenu(song, extra); } }, icon('more'))
  );
  n.onclick = onPlay;
}

export function songMenu(song, extra = []) {
  sheet(song.title, [
    { label: 'Reproducir a continuación', onClick: () => { addNext(song); toast('Se reproducirá a continuación'); } },
    { label: 'Añadir a la cola', onClick: () => { addEnd(song); toast('Añadida a la cola'); } },
    { label: 'Añadir a playlist…', onClick: () => pickPlaylist([song.id]) },
    ...extra
  ]);
}

export async function pickPlaylist(ids) {
  const pls = await listPlaylists();
  sheet('Añadir a playlist', [
    { label: '＋ Nueva playlist', onClick: async () => {
      const n = await dialog({ title: 'Nueva playlist', input: '', ok: 'Crear' });
      if (n) { await createPlaylist(n, ids); toast('Playlist creada'); }
    } },
    ...pls.map(p => ({ label: p.name, onClick: async () => {
      p.songIds = [...new Set([...p.songIds, ...ids])];
      await savePlaylist(p);
      toast('Añadida a «' + p.name + '»');
    } }))
  ]);
}
