
import { drawDieFace } from './dieface.js';

export const CW = 1024;
export const CH = 1434;

const SERIF = '"EB Garamond", Georgia, serif';
const CINZEL = '"Cinzel", Georgia, serif';
const DECO = '"Cinzel Decorative", "Cinzel", Georgia, serif';
const RED = '#851b1b';
const MUTED = 'rgba(80, 55, 25, 0.88)';
const RULE = 'rgba(130, 95, 55, 0.45)';

const PAD_OUT = 64;
const PAD_GUT = 96;
const W_IN = CW - PAD_OUT - PAD_GUT;
const Y0 = 142;
const Y1 = CH - 142;
const BODY = 41;
const LH = 61;
const BASE = 0.74;

const roman = n => { let s = ''; for (const [v, r] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v } return s };
const folioLabel = p => p < 2 ? roman(p + 1) : String(p + 1);

let S = { ink: '#1d120a', cover: '#63131c', accent: '#d4af37' };
let _m = null;
const M = () => _m || (_m = document.createElement('canvas').getContext('2d'));
const atom = (h, draw, o = {}) => ({ h, draw, gap: 0, before: 0, keepNext: false, ...o });

function tokenize(ctx, text, size) {
  const out = [];
  for (const w of String(text ?? '').split(/\s+/)) {
    if (!w) continue;
    const m = w.match(/^(.*?)\[#(\d+)\](.*)$/);
    if (m) {
      const red = Math.max(2, +m[2]) * size * 0.5, head = m[1], tail = m[3];
      const hw = head ? ctx.measureText(head).width : 0, tw = tail ? ctx.measureText(tail).width : 0;
      out.push({ red, head, tail, hw, tw, w: hw + red + tw });
    } else out.push({ t: w, w: ctx.measureText(w).width });
  }
  return out;
}

function wrap(ctx, text, size, widths) {
  const toks = tokenize(ctx, text, size), sp = ctx.measureText(' ').width;
  const lines = []; let cur = [], curW = 0, li = 0;
  const W = () => typeof widths === 'function' ? widths(li) : widths;
  for (const t of toks) {
    if (!cur.length) { cur = [t]; curW = t.w }
    else if (curW + sp + t.w <= W()) { cur.push(t); curW += sp + t.w }
    else { lines.push({ toks: cur, w: curW }); li++; cur = [t]; curW = t.w }
  }
  if (cur.length) lines.push({ toks: cur, w: curW });
  return lines;
}

function drawLine(ctx, line, x, y, width, o = {}) {
  const size = o.size || BODY, sp = ctx.measureText(' ').width, n = line.toks.length;
  let gap = sp, px = x;
  if (o.align === 'center') px = x + (width - line.w) / 2;
  else if (o.justify && n > 1) {
    const g = (width - (line.w - sp * (n - 1))) / (n - 1);
    if (g >= sp * 0.7 && g < sp * 2.6) gap = g;
  }
  ctx.textAlign = 'left';
  for (const t of line.toks) {
    if (t.red != null) {
      if (t.head) { ctx.fillText(t.head, px, y); px += t.hw }
      ctx.fillRect(px, y - size * 0.7, t.red, size * 0.78); px += t.red;
      if (t.tail) { ctx.fillText(t.tail, px, y); px += t.tw }
    } else { ctx.fillText(t.t, px, y); px += t.w }
    px += gap;
  }
}

function fitFont(ctx, text, maxW, mk, size) {
  let s = size;
  for (; s > 14; s -= 2) { ctx.font = mk(s); if (ctx.measureText(text).width <= maxW) break }
  ctx.font = mk(s);
  return s;
}

function lines(text, o) {
  const m = M(); m.font = o.font;
  const inset = o.inset || 0, st = S;
  const L = wrap(m, text, o.size, W_IN - inset);
  return L.map((ln, i) => atom(o.lh, (ctx, x, y) => {
    ctx.font = o.font; ctx.fillStyle = o.color || st.ink;
    drawLine(ctx, ln, x + inset, y + Math.round(o.lh * BASE), W_IN - inset, { size: o.size, align: o.align });
  }, { keepNext: o.keepNext || i < L.length - 1, gap: i === L.length - 1 ? (o.gap || 0) : 0, before: i === 0 ? (o.before || 0) : 0 }));
}

function dropCapBox(ctx, letter, x, y, size, st) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,15,5,0.22)'; ctx.fillRect(x + 4, y + 4, size, size);
  ctx.fillStyle = st.cover; ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = st.accent; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, size - 6, size - 6);
  ctx.lineWidth = 1; ctx.strokeRect(x + 8, y + 8, size - 16, size - 16);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(size * 0.72)}px ${DECO}`; ctx.fillStyle = '#fff4db';
  ctx.fillText(letter, x + size / 2, y + size / 2 + 3);
  ctx.restore();
}

function para(text, o = {}) {
  const m = M(), st = S, size = o.size || BODY, lh = o.lh || LH, inset = o.inset || 0;
  const font = `${o.italic ? 'italic ' : ''}${size}px ${SERIF}`;
  m.font = font;
  let t = String(text ?? ''), cap = null;
  if (o.dropCap && /^[A-Za-z]/.test(t)) { cap = t[0].toUpperCase(); t = t.slice(1) }
  const DC = lh * 2 - 8, capW = DC + 20;
  const L = wrap(m, t, size, i => W_IN - inset - (cap && i < 2 ? capW : 0));
  if (!L.length) return [];
  const color = o.color || st.ink, justify = o.justify !== false && !o.align;
  const A = []; let i = 0;
  if (cap) {
    A.push(atom(lh * 2, (ctx, x, y) => {
      dropCapBox(ctx, cap, x, y + 4, DC, st);
      ctx.font = font; ctx.fillStyle = color;
      [L[0], L[1]].forEach((ln, k) => { if (ln) drawLine(ctx, ln, x + capW, y + k * lh + Math.round(lh * BASE), W_IN - capW, { size, justify: justify && L.length > k + 1 }) });
    }));
    i = 2;
  }
  for (; i < L.length; i++) {
    const ln = L[i], last = i === L.length - 1, first = i === 0;
    A.push(atom(lh, (ctx, x, y) => {
      ctx.font = font; ctx.fillStyle = color;
      drawLine(ctx, ln, x + inset, y + Math.round(lh * BASE), W_IN - inset, { size, align: o.align, justify: justify && !last });
      if (o.bar) { ctx.fillStyle = st.cover; ctx.fillRect(x + 8, y + 6, 4, lh - 6) }
      if (o.bullet && first) { ctx.font = `20px ${CINZEL}`; ctx.fillStyle = st.cover; ctx.fillText('\u25C6', x + 6, y + Math.round(lh * BASE) - 4) }
    }));
  }
  if (A.length >= 2) A[0].keepNext = true;
  if (A.length >= 3) A[A.length - 2].keepNext = true;
  A[A.length - 1].gap = o.gap ?? 20;
  return A;
}

function ruleAtom(gap = 28) {
  const st = S;
  return atom(36, (ctx, x, y) => {
    ctx.save(); ctx.strokeStyle = RULE; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 120, y + 18); ctx.lineTo(x + W_IN / 2 - 30, y + 18); ctx.moveTo(x + W_IN / 2 + 30, y + 18); ctx.lineTo(x + W_IN - 120, y + 18); ctx.stroke();
    ctx.fillStyle = st.cover; ctx.font = `22px ${CINZEL}`; ctx.textAlign = 'center'; ctx.fillText('\u2756', x + W_IN / 2, y + 26);
    ctx.restore();
  }, { gap, keepNext: true });
}

function chipAtom(text) {
  const m = M(); m.font = `600 22px ${CINZEL}`;
  const w = m.measureText(text).width + 48;
  return atom(52, (ctx, x, y) => {
    ctx.save();
    ctx.fillStyle = 'rgba(133,27,27,0.07)'; ctx.strokeStyle = RED; ctx.lineWidth = 1.4;
    ctx.fillRect(x + (W_IN - w) / 2, y + 8, w, 36); ctx.strokeRect(x + (W_IN - w) / 2, y + 8, w, 36);
    ctx.fillStyle = RED; ctx.font = `600 22px ${CINZEL}`; ctx.textAlign = 'center'; ctx.fillText(text, x + W_IN / 2, y + 33);
    ctx.restore();
  }, { keepNext: true, gap: 4 });
}

function chapterHeading(c, big, ci) {
  const A = [];
  if (c.rubric) A.push(...lines(c.rubric, { font: `700 ${big ? 26 : 21}px ${CINZEL}`, size: big ? 26 : 21, lh: big ? 38 : 28, color: RED, align: 'center', keepNext: true, before: big ? 0 : 40 }));
  A.push(...lines(c.title, { font: `700 ${big ? 54 : 38}px ${CINZEL}`, size: big ? 54 : 38, lh: big ? 66 : 46, align: 'center', keepNext: true, before: c.rubric || big ? 0 : 40 }));
  if (c.subtitle) A.push(...lines(c.subtitle, { font: `italic ${big ? 34 : 28}px ${SERIF}`, size: big ? 34 : 28, lh: big ? 44 : 36, color: MUTED, align: 'center', keepNext: true, gap: 4 }));
  if (c.status) A.push(chipAtom(String(c.status)));
  A.push(ruleAtom(big ? 30 : 16));
  A[0].chapterIdx = ci;
  return A;
}

function subLabel(text) {
  const st = S, m = M(); m.font = `700 26px ${CINZEL}`;
  return [atom(54, (ctx, x, y) => {
    ctx.font = `700 26px ${CINZEL}`; ctx.fillStyle = RED; ctx.textAlign = 'left'; ctx.fillText(text, x, y + 30);
    const tw = ctx.measureText(text).width;
    ctx.strokeStyle = RULE; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + tw + 18, y + 22); ctx.lineTo(x + W_IN, y + 22); ctx.stroke();
  }, { keepNext: true, before: 26, gap: 10 })];
}

function sectionHead(text) {
  const st = S, m = M(); m.font = `700 34px ${CINZEL}`;
  const L = wrap(m, text, 34, W_IN - 160);
  return L.map((ln, i) => atom(i === 0 ? 74 : 44, (ctx, x, y) => {
    ctx.font = `700 34px ${CINZEL}`; ctx.fillStyle = st.ink;
    drawLine(ctx, ln, x + 80, y + (i === 0 ? 48 : 32), W_IN - 160, { size: 34, align: 'center' });
    if (i === L.length - 1) { ctx.strokeStyle = RULE; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + 62); ctx.lineTo(x + W_IN, y + 62); ctx.stroke() }
  }, { keepNext: true, before: 40, gap: 14 }));
}

function fieldsGrid(fields) {
  const st = S, m = M(), colW = (W_IN - 30) / 2, A = [];
  for (let i = 0; i < fields.length; i += 2) {
    const cells = [fields[i], fields[i + 1]].filter(Boolean).map(([k, v]) => { m.font = `600 27px ${CINZEL}`; return { k, ln: wrap(m, String(v), 27, colW - 6).slice(0, 3) } });
    const h = 40 + Math.max(...cells.map(c => c.ln.length)) * 36 + 18;
    A.push(atom(h, (ctx, x, y) => {
      cells.forEach((c, k) => {
        const cx = x + k * (colW + 30);
        ctx.font = `700 19px ${CINZEL}`; ctx.fillStyle = RED; ctx.textAlign = 'left'; ctx.fillText(c.k, cx, y + 26);
        ctx.font = `600 27px ${CINZEL}`; ctx.fillStyle = st.ink;
        c.ln.forEach((ln, li) => drawLine(ctx, ln, cx, y + 26 + 36 * (li + 1) - 4, colW, { size: 27 }));
        ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, y + h - 6); ctx.lineTo(cx + colW, y + h - 6); ctx.stroke();
      });
    }));
  }
  if (A.length) A[A.length - 1].gap = 28;
  return A;
}

function pointsAtoms(items) {
  const A = [];
  for (const [h, b] of items) {
    A.push(...lines(String(h), { font: `700 25px ${CINZEL}`, size: 25, lh: 36, color: RED, keepNext: true, before: 4 }));
    A.push(...para(b, { gap: 24 }));
  }
  return A;
}

function releaseAtoms(items) {
  const A = [];
  for (const x of items) {
    const notes = x.notes || [];
    A.push(...lines(`${x.v}  \u2014  ${x.title}`, { font: `700 28px ${CINZEL}`, size: 28, lh: 40, keepNext: true }));
    A.push(...lines(`${x.date}  \u00B7  ${x.status}`, { font: `italic 32px ${SERIF}`, size: 32, lh: 42, color: MUTED, keepNext: notes.length > 0, gap: notes.length ? 8 : 24 }));
    notes.forEach((n, k) => A.push(...para(n, { inset: 36, bullet: true, size: 34, lh: 48, gap: k === notes.length - 1 ? 26 : 6 })));
  }
  return A;
}

const count = n => (typeof n === 'string' || n.b != null) ? 1 : n.n != null ? n.n : (n.c || []).reduce((s, k) => s + count(k), 0);

function treeAtoms(p) {
  const A = [];
  if (p.intro) A.push(...para(p.intro, { gap: 24 }));
  for (const n of (p.tree || []).filter(n => typeof n === 'object' && n.d)) {
    A.push(...lines(`${n.d}/   \u2014   ${count(n)} files`, { font: `700 26px ${CINZEL}`, size: 26, lh: 38, keepNext: true }));
    const kids = (n.c || []).filter(k => typeof k === 'object' && k.d).map(k => `${k.d} ${count(k)}`);
    if (kids.length) A.push(...para(kids.join('  \u00B7  '), { italic: true, size: 34, lh: 46, color: MUTED, justify: false, gap: 22 }));
    else A[A.length - 1].gap = 18, A[A.length - 1].keepNext = false;
  }
  return A;
}

function drawWaxSeal(ctx, cx, cy, radius, text1, text2) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = '#7a151b'; ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = radius + (Math.sin(a * 6) * 4 + Math.cos(a * 3) * 2);
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#991d24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, radius - 8, 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createRadialGradient(-8, -8, 2, 0, 0, radius - 12); g.addColorStop(0, '#8e1b22'); g.addColorStop(1, '#550d12');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, radius - 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(235,205,125,0.95)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(radius * 0.3)}px ${CINZEL}`; ctx.fillText(text1, 0, text2 ? -radius * 0.1 : 0);
  if (text2) { ctx.font = `${Math.round(radius * 0.2)}px ${CINZEL}`; ctx.fillText(text2, 0, radius * 0.22) }
  ctx.restore();
}

