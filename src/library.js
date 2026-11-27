import { db } from './db.js';
import { scanDevice } from './native.js';
import { norm } from './util.js';

const UA = 'Artista desconocido', UAL = 'Álbum desconocido';
const col = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true }).compare;
const subs = new Set();

export const lib = {
  all: [], songs: [], artists: [], albums: [], byId: new Map(),
  excluded: new Set(JSON.parse(localStorage.getItem('excl') || '[]'))
};
export const onLibrary = f => subs.add(f);
export const folderOf = p => p.slice(0, p.lastIndexOf('/'));

const clean = s => ({
  id: s.id,
  title: s.title || s.path.split('/').pop().replace(/\.[^.]+$/, ''),
  artist: !s.artist || s.artist === '<unknown>' ? UA : s.artist,
  album: !s.album || s.album === '<unknown>' ? UAL : s.album,
  albumId: s.albumId || 0,
  duration: s.duration || 0,
  path: s.path,
  track: (s.track || 0) % 1000
});

function index(all) {
  lib.all = all;
  const songs = all.filter(s => !lib.excluded.has(folderOf(s.path)));
  const artists = new Map(), albums = new Map();
  for (const s of songs) {
    s.q = norm(`${s.title} ${s.artist} ${s.album}`);
    let a = artists.get(s.artist);
    if (!a) { a = { name: s.artist, q: norm(s.artist), songs: [], albums: [] }; artists.set(s.artist, a); }
    a.songs.push(s);
    const k = s.artist + '\u0000' + s.album;
    let b = albums.get(k);
    if (!b) { b = { key: k, name: s.album, artist: s.artist, q: norm(s.album + ' ' + s.artist), songs: [] }; albums.set(k, b); a.albums.push(b); }
    b.songs.push(s);
  }
  songs.sort((x, y) => col(x.title, y.title));
  for (const b of albums.values()) b.songs.sort((x, y) => (x.track - y.track) || col(x.title, y.title));
  lib.songs = songs;
  lib.artists = [...artists.values()].sort((x, y) => col(x.name, y.name));
  lib.artists.forEach(a => a.albums.sort((x, y) => col(x.name, y.name)));
  lib.albums = [...albums.values()].sort((x, y) => col(x.name, y.name));
  lib.byId = new Map(songs.map(s => [s.id, s]));
  subs.forEach(f => f());
}

// Arranque instantáneo: lee la caché de IndexedDB, sin tocar los MP3.
export async function loadLibrary() { index(await db.all('songs')); return lib.songs.length; }

// Botón "Actualizar biblioteca": reescanea MediaStore y reemplaza la caché.
export async function refreshLibrary() {
  const songs = (await scanDevice()).map(clean).filter(s => s.path);
  await db.replaceAll('songs', songs);
  index(songs);
  return songs.length;
}

export function folders() {
  const m = new Map();
  for (const s of lib.all) { const f = folderOf(s.path); m.set(f, (m.get(f) || 0) + 1); }
  return [...m].sort((a, b) => a[0].localeCompare(b[0]));
}
export function setExcluded(set) {
  lib.excluded = set;
  localStorage.setItem('excl', JSON.stringify([...set]));
  index(lib.all);
}
