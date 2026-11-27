import { el, icon, fmt, onBack } from './util.js';
import { state as S, current, on, toggle, next, prev, seek, toggleShuffle, cycleRepeat, audioEl as A } from './player.js';
import { thumb } from './components.js';

export function mountPlayerUI(root) {
  let lastId = null, dragging = false, rm = null;

  // Mini reproductor
  const mArt = el('div', { class: 'mart' }), mT = el('b'), mA = el('span');
  const mBtn = el('button', { class: 'ic', onclick: e => { e.stopPropagation(); toggle(); } });
  const mBar = el('i');
  const mini = el('div', { class: 'mini', hidden: true, onclick: open },
    mArt, el('div', { class: 't' }, mT, mA), mBtn, el('div', { class: 'mbar' }, mBar));

  // Reproductor completo
  const fArt = el('div', { class: 'fart' }), fT = el('h2'), fA = el('p'), tc = el('span', {}, '0:00'), td = el('span', {}, '0:00');
  const range = el('input', { type: 'range', min: 0, max: 1000, value: 0,
    oninput: () => { dragging = true; tc.textContent = fmt(range.value / 1000 * (A.duration || 0)); },
    onchange: () => { seek(range.value / 1000 * (A.duration || 0)); dragging = false; } });
  const bShuf = el('button', { class: 'ic', onclick: () => toggleShuffle() }, icon('shuffle', 26));
  const bPrev = el('button', { class: 'ic', onclick: () => prev() }, icon('prev', 32));
  const bPlay = el('button', { class: 'play', onclick: () => toggle() });
  const bNext = el('button', { class: 'ic', onclick: () => next() }, icon('next', 32));
  const bRep = el('button', { class: 'ic', onclick: () => cycleRepeat() });
  const full = el('div', { class: 'full' },
    el('button', { class: 'ic close', onclick: close }, icon('down', 30)),
    fArt, fT, fA, range, el('div', { class: 'times' }, tc, td),
    el('div', { class: 'ctrl' }, bShuf, bPrev, bPlay, bNext, bRep));
  root.append(mini, full);

  function open() { full.classList.add('open'); rm = onBack(close); }
  function close() { full.classList.remove('open'); rm?.(); rm = null; }

  function ui() {
    const s = current();
    mini.hidden = !s;
    if (!s) return;
    if (s.id !== lastId) {
      lastId = s.id;
      mT.textContent = fT.textContent = s.title;
      mA.textContent = fA.textContent = s.artist;
      mArt.replaceChildren(thumb(s, 'art'));
      fArt.replaceChildren(thumb(s, 'bigart'));
      td.textContent = fmt(s.duration);
    }
    mBtn.replaceChildren(icon(S.playing ? 'pause' : 'play', 28));
    bPlay.replaceChildren(icon(S.playing ? 'pause' : 'play', 36));
    bShuf.classList.toggle('act', S.shuffle);
    bRep.classList.toggle('act', S.repeat !== 'off');
    bRep.replaceChildren(icon(S.repeat === 'one' ? 'repeat1' : 'repeat', 26));
    tick();
  }
  function tick() {
    const d = A.duration || 0, t = A.currentTime || 0;
    mBar.style.width = d ? (t / d * 100) + '%' : '0';
    if (full.classList.contains('open') && !dragging) {
      range.value = d ? t / d * 1000 : 0;
      tc.textContent = fmt(t);
      if (d) td.textContent = fmt(d);
    }
  }
  on('state', ui);
  on('time', tick);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ui(); });
  ui();
}