function sealedAtom({ title, chip, text, seal = 'SEALED' }) {
  const st = S, m = M(); m.font = `italic 36px ${SERIF}`;
  const tl = wrap(m, text || '', 36, W_IN - 140);
  const h = 190 + 64 + (chip ? 60 : 0) + tl.length * 50 + 20;
  return atom(h, (ctx, x, y) => {
    drawWaxSeal(ctx, x + W_IN / 2, y + 95, 75, seal, '');
    ctx.textAlign = 'center'; ctx.font = `700 32px ${CINZEL}`; ctx.fillStyle = st.ink; ctx.fillText(title, x + W_IN / 2, y + 232);
    let yy = y + 262;
    if (chip) {
      ctx.font = `600 22px ${CINZEL}`; const w = ctx.measureText(chip).width + 48;
      ctx.fillStyle = 'rgba(133,27,27,0.07)'; ctx.strokeStyle = RED; ctx.lineWidth = 1.4;
      ctx.fillRect(x + (W_IN - w) / 2, yy, w, 36); ctx.strokeRect(x + (W_IN - w) / 2, yy, w, 36);
      ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.fillText(chip, x + W_IN / 2, yy + 25); yy += 64;
    }
    ctx.font = `italic 36px ${SERIF}`; ctx.fillStyle = st.ink;
    tl.forEach((ln, i) => drawLine(ctx, ln, x + 70, yy + 36 + i * 50, W_IN - 140, { size: 36, align: 'center' }));
  }, { before: 20, gap: 24 });
}

