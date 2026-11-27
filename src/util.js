export const el = (tag, props, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(k));
  return n;
};

const P = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeat1: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zM13 15V9h-1l-2 1v1h1.5v4H13z',
  back: 'M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z',
  down: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
  more: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  refresh: 'M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  folder: 'M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  music: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
  list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
  group: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 000-1.41l-2.34-2.34a.996.996 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z'
};
export const icon = (n, s = 24) =>
  el('span', { class: 'i', html: `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="${P[n]}"/></svg>` });

export const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const fmt = s => { s = Math.max(0, s | 0); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };

// ---- Botón "atrás" de Android: pila de cierres ----
const stack = [];
export const onBack = fn => { stack.push(fn); return () => { const i = stack.indexOf(fn); if (i >= 0) stack.splice(i, 1); }; };
export const popBack = () => { const f = stack.pop(); if (!f) return false; f(); return true; };

// ---- Toast ----
let tt;
export function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = el('div', { class: 'toast' }, msg);
  document.body.append(t);
  clearTimeout(tt);
  tt = setTimeout(() => t.remove(), 2200);
}

// ---- Modal / hoja inferior / diálogo ----
export function modal(title, content) {
  let rm;
  const close = () => { rm(); bg.remove(); };
  const bg = el('div', { class: 'bg', onclick: e => { if (e.target === bg) close(); } },
    el('div', { class: 'sheet' }, title && el('h3', {}, title), content));
  rm = onBack(close);
  document.body.append(bg);
  return close;
}

export function sheet(title, items) {
  const close = modal(title, el('div', {}, ...items.map(it =>
    el('button', { class: 'it' + (it.danger ? ' danger' : ''), onclick: () => { close(); it.onClick?.(); } }, it.label))));
}

export function dialog({ title, message, input, ok = 'Aceptar' }) {
  return new Promise(res => {
    const inp = input != null ? el('input', { type: 'text', value: input }) : null;
    let rm;
    const done = v => { rm(); bg.remove(); res(v); };
    const bg = el('div', { class: 'bg center' }, el('div', { class: 'dlg' },
      el('h3', {}, title), message && el('p', {}, message), inp,
      el('div', { class: 'bar r' },
        el('button', { class: 'btn ghost', onclick: () => done(null) }, 'Cancelar'),
        el('button', { class: 'btn', onclick: () => done(inp ? (inp.value.trim() || null) : true) }, ok))));
    rm = onBack(() => done(null));
    document.body.append(bg);
    if (inp) { inp.focus(); inp.select(); }
  });
}

// ---- Lista virtual: solo existen en el DOM las filas visibles (ahorra RAM y CPU) ----
export function vlist(host, rowH, count, bind) {
  host.classList.add('vlist');
  const spacer = el('div', { class: 'spacer', style: `height:${count * rowH}px` });
  host.append(spacer);
  let rows = [];
  const draw = () => {
    const first = Math.max(0, Math.floor(host.scrollTop / rowH) - 4);
    const last = Math.min(count, Math.ceil((host.scrollTop + host.clientHeight) / rowH) + 4);
    rows = rows.filter(r => (r.i < first || r.i >= last) ? (r.n.remove(), false) : true);
    const have = new Set(rows.map(r => r.i));
    for (let i = first; i < last; i++) if (!have.has(i)) {
      const n = el('div', { class: 'row', style: `top:${i * rowH}px;height:${rowH}px` });
      bind(i, n);
      spacer.append(n);
      rows.push({ i, n });
    }
  };
  host.addEventListener('scroll', draw, { passive: true });
  window.addEventListener('resize', draw);
  requestAnimationFrame(draw);
  return { destroy() { host.removeEventListener('scroll', draw); window.removeEventListener('resize', draw); } };
}
