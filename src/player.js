import '@jofr/capacitor-media-session'; // polyfill de navigator.mediaSession + servicio en primer plano (Android)
import { fileUrl } from './native.js';
import { getArt } from './art.js';

const audio = new Audio();
audio.preload = 'auto';
const ms = navigator.mediaSession;

const S = {
  queue: [], order: [], pos: -1, playing: false,
  shuffle: localStorage.getItem('shuffle') === '1',
  repeat: localStorage.getItem('repeat') || 'off' // off | all | one
};
const subs = { state: new Set(), time: new Set() };
const emit = k => subs[k].forEach(f => f(S));
export const on = (k, f) => { subs[k].add(f); return () => subs[k].delete(f); };
export const state = S, audioEl = audio;
export const current = () => S.queue[S.order[S.pos]] || null;
let errs = 0;

function buildOrder(start) {
  const n = S.queue.length, idx = [...Array(n).keys()];
  if (S.shuffle) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const k = idx.indexOf(start); [idx[0], idx[k]] = [idx[k], idx[0]];
    S.order = idx; S.pos = 0;
  } else { S.order = idx; S.pos = start; }
}

function load(autoplay) {
  const s = current();
  if (!s) return;
  audio.src = fileUrl(s);
  if (autoplay) audio.play().catch(() => {});
  meta(s);
  persist();
  emit('state');
}

export function play(songs, start = 0) {
  if (!songs.length) return;
  S.queue = songs.slice();
  buildOrder(Math.min(start, songs.length - 1));
  errs = 0;
  load(true);
}
export function playShuffled(songs) {
  S.shuffle = true; localStorage.setItem('shuffle', '1');
  play(songs, Math.floor(Math.random() * songs.length));
}

export function next(auto = false) {
  if (!S.queue.length) return;
  if (auto && S.repeat === 'one') { audio.currentTime = 0; audio.play(); return; }
  if (S.pos + 1 < S.order.length) S.pos++;
  else if (S.repeat === 'all' || !auto) S.pos = 0;
  else { audio.pause(); S.pos = 0; load(false); return; } // fin de la cola
  load(true);
}
export function prev() {
  if (!S.queue.length) return;
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  S.pos = S.pos > 0 ? S.pos - 1 : (S.repeat === 'all' ? S.order.length - 1 : 0);
  load(true);
}
export const toggle = () => { if (current()) (audio.paused ? audio.play() : audio.pause()); };
export const seek = t => { audio.currentTime = Math.max(0, t); posState(); };

export function toggleShuffle() {
  const cur = S.order[S.pos];
  S.shuffle = !S.shuffle;
  localStorage.setItem('shuffle', S.shuffle ? '1' : '0');
  if (S.queue.length) {
    if (S.shuffle) buildOrder(cur);
    else { S.order = [...S.queue.keys()]; S.pos = cur; }
    persist();
  }
  emit('state');
}
export function cycleRepeat() {
  S.repeat = { off: 'all', all: 'one', one: 'off' }[S.repeat];
  localStorage.setItem('repeat', S.repeat);
  emit('state');
}
export function addNext(song) {
  if (!S.queue.length) return play([song]);
  S.queue.push(song); S.order.splice(S.pos + 1, 0, S.queue.length - 1); persist();
}
export function addEnd(song) {
  if (!S.queue.length) return play([song]);
  S.queue.push(song); S.order.push(S.queue.length - 1); persist();
}

// ---- Media Session (notificación y pantalla de bloqueo) ----
async function meta(s) {
  if (!ms) return;
  ms.metadata = new MediaMetadata({ title: s.title, artist: s.artist, album: s.album });
  const a = await getArt(s);
  if (a && current()?.id === s.id)
    ms.metadata = new MediaMetadata({ title: s.title, artist: s.artist, album: s.album, artwork: [{ src: a, sizes: '256x256', type: 'image/jpeg' }] });
}
function posState() {
  try { if (ms && isFinite(audio.duration)) ms.setPositionState({ duration: audio.duration, playbackRate: 1, position: audio.currentTime }); } catch {}
}
function setPlaying(v) {
  S.playing = v;
  if (ms) ms.playbackState = v ? 'playing' : 'paused';
  posState();
  emit('state');
}
const act = (a, f) => { try { ms?.setActionHandler(a, f); } catch {} };
act('play', () => audio.play());
act('pause', () => audio.pause());
act('previoustrack', prev);
act('nexttrack', () => next());
act('seekto', e => seek(e.seekTime));
act('seekbackward', () => seek(audio.currentTime - 10));
act('seekforward', () => seek(audio.currentTime + 10));

audio.addEventListener('play', () => setPlaying(true));
audio.addEventListener('pause', () => setPlaying(false));
audio.addEventListener('ended', () => next(true));
audio.addEventListener('playing', () => { errs = 0; });
audio.addEventListener('loadedmetadata', posState);
audio.addEventListener('seeked', posState);
audio.addEventListener('timeupdate', () => { if (!document.hidden) emit('time'); }); // sin pintar con pantalla apagada
audio.addEventListener('error', () => { if (S.queue.length > 1 && ++errs < S.queue.length) setTimeout(() => next(false), 250); });

// ---- Persistencia de la cola (se restaura en pausa al abrir la app) ----
function persist() {
  try { localStorage.setItem('queue', JSON.stringify({ ids: S.queue.map(s => s.id), order: S.order, pos: S.pos })); } catch {}
}
export function restore(byId) {
  try {
    const q = JSON.parse(localStorage.getItem('queue') || 'null');
    if (!q) return;
    const songs = q.ids.map(i => byId.get(i));
    if (songs.some(s => !s)) return;
    S.queue = songs; S.order = q.order; S.pos = q.pos;
    const s = current();
    if (!s) return;
    audio.src = fileUrl(s);
    meta(s);
    emit('state');
  } catch {}
}