function proseAtoms(paras, dropFirst) {
  const A = []; let first = !!dropFirst;
  for (const p of paras || []) {
    if (p.startsWith('# ')) A.push(...subLabel(p.slice(2)));
    else if (p.startsWith('> ')) A.push(...para(p.slice(2), { italic: true, inset: 44, bar: true, gap: 26 }));
    else { A.push(...para(p, { dropCap: first, gap: 22 })); first = false }
  }
  return A;
}

function pageAtoms(pg) {
  switch (pg.kind) {
    case 'prose': return proseAtoms(pg.paras, false);
    case 'points': case 'steps': {
      const A = pointsAtoms(pg.items || []);
      if (pg.foot) A.push(...para(pg.foot, { italic: true, color: MUTED, align: 'center', before: 6 }));
      return A;
    }
    case 'releases': return releaseAtoms(pg.items || []);
    case 'tree': return treeAtoms(pg);
    case 'locked': return [sealedAtom({ title: pg.title, chip: pg.chip, text: pg.text })];
    default: return [];
  }
}

function textChapter(ci, c, big) {
  const A = chapterHeading(c, big, ci);
  A.push(...proseAtoms(c.paras, true));
  if (c.rows && c.rows.length) A.push(...pointsAtoms(c.rows));
  return { title: c.title, rubric: c.rubric, tocDesc: c.tocDesc, atoms: A, newPage: !!(c.rows && c.rows.length) };
}

function projectChapter(ci, d, rubric, big, tocDesc) {
  const A = chapterHeading({ rubric, title: d.title, subtitle: d.subtitle, status: d.status }, big, ci);
  A.push(...fieldsGrid(d.fields || []));
  if (d.description) A.push(...para(d.description, { dropCap: true, gap: 26 }));
  const pages = d.pages || {};
  if (!pages.releases && d.versions && d.versions.length) {
    A.push(...subLabel('VERSIONS'));
    A.push(...releaseAtoms(d.versions.map(v => ({ v: v.v, title: '', date: v.note, status: v.status }))).map(a => a));
  }
  const seen = new Set();
  for (const g of d.index || []) for (const it of g.i || []) {
    if (!it.p || ['overview', 'media', 'link'].includes(it.p) || seen.has(it.p) || !pages[it.p]) continue;
    seen.add(it.p);
    A.push(...sectionHead(it.t || it.p.toUpperCase()), ...pageAtoms(pages[it.p]));
  }
  return { title: d.title, rubric, tocDesc, atoms: A };
}

function lockedChapter(ci, entry, rubric, big) {
  const title = String(entry.name || '').replace(/-/g, ' ').toUpperCase();
  const A = chapterHeading({ rubric, title, subtitle: entry.meta }, big, ci);
  A.push(sealedAtom({ title: 'CLASSIFIED', chip: entry.meta, text: entry.desc || 'Details are not public.' }));
  return { title, rubric, tocDesc: entry.desc, atoms: A };
}

