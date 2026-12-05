// Squared paper on the question screen (B12, 2026-12-05).
//
// Some questions are meant to be done on paper — a column sum, long
// multiplication, a bus-stop division — and on the iPad Severin had nothing to
// write on. This is a sheet of maths squares he writes on with a finger or a
// pencil. He sets the calculation out himself, as in his exercise book: the
// app does not line the numbers up for him, because lining them up is part of
// the method the class is tested on.
//
// The squares are the CSS background, so the rubber only ever takes ink off.
// Strokes are kept as point lists: Undo and a rotation simply redraw them.
// Nothing is stored — the working belongs to the question and goes with it.
// Which questions open it by themselves is decided in maths/written.js.

import { h } from '../shell/core.js';

// px — about 8 mm on an iPad, room for a finger-written digit. The sheet's
// height is CSS (.scratch-paper): it takes what the screen has left, so it
// follows the iPad when it turns.
export const SQUARE = 36;

const INK = '#1e293b';
const PEN_WIDTH = 2.5; // a pencil writes finer than a finger
const FINGER_WIDTH = 3.5;
const RUBBER_WIDTH = 26;

export function scratchpad({ onHide = null } = {}) {
  // The drawing as a log: { kind: 'ink' | 'rubber', width, pts: [[x, y], …] }
  // or { kind: 'clear' }. Clearing is logged rather than done, so Undo brings
  // the working back after a mistaken tap on Clear.
  const log = [];
  let tool = 'ink';
  let active = null; // the stroke in progress: { id, entry }
  let penSeen = false; // after a pencil has written, fingers and palms are ignored

  const canvas = h('canvas', { class: 'scratch-canvas', 'aria-label': 'Scratchpad — write your working here' });
  const ctx = canvas.getContext('2d');
  const paper = h('div', { class: 'scratch-paper' }, canvas);
  paper.style.backgroundSize = `${SQUARE}px ${SQUARE}px`;

  let w = 0, ht = 0, dpr = 1;
  function fit() {
    const r = paper.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = window.devicePixelRatio || 1;
    w = r.width; ht = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(ht * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = ht + 'px';
    redraw();
  }

  function style(entry) {
    ctx.globalCompositeOperation = entry.kind === 'rubber' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = entry.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function dot(entry, [x, y]) {
    style(entry);
    ctx.beginPath();
    ctx.arc(x, y, entry.width / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function segment(entry, [x0, y0], [x1, y1]) {
    style(entry);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function redraw() {
    if (!w) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, ht);
    for (const entry of log) {
      if (entry.kind === 'clear') { ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, ht); continue; }
      dot(entry, entry.pts[0]);
      for (let i = 1; i < entry.pts.length; i++) segment(entry, entry.pts[i - 1], entry.pts[i]);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen') penSeen = true;
    else if (penSeen && e.pointerType === 'touch') return; // the hand resting on the glass
    if (active) return; // one stroke at a time
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic events in the tests */ }
    if (!w) fit();
    const width = tool === 'rubber' ? RUBBER_WIDTH : e.pointerType === 'pen' ? PEN_WIDTH : FINGER_WIDTH;
    const entry = { kind: tool, width, pts: [at(e)] };
    log.push(entry);
    active = { id: e.pointerId, entry };
    dot(entry, entry.pts[0]);
    sync();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.id) return;
    e.preventDefault();
    // Coalesced events carry the points between two frames: without them a
    // quick "7" comes out as a few straight lines.
    const events = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e];
    const pts = active.entry.pts;
    for (const ev of events) {
      const p = at(ev);
      const last = pts[pts.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 0.8) continue;
      pts.push(p);
      segment(active.entry, last, p);
    }
  });

  const end = (e) => {
    if (active && e.pointerId === active.id) active = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  // ---- toolbar. On a phone the words drop out and the icons stay (CSS).
  const face = (icon, word) => [h('span', { 'aria-hidden': 'true' }, icon), h('span', { class: 'scratch-word' }, ' ' + word)];
  const toolBtn = (name, icon, word) => h('button', {
    class: 'scratch-btn' + (tool === name ? ' on' : ''),
    'aria-label': word,
    'aria-pressed': String(tool === name),
    onclick: () => { tool = name; sync(); },
  }, face(icon, word));
  const pencilBtn = toolBtn('ink', '✏️', 'Pencil');
  const rubberBtn = toolBtn('rubber', '🧽', 'Rubber');
  const undoBtn = h('button', {
    class: 'scratch-btn', 'aria-label': 'Undo', onclick: () => { log.pop(); redraw(); sync(); },
  }, face('↶', 'Undo'));
  const clearBtn = h('button', {
    class: 'scratch-btn', 'aria-label': 'Clear',
    onclick: () => { if (!blank()) { log.push({ kind: 'clear' }); redraw(); sync(); } },
  }, face('🗑️', 'Clear'));
  const hideBtn = onHide
    ? h('button', { class: 'scratch-btn hide', 'aria-label': 'Hide the scratchpad', title: 'Hide', onclick: onHide }, '✕')
    : null;

  function blank() {
    // Any ink since the last Clear. Rubber strokes are not writing; ink that was
    // rubbed out again still counts, which only leaves Clear enabled.
    for (let i = log.length - 1; i >= 0; i--) {
      if (log[i].kind === 'clear') return true;
      if (log[i].kind === 'ink') return false;
    }
    return true;
  }

  function sync() {
    for (const [btn, name] of [[pencilBtn, 'ink'], [rubberBtn, 'rubber']]) {
      btn.classList.toggle('on', tool === name);
      btn.setAttribute('aria-pressed', String(tool === name));
    }
    undoBtn.disabled = log.length === 0;
    clearBtn.disabled = blank();
  }

  const el = h('div', { class: 'scratch' },
    h('div', { class: 'scratch-bar' }, pencilBtn, rubberBtn, undoBtn, clearBtn, hideBtn),
    paper);

  // The sheet has no size until it is on screen, and changes size when the
  // iPad turns: refit (and redraw the log) whenever its box changes.
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(paper);
  else window.addEventListener('resize', fit);
  sync();

  // For the test page: the log and the controls, no DOM digging needed.
  el.scratch = {
    canvas,
    log,
    undo: () => undoBtn.click(),
    clear: () => clearBtn.click(),
    setTool: (name) => { tool = name; sync(); },
    blank,
    fit,
  };
  return el;
}