const STYLES = [
  {
    id: 'codex-vitae', title: 'CODEX VITAE', shelfName: 'I. Codex Vitae (About)', tag: 'About',
    shelfWidth: 142, shelfHeight: 30, shelfMargin: 4, shelfRotate: '-1.5deg',
    coverColor: '#63131c', accentColor: '#d4af37', inkColor: '#1d120a',
    motto: 'NULLA DIES SINE LINEA', mottoTrans: 'Not a single day without a line created',
    emblem: 'sun-sword', header: '\u2756 CODEX VITAE \u2756', mode: 'flow', seal: ['VOIDMONK', 'MMXXVI'],
    subtitle: i => `The Chronicle of ${i.name} \u00B7 Independent Software Developer`,
    tocTitle: 'TABLE OF CONTENTS', tocSub: 'The chapters of the chronicle',
    colophon: (i, n) => `This first codex records the background, philosophy and working practice of ${i.name}.\n\nSet down in the year MMXXVI and bound in imperial crimson morocco leather.`,
    make(src) {
      const { about } = src, chs = [];
      if (!about) { chs.push(textChapter(0, { title: 'ABOUT', subtitle: 'Content not found', paras: ['The About content (content/about.json) could not be loaded.'] }, true)); return chs }
      const intro = about.intro || {};
      chs.push(textChapter(0, { rubric: 'PROEMIUM', title: intro.title || 'ABOUT', subtitle: intro.subtitle, paras: intro.paras, tocDesc: intro.subtitle }, true));
      (about.sections || []).forEach((s, k) => chs.push(textChapter(chs.length, { rubric: 'CAPUT ' + roman(k + 1), title: s.title, subtitle: s.subtitle, paras: s.paras, tocDesc: s.subtitle }, false)));
      if (about.facts && about.facts.length) chs.push(textChapter(chs.length, { rubric: 'TABULA FACTA', title: 'THE LEDGER OF FACTS', subtitle: 'Core coordinates and guild connections', rows: about.facts, tocDesc: 'Base of operations, tongues, titles and archives' }, false));
      return chs;
    }
  },
  {
    id: 'magnum-opus', title: 'MAGNUM OPUS', shelfName: 'II. Magnum Opus (Projects)', tag: 'Projects',
    shelfWidth: 154, shelfHeight: 34, shelfMargin: 14, shelfRotate: '1.6deg',
    coverColor: '#183d28', accentColor: '#e6ca65', inkColor: '#151d13',
    motto: 'OPERA QUAE MANENT', mottoTrans: 'Works that endure the test of time',
    emblem: 'shield-compass', header: '\u2756 MAGNUM OPUS \u2756', mode: 'page', seal: ['OPUS', 'MMXXVI'],
    subtitle: () => 'A compendium of published projects',
    tocTitle: 'TABLE OF CONTENTS', tocSub: 'Published work, in order',
    colophon: (i, n) => `Here endeth the second book, recording ${n} published ${n === 1 ? 'work' : 'works'} by ${i.name}.\n\nBound in dark forest emerald morocco leather.`,
    make(src) {
      const chs = [], f = src.folder('nf-projects');
      (f ? f.items : []).forEach(e => {
        const d = src.items[e.name]; if (!d || e.page === false) return;
        chs.push(projectChapter(chs.length, d, 'OPUS ' + roman(chs.length + 1), true, e.desc));
      });
      const sk = src.skills;
      if (sk && sk.categories) {
        const A = chapterHeading({ rubric: 'ARSENAL', title: 'THE TECHNICAL ARSENAL', subtitle: 'Technologies demonstrated across the projects' }, true, chs.length);
        A.push(...pointsAtoms(sk.categories.map(c => [c.title, c.skills.map(s => s.name).join('  \u00B7  ')])));
        if (sk.practices && sk.practices.length) { A.push(...subLabel('PRACTICES')); sk.practices.forEach(p => A.push(...para(p, { bullet: true, inset: 36, size: 34, lh: 48, gap: 6 }))) }
        if (sk.disclaimer) A.push(...para(sk.disclaimer, { italic: true, color: MUTED, align: 'center', gap: 0 }).map((a, k) => (k === 0 ? Object.assign(a, { before: 22 }) : a)));
        chs.push({ title: 'THE TECHNICAL ARSENAL', rubric: 'ARSENAL', tocDesc: 'Languages, frameworks, services and security', atoms: A });
      }
      if (!chs.length) chs.push(textChapter(0, { title: 'PROJECTS', subtitle: 'Content not found', paras: ['The projects folder could not be loaded from content/index.json.'] }, true));
      return chs;
    }
  },
  {
    id: 'inchoata', title: 'INCHOATA', shelfName: 'III. Inchoata (WIP)', tag: 'Work in Progress',
    shelfWidth: 138, shelfHeight: 28, shelfMargin: 8, shelfRotate: '-1.8deg',
    coverColor: '#182a44', accentColor: '#c5a059', inkColor: '#101622',
    motto: 'LABOR OMNIA VINCIT IMPROBUS', mottoTrans: 'Relentless toil conquers all things',
    emblem: 'flame-crucible', header: '\u2756 INCHOATA \u2756', mode: 'flow', seal: ['FORGE', 'MMXXVI'],
    subtitle: () => 'Works in progress, paused experiments and sealed projects',
    tocTitle: 'TABLE OF CONTENTS', tocSub: 'The works upon the anvil',
    colophon: (i, n) => `Here endeth the third book, recording ${n} ${n === 1 ? 'work' : 'works'} still in the forge by ${i.name}.\n\nBound in midnight lapis leather.`,
    make(src) {
      const chs = [], f = src.folder('nf-wip');
      (f ? f.items : []).forEach(e => {
        const rub = 'INCHOATUM ' + roman(chs.length + 1);
        if (e.page === false) { chs.push(lockedChapter(chs.length, e, rub, false)); return }
        const d = src.items[e.name]; if (!d) return;
        chs.push(projectChapter(chs.length, d, rub, chs.length === 0, e.desc));
      });
      if (!chs.length) chs.push(textChapter(0, { title: 'WORK IN PROGRESS', subtitle: 'Content not found', paras: ['The WIP folder could not be loaded from content/index.json.'] }, true));
      return chs;
    }
  }
];

function paginate(chs, mode) {
  const pages = []; let cur = null;
  const newPage = () => { cur = { kind: 'flow', items: [], y: Y0, last: null, ci: 0 }; pages.push(cur); return cur };
  const gapOf = (prev, a) => prev ? Math.max(prev.gap || 0, a.before || 0) : 0;
  const place = a => {
    let gap = gapOf(cur.last, a);
    if (cur.y + gap + a.h > Y1 && cur.items.length) { newPage(); gap = 0 }
    const y = cur.y + gap;
    if (!cur.items.length) cur.ci = a.ci;
    cur.items.push({ a, y }); cur.y = y + a.h; cur.last = a;
    if (a.chapterIdx != null && chs[a.chapterIdx].page == null) chs[a.chapterIdx].page = pages.length - 1;
  };
  chs.forEach((ch, ci) => {
    ch.atoms.forEach(a => { a.ci = ci });
    if (!cur || ci === 0 || mode === 'page' || ch.newPage) newPage();
    let i = 0;
    while (i < ch.atoms.length) {
      let j = i; while (ch.atoms[j].keepNext && j < ch.atoms.length - 1) j++;
      const unit = ch.atoms.slice(i, j + 1);
      let y = cur.y, prev = cur.last, total = 0;
      for (const a of unit) { total += gapOf(prev, a) + a.h; prev = a }
      if (cur.items.length && cur.y + total > Y1) newPage();
      unit.forEach(place);
      i = j + 1;
    }
  });
  return pages;
}

function assemble(st, chs, info) {
  S = { ink: st.inkColor, cover: st.coverColor, accent: st.accentColor };
  const flow = paginate(chs, st.mode);
  const flowStart = 2;
  const entries = chs.map((c, i) => ({
    num: roman(i + 1), title: c.title, desc: c.tocDesc || '',
    folio: 'Folio ' + (c.page + flowStart + 1)
  }));
  const pages = [
    { kind: 'title', mainTitle: st.title, subTitle: st.subtitle(info), latinMotto: st.motto, latinTrans: st.mottoTrans, emblem: st.emblem, author: `${info.name}${info.handle ? ' (' + info.handle + ')' : ''}`, scriptorium: info.place, year: 'Anno Domini MMXXVI' },
    { kind: 'toc', rubric: 'TABULA CONTENTORUM', title: st.tocTitle, subtitle: st.tocSub, entries },
    ...flow,
    { kind: 'colophon', title: 'ATTESTATION', subtitle: 'Transcribed in the year MMXXVI', text: st.colophon(info, chs.length), sealText: st.seal[0], sealSub: st.seal[1] }
  ];
  if (pages.length % 2) pages.push({ kind: 'endpaper' });
  pages.forEach((p, i) => { p.folio = folioLabel(i) });
  return {
    id: st.id, title: st.title, shelfName: st.shelfName, tag: st.tag,
    shelfWidth: st.shelfWidth, shelfHeight: st.shelfHeight, shelfMargin: st.shelfMargin, shelfRotate: st.shelfRotate,
    coverColor: st.coverColor, accentColor: st.accentColor, inkColor: st.inkColor,
    motto: st.motto, mottoTrans: st.mottoTrans, emblem: st.emblem, header: st.header,
    chapters: chs.map(c => ({ title: c.title, page: c.page + flowStart })),
    tocTitles: chs.map(c => c.title),
    pages, numLeaves: pages.length / 2
  };
}

export function buildBooks(content) {
  const idx = content && content.index, items = (content && content.items) || {};
  const about = content && content.about, skills = content && content.skills;
  const folder = k => idx && idx.folders && idx.folders.find(f => f.key === k);
  const info = { name: (about && about.name) || 'Muthu Vignesh S', handle: (about && about.handle) || 'VoidMonk', place: (about && about.location) || '' };
  const books = STYLES.map(st => {
    S = { ink: st.inkColor, cover: st.coverColor, accent: st.accentColor };
    const chs = st.make({ folder, items, about, skills, info });
    return assemble(st, chs, info);
  });
  books.push(buildItinerarium());
  return books;
}

const newCanvas = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c };

function noise(ctx, w, h, amt) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n }
  ctx.putImageData(img, 0, 0);
}

const paperCache = {};
function getPaper(isLeft) {
  const k = isLeft ? 'L' : 'R';
  if (paperCache[k]) return paperCache[k];
  const c = newCanvas(), ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f2e5'; ctx.fillRect(0, 0, CW, CH);
  const rad = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.25, CW / 2, CH / 2, CW * 0.82);
  rad.addColorStop(0, 'rgba(255,252,245,0.5)'); rad.addColorStop(0.65, 'rgba(238,225,202,0.25)'); rad.addColorStop(1, 'rgba(195,172,138,0.4)');
  ctx.fillStyle = rad; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = 'rgba(115,90,55,0.04)'; ctx.lineWidth = 1;
  for (let i = 0; i < 220; i++) { const px = Math.random() * CW, py = Math.random() * CH; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.random() * 16 - 8, py + Math.random() * 16 - 8); ctx.stroke() }
  const gw = 120, g = ctx.createLinearGradient(isLeft ? CW - gw : 0, 0, isLeft ? CW : gw, 0);
  const stops = [[0, 0.30], [0.15, 0.2], [0.5, 0.08], [1, 0]];
  stops.forEach(([p, a]) => g.addColorStop(isLeft ? 1 - p : p, `rgba(35,20,8,${a})`));
  ctx.fillStyle = g; ctx.fillRect(isLeft ? CW - gw : 0, 0, gw, CH);
  noise(ctx, CW, CH, 4);
  return (paperCache[k] = c);
}

function drawFurniture(ctx, page, isLeft, book, pageIdx) {
  const cx0 = isLeft ? PAD_OUT : PAD_GUT, mid = cx0 + W_IN / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(140,110,70,0.25)'; ctx.lineWidth = 1.4; ctx.strokeRect(cx0 - 18, 100, W_IN + 36, CH - 200);
  ctx.strokeStyle = 'rgba(140,110,70,0.13)'; ctx.lineWidth = 0.8; ctx.strokeRect(cx0 - 24, 94, W_IN + 48, CH - 188);
  ctx.fillStyle = 'rgba(150,110,60,0.6)'; ctx.font = `16px ${CINZEL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [[cx0 - 21, 97], [cx0 + W_IN + 21, 97], [cx0 - 21, CH - 97], [cx0 + W_IN + 21, CH - 97]].forEach(([x, y]) => ctx.fillText('\u2756', x, y));
  ctx.textBaseline = 'alphabetic';

  let head = '';
  if (page.kind === 'flow') {
    head = isLeft ? book.header : (book.tocTitles[page.ci] ? '\u2756 ' + book.tocTitles[page.ci] + ' \u2756' : book.header);
  } else if (['toc', 'colophon', 'realms', 'prelude', 'dice'].includes(page.kind)) head = book.header;
  if (head) {
    ctx.fillStyle = 'rgba(80,50,25,0.9)'; fitFont(ctx, head, W_IN - 40, s => `700 ${s}px ${CINZEL}`, 25);
    ctx.fillText(head, mid, 74);
    ctx.strokeStyle = 'rgba(130,95,55,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx0 + 30, 86); ctx.lineTo(mid - 22, 86); ctx.moveTo(mid + 22, 86); ctx.lineTo(cx0 + W_IN - 30, 86); ctx.stroke();
    ctx.fillStyle = 'rgba(140,100,50,0.75)'; ctx.font = `14px ${CINZEL}`; ctx.fillText('\u2767', mid, 90);
  }
  if (page.folio && page.kind !== 'endpaper') {
    ctx.fillStyle = RED; ctx.font = `bold 26px ${CINZEL}`; ctx.fillText(`\u2014 ${page.folio} \u2014`, mid, CH - 58);
  }
  ctx.restore();
  return { cx0, mid };
}

function drawEmblem(ctx, cx, cy, type, book, scale = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  const gold = book.accentColor, crimson = book.coverColor;
  if (type === 'sun-sword') {
    ctx.strokeStyle = 'rgba(212,175,55,0.45)'; ctx.lineWidth = 1.6;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 45, Math.sin(a) * 45); ctx.lineTo(Math.cos(a) * 75, Math.sin(a) * 75); ctx.stroke() }
    ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = crimson; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5da'; ctx.font = `bold 36px ${DECO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VM', 0, 3);
  } else if (type === 'shield-compass') {
    ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.fillStyle = crimson;
    ctx.beginPath(); ctx.moveTo(-45, -55); ctx.lineTo(45, -55); ctx.lineTo(45, 15); ctx.quadraticCurveTo(45, 55, 0, 75); ctx.quadraticCurveTo(-45, 55, -45, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff5da'; ctx.lineWidth = 2.5; ctx.fillStyle = '#e6ca65';
    ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(15, 6); ctx.lineTo(0, -3); ctx.lineTo(-15, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (type === 'die') {
    const r = 14, h = 52;
    ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.fillStyle = '#efe0bd';
    ctx.beginPath(); ctx.moveTo(-h + r, -h); ctx.arcTo(h, -h, h, h, r); ctx.arcTo(h, h, -h, h, r); ctx.arcTo(-h, h, -h, -h, r); ctx.arcTo(-h, -h, h, -h, r); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8a1b1b';
    for (const [px, py] of [[-26, -26], [26, -26], [0, 0], [-26, 26], [26, 26]]) { ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill() }
  } else {
    ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.fillStyle = crimson;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8e6b8'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.bezierCurveTo(24, -10, 26, 12, 0, 32); ctx.bezierCurveTo(-26, 12, -24, -10, 0, -34); ctx.fill();
    ctx.fillStyle = crimson; ctx.beginPath(); ctx.moveTo(0, -8); ctx.bezierCurveTo(10, 4, 10, 14, 0, 22); ctx.bezierCurveTo(-10, 14, -10, 4, 0, -8); ctx.fill();
  }
  ctx.restore();
}

function drawTitlePage(ctx, page, book, mid) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(120,35,35,0.9)'; ctx.font = `bold 24px ${CINZEL}`; ctx.fillText('IN NOMINE VERITATIS', mid, 262);
  ctx.fillStyle = book.inkColor; fitFont(ctx, page.mainTitle, W_IN, s => `bold ${s}px ${DECO}`, 80); ctx.fillText(page.mainTitle, mid, 392);
  ctx.strokeStyle = book.accentColor; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(mid - 170, 428); ctx.lineTo(mid + 170, 428); ctx.stroke();
  ctx.fillStyle = 'rgba(70,45,20,0.92)'; ctx.font = `italic 36px ${SERIF}`;
  let y = 492;
  for (const part of String(page.subTitle).split('\u00B7')) for (const ln of wrap(ctx, part.trim(), 36, W_IN - 40)) { drawLine(ctx, ln, mid - W_IN / 2 + 20, y, W_IN - 40, { size: 36, align: 'center' }); y += 50 }
  drawEmblem(ctx, mid, 800, page.emblem, book, 1.7);
  ctx.fillStyle = 'rgba(130,95,55,0.16)'; ctx.fillRect(mid - W_IN / 2 + 30, 960, W_IN - 60, 108);
  ctx.strokeStyle = book.accentColor; ctx.lineWidth = 1.6; ctx.strokeRect(mid - W_IN / 2 + 30, 960, W_IN - 60, 108);
  ctx.fillStyle = '#7a1818'; ctx.textAlign = 'center'; fitFont(ctx, `\u00AB ${page.latinMotto} \u00BB`, W_IN - 100, s => `bold ${s}px ${CINZEL}`, 28); ctx.fillText(`\u00AB ${page.latinMotto} \u00BB`, mid, 1006);
  ctx.fillStyle = 'rgba(80,50,25,0.88)'; ctx.font = `italic 30px ${SERIF}`; ctx.fillText(page.latinTrans, mid, 1048);
  ctx.fillStyle = 'rgba(60,40,18,0.92)'; ctx.font = `700 28px ${CINZEL}`; ctx.fillText(page.author, mid, 1164);
  if (page.scriptorium) { ctx.font = `600 24px ${CINZEL}`; ctx.fillStyle = 'rgba(80,55,25,0.88)'; ctx.fillText(page.scriptorium, mid, 1208) }
  ctx.font = `bold 24px ${CINZEL}`; ctx.fillStyle = RED; ctx.fillText(page.year, mid, 1254);
}

function drawToc(ctx, page, book, cx0, mid) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = RED; ctx.font = `bold 24px ${CINZEL}`; ctx.fillText(page.rubric, mid, Y0 + 30);
  ctx.fillStyle = book.inkColor; ctx.font = `bold 46px ${CINZEL}`; ctx.fillText(page.title, mid, Y0 + 92);
  ctx.fillStyle = MUTED; ctx.font = `italic 32px ${SERIF}`; ctx.fillText(page.subtitle, mid, Y0 + 140);
  ctx.strokeStyle = RULE; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx0 + 80, Y0 + 168); ctx.lineTo(cx0 + W_IN - 80, Y0 + 168); ctx.stroke();

  const top = Y0 + 220, avail = Y1 - top - 10, n = page.entries.length;
  ctx.font = `italic 30px ${SERIF}`;
  const maxDesc = n > 8 ? 1 : 2;
  const rows = page.entries.map(e => {
    let dl = e.desc ? wrap(ctx, e.desc, 30, W_IN - 72) : [];
    if (dl.length > maxDesc) dl = dl.slice(0, maxDesc);
    return { e, dl, h: 46 + dl.length * 38 + 14 };
  });
  const used = rows.reduce((s, r) => s + r.h, 0), gap = Math.max(10, Math.min(44, (avail - used) / Math.max(1, n - 1)));
  let y = top;
  for (const r of rows) {
    ctx.textAlign = 'left'; ctx.fillStyle = RED; ctx.font = `bold 30px ${CINZEL}`; ctx.fillText(r.e.num + '.', cx0, y + 32);
    ctx.fillStyle = book.inkColor; fitFont(ctx, r.e.title, W_IN - 330, s => `bold ${s}px ${CINZEL}`, 32); ctx.fillText(r.e.title, cx0 + 72, y + 32);
    const tw = ctx.measureText(r.e.title).width;
    ctx.fillStyle = RED; ctx.font = `bold 26px ${CINZEL}`; ctx.textAlign = 'right'; ctx.fillText(r.e.folio, cx0 + W_IN, y + 32);
    const fw = ctx.measureText(r.e.folio).width;
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(120,90,50,0.5)'; ctx.font = `20px ${CINZEL}`;
    for (let dx = cx0 + 72 + tw + 16; dx < cx0 + W_IN - fw - 16; dx += 12) ctx.fillText('.', dx, y + 32);
    ctx.fillStyle = MUTED; ctx.font = `italic 30px ${SERIF}`;
    r.dl.forEach((ln, i) => drawLine(ctx, ln, cx0 + 72, y + 32 + 38 * (i + 1), W_IN - 72, { size: 30 }));
    y += r.h + gap;
  }
}

function drawColophon(ctx, page, book, cx0, mid) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = RED; ctx.font = `bold 24px ${CINZEL}`; ctx.fillText('COLOPHON', mid, Y0 + 70);
  ctx.fillStyle = book.inkColor; fitFont(ctx, page.title, W_IN, s => `bold ${s}px ${CINZEL}`, 50); ctx.fillText(page.title, mid, Y0 + 140);
  ctx.fillStyle = MUTED; ctx.font = `italic 34px ${SERIF}`; ctx.fillText(page.subtitle, mid, Y0 + 190);
  ctx.strokeStyle = book.accentColor; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx0 + 100, Y0 + 222); ctx.lineTo(cx0 + W_IN - 100, Y0 + 222); ctx.stroke();
  ctx.fillStyle = book.inkColor; ctx.font = `italic 38px ${SERIF}`;
  let y = Y0 + 300;
  for (const p of page.text.split('\n\n')) {
    for (const ln of wrap(ctx, p, 38, W_IN - 60)) { drawLine(ctx, ln, cx0 + 30, y, W_IN - 60, { size: 38, align: 'center' }); y += 56 }
    y += 26;
  }
  drawWaxSeal(ctx, mid, Math.min(y + 110, Y1 - 150), 90, page.sealText, page.sealSub);
  ctx.fillStyle = 'rgba(90,60,30,0.9)'; ctx.font = `bold 22px ${CINZEL}`; ctx.textAlign = 'center'; ctx.fillText('LAUS DEO \u00B7 ANNO DOMINI MMXXVI', mid, Y1 - 10);
}

function drawEndpaper(ctx, cx0) {
  ctx.save(); ctx.strokeStyle = 'rgba(140,105,65,0.2)'; ctx.lineWidth = 1.6;
  for (let gx = cx0; gx <= cx0 + W_IN; gx += 48) for (let gy = Y0; gy <= Y1; gy += 48) { ctx.beginPath(); ctx.arc(gx, gy, 20, 0, Math.PI * 2); ctx.stroke() }
  ctx.strokeStyle = 'rgba(140,105,65,0.4)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx0 + W_IN / 2, CH / 2, 100, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(110,75,40,0.6)'; ctx.font = `bold 34px ${DECO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FINIS', cx0 + W_IN / 2, CH / 2);
  ctx.restore();
}

export function renderPageToCanvas(book, pageIdx, opts = {}) {
  const page = book.pages[pageIdx], isLeft = pageIdx % 2 === 1;
  const canvas = newCanvas(), ctx = canvas.getContext('2d');
  ctx.drawImage(getPaper(isLeft), 0, 0);
  ctx.textBaseline = 'alphabetic';
  const { cx0, mid } = drawFurniture(ctx, page, isLeft, book, pageIdx);
  if (page.kind === 'title') drawTitlePage(ctx, page, book, mid);
  else if (page.kind === 'toc') drawToc(ctx, page, book, cx0, mid);
  else if (page.kind === 'colophon') drawColophon(ctx, page, book, cx0, mid);
  else if (page.kind === 'endpaper') drawEndpaper(ctx, cx0);
  else if (page.kind === 'realms') drawRealms(ctx, book, cx0, mid, opts.hover);
  else if (page.kind === 'prelude') drawPrelude(ctx, book, cx0, mid);
  else if (page.kind === 'dice') drawDicePage(ctx, book, mid, opts.hover);
  else if (page.kind === 'flow') for (const it of page.items) it.a.draw(ctx, cx0, it.y);
  return canvas;
}

function leather(ctx, book) {
  ctx.fillStyle = book.coverColor; ctx.fillRect(0, 0, CW, CH);
  noise(ctx, CW, CH, 34);
  const gold = book.accentColor;
  ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.strokeRect(36, 36, CW - 72, CH - 72);
  ctx.lineWidth = 1.8; ctx.strokeRect(50, 50, CW - 100, CH - 100);
  ctx.fillStyle = gold; ctx.font = `28px ${CINZEL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [x, y] of [[58, 58], [CW - 58, 58], [58, CH - 58], [CW - 58, CH - 58]]) ctx.fillText('\u2756', x, y);
  ctx.textBaseline = 'alphabetic';
}

export function renderCoverCanvas(book) {
  const canvas = newCanvas(), ctx = canvas.getContext('2d');
  leather(ctx, book);
  const gold = book.accentColor; ctx.save();
  let cy = CH * 0.28;
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  ctx.fillStyle = gold; ctx.textAlign = 'center'; fitFont(ctx, book.title, CW - 200, s => `bold ${s}px ${DECO}`, 58); ctx.fillText(book.title, CW / 2, cy);
  ctx.shadowColor = 'transparent';
  cy += 28; ctx.strokeStyle = gold; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(CW / 2 - 160, cy); ctx.lineTo(CW / 2 + 160, cy); ctx.stroke();
  cy += 42; ctx.font = `italic 26px ${SERIF}`; ctx.fillStyle = '#fff0d0'; ctx.fillText(book.tag, CW / 2, cy);
  drawEmblem(ctx, CW / 2, CH * 0.58, book.emblem, book, 1.3);
  cy = CH * 0.82; ctx.fillStyle = gold; fitFont(ctx, `\u00AB ${book.motto} \u00BB`, CW - 200, s => `bold ${s}px ${CINZEL}`, 20); ctx.fillText(`\u00AB ${book.motto} \u00BB`, CW / 2, cy);
  cy += 30; ctx.font = `italic 18px ${SERIF}`; ctx.fillStyle = 'rgba(255,240,215,0.88)'; ctx.fillText(book.mottoTrans, CW / 2, cy);
  ctx.restore();
  return canvas;
}

export function renderBackCoverCanvas(book) {
  const canvas = newCanvas(), ctx = canvas.getContext('2d');
  leather(ctx, book);
  const gold = book.accentColor, mid = CW / 2;
  ctx.save(); ctx.textAlign = 'center';
  drawEmblem(ctx, mid, 330, book.emblem, book, 1.2);
  ctx.strokeStyle = gold; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(mid - 140, 490); ctx.lineTo(mid + 140, 490); ctx.stroke();
  ctx.fillStyle = gold; ctx.font = `bold 26px ${CINZEL}`; ctx.fillText('HIC CONTINENTUR', mid, 540);
  ctx.fillStyle = 'rgba(255,240,215,0.85)'; ctx.font = `italic 22px ${SERIF}`; ctx.fillText('Herein are contained', mid, 574);
  const titles = (book.tocTitles || []).slice(0, 8);
  const step = Math.min(62, 560 / Math.max(1, titles.length));
  titles.forEach((t, i) => {
    ctx.fillStyle = '#fff0d0'; fitFont(ctx, t, CW - 260, s => `600 ${s}px ${CINZEL}`, 28); ctx.fillText(t, mid, 650 + i * step);
  });
  ctx.fillStyle = gold; ctx.font = `bold 20px ${CINZEL}`; ctx.fillText('SCRIPTIVM VOIDMONK', mid, 1290);
  ctx.fillStyle = 'rgba(255,240,215,0.85)'; ctx.font = `italic 18px ${SERIF}`; ctx.fillText('Anno Domini MMXXVI', mid, 1322);
  ctx.restore();
  return canvas;
}

export function renderInsideCoverCanvas(book) {
  const canvas = newCanvas(), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ecd8b8'; ctx.fillRect(0, 0, CW, CH);
  const rad = ctx.createRadialGradient(CW / 2, CH / 2, 40, CW / 2, CH / 2, CW * 0.75);
  rad.addColorStop(0, '#f5e8d2'); rad.addColorStop(1, '#c5b088'); ctx.fillStyle = rad; ctx.fillRect(0, 0, CW, CH);
  ctx.save();
  ctx.strokeStyle = 'rgba(180,140,70,0.55)'; ctx.lineWidth = 2.4; ctx.strokeRect(48, 48, CW - 96, CH - 96);
  ctx.fillStyle = 'rgba(90,60,30,0.65)'; ctx.font = `bold 22px ${CINZEL}`; ctx.textAlign = 'center';
  ctx.fillText('EX LIBRIS VOIDMONK', CW / 2, CH / 2 - 24);
  ctx.font = `italic 20px ${SERIF}`; ctx.fillText('From the Scriptorium of Independent Software', CW / 2, CH / 2 + 14);
  ctx.restore();
  noise(ctx, CW, CH, 8);
  return canvas;
}

export const REALMS = [
  { id: 'terminal', name: 'THE COMMAND HALL', desc: 'A war room of glowing commands' },
  { id: 'medieval', name: 'THE LIBRARY', desc: 'Thou art here, among the books' },
  { id: 'retro-1994', name: 'THE ANCIENT ARCADE', desc: 'Relics of a golden age of pixels' },
  { id: 'ai-chat', name: 'THE ORACLE', desc: 'Pose thy questions and be answered' }
];
const REALM_TOP = Y0 + 230, REALM_H = 148, REALM_GAP = 30;
const realmY = i => REALM_TOP + i * (REALM_H + REALM_GAP);

const DICE_S = 420;
const DICE = { x: PAD_GUT + W_IN / 2 - DICE_S / 2, y: 500, w: DICE_S, h: DICE_S };
export const DICE_PIP = { u: (DICE.x + DICE_S / 2) / CW, v: 1 - (DICE.y + DICE_S / 2) / CH };

function buildItinerarium() {
  const pages = [{ kind: 'realms' }, { kind: 'prelude' }, { kind: 'dice' }, { kind: 'endpaper' }];
  pages.forEach((p, i) => { p.folio = folioLabel(i) });
  return {
    id: 'itinerarium', title: 'ITINERARIUM', shelfName: 'IV. Itinerarium (Realms & Games)', tag: 'Roads & Pastimes',
    shelfWidth: 146, shelfHeight: 31, shelfMargin: 10, shelfRotate: '1.4deg',
    coverColor: '#3f1d4a', accentColor: '#d8b45a', inkColor: '#1f1224',
    motto: 'VIA REGIA AD LUDUM', mottoTrans: 'The royal road leads to play', emblem: 'die', header: '\u2756 ITINERARIUM \u2756',
    chapters: [{ title: 'CHOOSE THY REALM', page: 0 }, { title: 'GYAN CHAUPAR', page: 2 }],
    tocTitles: ['CHOOSE THY REALM', 'GYAN CHAUPAR'],
    pages, numLeaves: pages.length / 2
  };
}

export function pageHotspot(book, pageIdx, px, py) {
  if (!book || book.id !== 'itinerarium') return null;
  if (pageIdx === 0) {
    if (px < PAD_GUT - 10 || px > PAD_GUT + W_IN + 10) return null;
    for (let i = 0; i < REALMS.length; i++) {
      if (REALMS[i].id !== 'medieval' && py >= realmY(i) && py <= realmY(i) + REALM_H) return { kind: 'realm', id: REALMS[i].id };
    }
    return null;
  }
  if (pageIdx === 2 && px >= DICE.x && px <= DICE.x + DICE.w && py >= DICE.y && py <= DICE.y + DICE.h) return { kind: 'dice' };
  return null;
}

function drawRealms(ctx, book, cx0, mid, hover) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = RED; ctx.font = `bold 24px ${CINZEL}`; ctx.fillText('PEREGRINATIO', mid, Y0 + 30);
  ctx.fillStyle = book.inkColor; ctx.font = `bold 46px ${CINZEL}`; ctx.fillText('CHOOSE THY REALM', mid, Y0 + 92);
  ctx.fillStyle = MUTED; ctx.font = `italic 32px ${SERIF}`; ctx.fillText('Whither wouldst thou journey, traveller?', mid, Y0 + 140);
  ctx.strokeStyle = RULE; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx0 + 80, Y0 + 168); ctx.lineTo(cx0 + W_IN - 80, Y0 + 168); ctx.stroke();
  REALMS.forEach((r, i) => {
    const y = realmY(i), here = r.id === 'medieval', hot = hover === r.id;
    if (hot) { ctx.fillStyle = 'rgba(212,175,55,0.2)'; ctx.fillRect(cx0 - 10, y, W_IN + 20, REALM_H) }
    ctx.strokeStyle = hot ? book.accentColor : RULE; ctx.lineWidth = hot ? 3 : 1.4; ctx.strokeRect(cx0 - 10, y, W_IN + 20, REALM_H);
    ctx.textAlign = 'left'; ctx.fillStyle = RED; ctx.font = `bold 36px ${CINZEL}`; ctx.fillText(roman(i + 1) + '.', cx0 + 10, y + 66);
    ctx.fillStyle = book.inkColor; fitFont(ctx, r.name, W_IN - 300, s => `bold ${s}px ${CINZEL}`, 38); ctx.fillText(r.name, cx0 + 110, y + 64);
    ctx.fillStyle = MUTED; ctx.font = `italic 30px ${SERIF}`; ctx.fillText(r.desc, cx0 + 110, y + 112);
    ctx.textAlign = 'right';
    if (here) { ctx.fillStyle = RED; ctx.font = `600 22px ${CINZEL}`; ctx.fillText('YOU ARE HERE', cx0 + W_IN - 10, y + 64) }
    else { ctx.fillStyle = hot ? RED : 'rgba(120,90,50,0.8)'; ctx.font = `bold 40px ${CINZEL}`; ctx.fillText('\u2192', cx0 + W_IN - 14, y + 72) }
  });
}

function drawPrelude(ctx, book, cx0, mid) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = RED; ctx.font = `bold 24px ${CINZEL}`; ctx.fillText('PROLOGUS', mid, Y0 + 30);
  ctx.fillStyle = book.inkColor; fitFont(ctx, 'A PASTIME FOR WEARY TRAVELLERS', W_IN, s => `bold ${s}px ${CINZEL}`, 44); ctx.fillText('A PASTIME FOR WEARY TRAVELLERS', mid, Y0 + 92);
  ctx.strokeStyle = RULE; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx0 + 80, Y0 + 130); ctx.lineTo(cx0 + W_IN - 80, Y0 + 130); ctx.stroke();
  const text = 'Betwixt the chapters of this chronicle, the wise traveller rests awhile.\n\nUpon the facing leaf lies a die of bone and crimson. Touch it, and be carried to the ancient board of the Jain scholars, where virtue lifts the soul toward the crescent of liberation, and vice drags it down among the serpents.';
  ctx.fillStyle = book.inkColor; ctx.font = `italic 38px ${SERIF}`;
  let y = Y0 + 210;
  for (const p of text.split('\n\n')) {
    for (const ln of wrap(ctx, p, 38, W_IN - 60)) { drawLine(ctx, ln, cx0 + 30, y, W_IN - 60, { size: 38, align: 'center' }); y += 56 }
    y += 26;
  }
  drawEmblem(ctx, mid, 1060, 'die', book, 1.6);
  ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.font = `bold 26px ${CINZEL}`; ctx.fillText('\u00AB FORTUNA FAVET FORTIBUS \u00BB', mid, 1210);
  ctx.fillStyle = MUTED; ctx.font = `italic 28px ${SERIF}`; ctx.fillText('Fortune favours the bold', mid, 1250);
}

function drawDicePage(ctx, book, mid, hover) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = RED; ctx.font = `bold 24px ${CINZEL}`; ctx.fillText('LUDUS', mid, Y0 + 30);
  ctx.fillStyle = book.inkColor; ctx.font = `bold 46px ${CINZEL}`; ctx.fillText('GYAN CHAUPAR', mid, Y0 + 92);
  ctx.fillStyle = MUTED; ctx.font = `italic 32px ${SERIF}`; ctx.fillText('The ancient game of snakes and ladders', mid, Y0 + 140);
  ctx.strokeStyle = RULE; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(PAD_GUT + 80, Y0 + 168); ctx.lineTo(PAD_GUT + W_IN - 80, Y0 + 168); ctx.stroke();
  ctx.save(); ctx.shadowColor = 'rgba(40,20,5,0.45)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16; ctx.fillStyle = '#d8c192'; ctx.fillRect(DICE.x, DICE.y, DICE.w, DICE.h); ctx.restore();
  ctx.save(); ctx.translate(DICE.x, DICE.y); drawDieFace(ctx, DICE_S, 1); ctx.restore();
  if (hover === 'dice') {
    ctx.save(); ctx.shadowColor = 'rgba(212,175,55,0.95)'; ctx.shadowBlur = 44; ctx.strokeStyle = book.accentColor; ctx.lineWidth = 8; ctx.strokeRect(DICE.x - 6, DICE.y - 6, DICE.w + 12, DICE.h + 12); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.fillStyle = book.inkColor; ctx.font = `italic 38px ${SERIF}`; ctx.fillText('Touch the die to begin', mid, 1030);
  ctx.fillStyle = MUTED; ctx.font = `italic 30px ${SERIF}`; ctx.fillText('Reach the crescent before the blue knight', mid, 1082);
}