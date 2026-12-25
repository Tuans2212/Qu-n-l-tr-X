import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from '../tests/node_modules/playwright-core/index.mjs';
import { buildSequenceDiagramVP, buildNewStyleDiagrams } from './new_style_diagrams.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '../SoDo_PhanMem/diagrams');
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const CHROME_PATH = CHROME_CANDIDATES.find((p) => fs.existsSync(p)) || undefined;

if (fs.existsSync(OUT)) {
  for (const f of fs.readdirSync(OUT)) {
    if (f.endsWith('.png') || f.endsWith('.svg')) {
      fs.unlinkSync(path.join(OUT, f));
    }
  }
} else {
  fs.mkdirSync(OUT, { recursive: true });
}

const MAROON = '#8B1E24';
const CREAM = '#FFFDE0';
const CREAM_ACT = '#FFFFCC';
const BLUE_UC = '#C8F4FF';
const LANE_HDR = '#EAD98B';
const ENTITY_BG = '#E8F5E9';
const ENTITY_BORDER = '#2E7D32';
const DARK_TEXT = '#111827';
const MUTED = '#334155';

const DEFS = `
<defs>
  <marker id="arrOpen" viewBox="0 0 12 12" refX="10.5" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
    <path d="M 1.5 1.5 L 10.5 6 L 1.5 10.5" fill="none" stroke="${MAROON}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  <marker id="arrOpenGray" viewBox="0 0 12 12" refX="10.5" refY="6" markerWidth="8.5" markerHeight="8.5" orient="auto">
    <path d="M 1.5 1.5 L 10.5 6 L 1.5 10.5" fill="none" stroke="#475569" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  <marker id="arrOpenGreen" viewBox="0 0 12 12" refX="10.5" refY="6" markerWidth="8.5" markerHeight="8.5" orient="auto">
    <path d="M 1.5 1.5 L 10.5 6 L 1.5 10.5" fill="none" stroke="#2E7D32" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  <marker id="arrInherit" viewBox="0 0 16 14" refX="14.5" refY="7" markerWidth="13" markerHeight="11" orient="auto">
    <path d="M 1 1 L 14.5 7 L 1 13 Z" fill="#FFFFFF" stroke="${MAROON}" stroke-width="1.6"/>
  </marker>
  <marker id="diamondOpen" viewBox="0 0 18 12" refX="1.5" refY="6" markerWidth="14" markerHeight="10" orient="auto">
    <path d="M 1.5 6 L 9 1.5 L 16.5 6 L 9 10.5 Z" fill="#FFFFFF" stroke="${MAROON}" stroke-width="1.5"/>
  </marker>
  <marker id="diamondSolid" viewBox="0 0 18 12" refX="1.5" refY="6" markerWidth="14" markerHeight="10" orient="auto">
    <path d="M 1.5 6 L 9 1.5 L 16.5 6 L 9 10.5 Z" fill="${MAROON}" stroke="${MAROON}" stroke-width="1.3"/>
  </marker>
  <marker id="arrSolidBlue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
    <path d="M 0 1 L 10 5 L 0 9 Z" fill="#1E40AF"/>
  </marker>
  <marker id="arrSolidGreen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
    <path d="M 0 1 L 10 5 L 0 9 Z" fill="#0F766E"/>
  </marker>
  <marker id="arrSolidRed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
    <path d="M 0 1 L 10 5 L 0 9 Z" fill="${MAROON}"/>
  </marker>
  <marker id="crowMany" viewBox="0 0 16 14" refX="15" refY="7" markerWidth="13" markerHeight="12" orient="auto">
    <path d="M 1 7 L 15 1.5 M 1 7 L 15 7 M 1 7 L 15 12.5" fill="none" stroke="#334155" stroke-width="1.75" stroke-linecap="round"/>
  </marker>
  <marker id="crowOne" viewBox="0 0 12 14" refX="2" refY="7" markerWidth="10" markerHeight="12" orient="auto">
    <line x1="6" y1="1.5" x2="6" y2="12.5" stroke="#334155" stroke-width="1.8"/>
  </marker>
</defs>`;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function wrapSvg(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="'Times New Roman', Arial, sans-serif">
  <rect x="0" y="0" width="${w}" height="${h}" fill="#FFFFFF"/>
  ${DEFS}
  ${body}
</svg>`;
}

function wrapText(text, x, y, maxChars, lineH, attrs = '') {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  const startY = y - ((lines.length - 1) * lineH) / 2;
  return lines.map((ln, i) => `<text x="${x}" y="${startY + i * lineH}" text-anchor="middle" dominant-baseline="middle" ${attrs}>${esc(ln)}</text>`).join('');
}

function labelTag(x, y, text, color = MAROON, bg = '#FFFFFF', size = 12.6, border = '', italic = false) {
  const w = Math.max(46, text.length * (size * 0.56) + 14);
  const strokeAttr = border ? `stroke="${border}" stroke-width="0.85"` : '';
  const styleAttr = italic ? 'font-style="italic"' : 'font-weight="bold"';
  return `<g>
    <rect x="${x - w / 2}" y="${y - size * 0.82}" width="${w}" height="${size * 1.64}" rx="3" fill="${bg}" opacity="0.98" ${strokeAttr}/>
    <text x="${x}" y="${y + size * 0.06}" text-anchor="middle" dominant-baseline="middle" font-size="${size}" ${styleAttr} fill="${color}">${esc(text)}</text>
  </g>`;
}

function sysActor(x, y, label, sub = '') {
  return `<g transform="translate(${x},${y})">
    <circle cx="0" cy="-24" r="12.5" fill="#FFFFFF" stroke="${MAROON}" stroke-width="2"/>
    <line x1="0" y1="-11.5" x2="0" y2="15" stroke="${MAROON}" stroke-width="2"/>
    <line x1="-18" y1="-3" x2="18" y2="-3" stroke="${MAROON}" stroke-width="2"/>
    <line x1="0" y1="15" x2="-15" y2="34" stroke="${MAROON}" stroke-width="2"/>
    <line x1="0" y1="15" x2="15" y2="34" stroke="${MAROON}" stroke-width="2"/>
    ${wrapText(label, 0, 56, 18, 17, `font-size="14.2" font-weight="bold" fill="${DARK_TEXT}"`)}
    ${sub ? `<text x="0" y="84" text-anchor="middle" font-size="11.5" font-style="italic" fill="${MUTED}">${esc(sub)}</text>` : ''}
  </g>`;
}

function suc(x, y, rx, ry, code, label, fontSize = 13.0) {
  return `<g>
    <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${CREAM_ACT}" stroke="${MAROON}" stroke-width="1.8"/>
    ${code ? `<text x="${x}" y="${y - 12}" text-anchor="middle" dominant-baseline="middle" font-size="12.0" font-weight="bold" fill="${MAROON}">${esc(code)}</text>` : ''}
    ${wrapText(label, x, code ? y + 10 : y, Math.floor(rx / 5.2), 15.5, `font-size="${fontSize}" font-weight="600" fill="${DARK_TEXT}"`)}
  </g>`;
}

function actNode(x, y, w, h, label, fontSize = 13.8) {
  const r = Math.min(h / 2, 17);
  const maxC = Math.max(14, Math.floor(w / (fontSize * 0.52)));
  return `<g>
    <rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${CREAM_ACT}" stroke="${MAROON}" stroke-width="1.8"/>
    ${wrapText(label, x, y, maxC, fontSize + 4, `font-size="${fontSize}" font-weight="600" fill="${DARK_TEXT}"`)}
  </g>`;
}

function decNode(x, y, rx = 32, ry = 20, label = '', labelSize = 12.2, labelPos = 'top') {
  const ly = labelPos === 'bottom' ? y + ry + 14 : y - ry - 14;
  return `<g>
    <polygon points="${x},${y - ry} ${x + rx},${y} ${x},${y + ry} ${x - rx},${y}" fill="${CREAM_ACT}" stroke="${MAROON}" stroke-width="1.8"/>
    ${label ? labelTag(x, ly, label, MAROON, '#FFFFFF', labelSize) : ''}
  </g>`;
}

function startNode(x, y) { return `<circle cx="${x}" cy="${y}" r="11.5" fill="#111827"/>`; }
function endNode(x, y) { return `<g><circle cx="${x}" cy="${y}" r="14" fill="#FFFFFF" stroke="#111827" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="8.2" fill="#111827"/></g>`; }

function entityRect(x, y, w, h, label, fontSize = 12.6) {
  return `<g>
    <rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="3" fill="${ENTITY_BG}" stroke="${ENTITY_BORDER}" stroke-width="1.7"/>
    ${wrapText(label, x, y, Math.max(15, Math.floor(w / 6.8)), fontSize + 3.5, `font-size="${fontSize}" font-style="italic" font-weight="600" fill="#14532D"`)}
  </g>`;
}

function classBox(x, y, w, name, attrs = [], methods = [], stereotype = '', icon = '', fontSize = 12.0) {
  const lh = fontSize + 5.2;
  const headerH = stereotype ? 44 : 34;
  const attrH = attrs.length ? attrs.length * lh + 10 : 12;
  const methH = methods.length ? methods.length * lh + 10 : 12;
  const totalH = headerH + attrH + methH;
  let svg = `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${totalH}" fill="${CREAM}" stroke="${MAROON}" stroke-width="1.65"/>
    <rect x="${x}" y="${y}" width="${w}" height="${headerH}" fill="#FFF5C2" stroke="${MAROON}" stroke-width="1.65"/>`;
  if (icon === 'boundary') {
    svg += `<g transform="translate(${x + w - 24},${y + 17}) scale(0.55)">
      <line x1="-22" y1="-12" x2="-22" y2="12" stroke="${MAROON}" stroke-width="2.4"/>
      <line x1="-22" y1="0" x2="-11" y2="0" stroke="${MAROON}" stroke-width="2.4"/>
      <circle cx="3" cy="0" r="14" fill="#FFFFFF" stroke="${MAROON}" stroke-width="2.2"/>
    </g>`;
  }
  if (stereotype) {
    svg += `<text x="${x + w / 2}" y="${y + 14}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize - 1}" font-style="italic" fill="${MAROON}">&lt;&lt;${esc(stereotype)}&gt;&gt;</text>`;
    svg += `<text x="${x + w / 2}" y="${y + 31}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize + 1.8}" font-weight="bold" fill="${DARK_TEXT}">${esc(name)}</text>`;
  } else {
    svg += `<text x="${x + w / 2}" y="${y + 17.5}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize + 1.8}" font-weight="bold" fill="${DARK_TEXT}">${esc(name)}</text>`;
  }
  let cy = y + headerH;
  attrs.forEach((a, i) => {
    svg += `<text x="${x + 10}" y="${cy + 14 + i * lh}" font-family="Arial, sans-serif" font-size="${fontSize - 0.5}" fill="#1E293B">${esc(a)}</text>`;
  });
  cy += attrH;
  svg += `<line x1="${x}" y1="${cy}" x2="${x + w}" y2="${cy}" stroke="${MAROON}" stroke-width="1.3"/>`;
  methods.forEach((m, i) => {
    svg += `<text x="${x + 10}" y="${cy + 14 + i * lh}" font-family="Arial, sans-serif" font-size="${fontSize - 0.5}" fill="${DARK_TEXT}">${esc(m)}</text>`;
  });
  svg += `</g>`;
  return { svg, h: totalH, x, y, w, right: x + w, cx: x + w / 2, cy: y + totalH / 2, bottom: y + totalH };
}

function robIcon(type, x, y) {
  if (type === 'actor') {
    return `<g transform="translate(${x},${y})">
      <circle cx="0" cy="-14" r="8.5" fill="#FFFFFF" stroke="${MAROON}" stroke-width="1.8"/>
      <line x1="0" y1="-5.5" x2="0" y2="9.5" stroke="${MAROON}" stroke-width="1.8"/>
      <line x1="-11.5" y1="-0.5" x2="11.5" y2="-0.5" stroke="${MAROON}" stroke-width="1.8"/>
      <line x1="0" y1="9.5" x2="-9.5" y2="21.5" stroke="${MAROON}" stroke-width="1.8"/>
      <line x1="0" y1="9.5" x2="9.5" y2="21.5" stroke="${MAROON}" stroke-width="1.8"/>
    </g>`;
  }
  if (type === 'boundary') {
    return `<g transform="translate(${x},${y})">
      <line x1="-22" y1="-12" x2="-22" y2="12" stroke="${MAROON}" stroke-width="2"/>
      <line x1="-22" y1="0" x2="-10" y2="0" stroke="${MAROON}" stroke-width="2"/>
      <circle cx="3" cy="0" r="14" fill="${CREAM_ACT}" stroke="${MAROON}" stroke-width="1.8"/>
    </g>`;
  }
  if (type === 'control') {
    return `<g transform="translate(${x},${y})">
      <circle cx="0" cy="2" r="14" fill="${CREAM_ACT}" stroke="${MAROON}" stroke-width="1.8"/>
      <path d="M -3 -11.5 L 4 -16.5 L 3 -7.5" fill="none" stroke="${MAROON}" stroke-width="1.8"/>
    </g>`;
  }
  return `<g transform="translate(${x},${y})">
    <circle cx="0" cy="0" r="14" fill="${CREAM_ACT}" stroke="${MAROON}" stroke-width="1.8"/>
    <line x1="-15.5" y1="14.5" x2="15.5" y2="14.5" stroke="${MAROON}" stroke-width="2"/>
  </g>`;
}

// ============================================================================
// SWIMLANE BUILDER
// ============================================================================
function buildSwimlane(lanes, nodes, flows, entities, w = 1380, h = 680) {
  const padX = 24;
  const padTop = 22;
  const padBot = 22;
  const totalW = w - padX * 2;
  const totalH = h - padTop - padBot;
  const hdrH = 48;

  const sumW = lanes.reduce((a, l) => a + (l.w || 1), 0);
  let curX = padX;
  const lanePos = lanes.map((l) => {
    const lw = ((l.w || 1) / sumW) * totalW;
    const obj = { ...l, x: curX, w: lw, cx: curX + lw / 2 };
    curX += lw;
    return obj;
  });

  let s = '';
  lanePos.forEach((lp) => {
    const hdrBg = lp.entity ? '#EFE5B8' : LANE_HDR;
    s += `<rect x="${lp.x}" y="${padTop}" width="${lp.w}" height="${totalH}" fill="#FFFFFF" stroke="${MAROON}" stroke-width="1.7"/>`;
    s += `<rect x="${lp.x}" y="${padTop}" width="${lp.w}" height="${hdrH}" fill="${hdrBg}" stroke="${MAROON}" stroke-width="1.7"/>`;
    if (lp.sub) {
      s += `<text x="${lp.cx}" y="${padTop + 17}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-weight="bold" fill="${DARK_TEXT}">${esc(lp.title)}</text>`;
      s += `<text x="${lp.cx}" y="${padTop + 36}" text-anchor="middle" dominant-baseline="middle" font-size="11.6" font-style="italic" fill="${MAROON}">${esc(lp.sub)}</text>`;
    } else {
      s += `<text x="${lp.cx}" y="${padTop + hdrH / 2 + 1}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-weight="bold" fill="${DARK_TEXT}">${esc(lp.title)}</text>`;
    }
  });

  const nodeMap = {};
  nodes.forEach((n) => {
    const lp = lanePos[n.lane];
    const x = lp.cx + (n.dx || 0);
    const nw = n.w || Math.min(280, lp.w - 34);
    const nh = n.h || 54;
    nodeMap[n.id] = { ...n, x, y: n.y, nw, nh };
  });
  const entMap = {};
  entities.forEach((e) => {
    const lp = lanePos[lanePos.length - 1];
    const ew = e.w || Math.min(240, lp.w - 28);
    const eh = e.h || 48;
    entMap[e.id] = { ...e, x: lp.cx, y: e.y, ew, eh };
  });

  const anchor = (obj, side) => {
    if (obj.type === 'start') {
      const r = 11.5;
      if (side === 'b') return [obj.x, obj.y + r];
      if (side === 't') return [obj.x, obj.y - r];
      if (side === 'r') return [obj.x + r, obj.y];
      return [obj.x - r, obj.y];
    }
    if (obj.type === 'end') {
      const r = 14;
      if (side === 't') return [obj.x, obj.y - r];
      if (side === 'b') return [obj.x, obj.y + r];
      if (side === 'r') return [obj.x + r, obj.y];
      return [obj.x - r, obj.y];
    }
    if (obj.type === 'dec') {
      const rx = obj.rx || 30, ry = obj.ry || 19;
      if (side === 't') return [obj.x, obj.y - ry];
      if (side === 'b') return [obj.x, obj.y + ry];
      if (side === 'r') return [obj.x + rx, obj.y];
      return [obj.x - rx, obj.y];
    }
    const hw = (obj.nw || obj.ew) / 2;
    const hh = (obj.nh || obj.eh) / 2;
    if (side === 't') return [obj.x, obj.y - hh];
    if (side === 'b') return [obj.x, obj.y + hh];
    if (side === 'r') return [obj.x + hw, obj.y];
    return [obj.x - hw, obj.y];
  };

  const flowLabels = [];
  flows.forEach((f) => {
    const dash = f.obj ? 'stroke-dasharray="7,4"' : '';
    const stroke = f.obj ? '#2E7D32' : MAROON;
    const mEnd = f.obj ? 'marker-end="url(#arrOpenGreen)"' : 'marker-end="url(#arrOpen)"';
    let d = '';
    if (f.d) {
      d = f.d;
    } else if (f.from && f.to) {
      const a = nodeMap[f.from] || entMap[f.from];
      const b = nodeMap[f.to] || entMap[f.to];
      const [x1, y1] = anchor(a, f.fs || 'b');
      const [x2, y2] = anchor(b, f.ts || 't');
      if (f.mid && f.mid.length) {
        const pts = [[x1, y1]];
        f.mid.forEach(([mx, my]) => {
          const lx = mx === 'sx' ? x1 : mx === 'ex' ? x2 : mx;
          const ly = my === 'sy' ? y1 : my === 'ey' ? y2 : my;
          pts.push([lx, ly]);
        });
        pts.push([x2, y2]);
        d = `M ${pts[0][0]} ${pts[0][1]} ` + pts.slice(1).map(([px, py]) => `L ${px} ${py}`).join(' ');
      } else if (Math.abs(x1 - x2) < 1 || Math.abs(y1 - y2) < 1) {
        d = `M ${x1} ${y1} L ${x2} ${y2}`;
      } else if (f.hv) {
        d = `M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2}`;
      } else {
        d = `M ${x1} ${y1} L ${x1} ${y2} L ${x2} ${y2}`;
      }
    }
    s += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${f.obj ? '1.55' : '1.75'}" ${dash} ${mEnd}/>`;
    if (f.label) flowLabels.push({ x: f.lx, y: f.ly, text: f.label, color: f.obj ? '#14532D' : MAROON });
  });

  Object.values(nodeMap).forEach((n) => {
    if (n.type === 'start') s += startNode(n.x, n.y);
    else if (n.type === 'end') s += endNode(n.x, n.y);
    else if (n.type === 'dec') s += decNode(n.x, n.y, n.rx || 30, n.ry || 19, n.label || '', n.ls || 12, n.lpos || 'top');
    else s += actNode(n.x, n.y, n.nw, n.nh, n.label, n.fs || 12.6);
  });
  Object.values(entMap).forEach((e) => {
    s += entityRect(e.x, e.y, e.ew, e.eh, e.label, e.fs || 12.2);
  });
  flowLabels.forEach((fl) => {
    s += labelTag(fl.x, fl.y, fl.text, fl.color, '#FFFFFF', 11.4);
  });

  return wrapSvg(w, h, s);
}

// ============================================================================
// SEQUENCE DIAGRAM BUILDER (supports phaseDividers for sequential stages,
// altFragments ONLY for mutually exclusive branches!)
// ============================================================================
function buildSequenceDiagram(columns, messages, altFragments = [], width = 1600, continuousCols = null, phaseDividers = []) {
  return buildSequenceDiagramVP(columns, messages, altFragments, width, continuousCols, phaseDividers);
}
function _buildSequenceDiagramLegacy(columns, messages, altFragments = [], width = 1600, continuousCols = null, phaseDividers = []) {
  const padX = 24;
  const padTop = 22;
  const padBot = 24;
  const colW = (width - padX * 2) / columns.length;
  const tierY = padTop;
  const tierH = 34;
  const iconY = tierY + tierH;
  const iconH = 84;
  const lifeStartY = iconY + iconH + 8;
  const stepH = 44;
  const frags = Array.isArray(altFragments) ? altFragments : (altFragments ? [altFragments] : []);
  const phases = Array.isArray(phaseDividers) ? phaseDividers : [];

  const rowY = [];
  let curY = lifeStartY + 34;
  for (let i = 0; i < messages.length; i++) {
    let extra = 0;
    frags.forEach((alt) => {
      if (alt.rowStart === i) extra += 34;
      if (alt.guard2 && alt.rowMid === i) extra += 36;
    });
    phases.forEach((ph) => {
      if (ph.beforeRow === i) extra += 42;
    });
    if (i > 0) curY += stepH;
    curY += extra;
    rowY.push(curY);
  }
  const bodyEndY = (rowY.length ? rowY[rowY.length - 1] : lifeStartY + 40) + 40;
  const bodyH = bodyEndY - lifeStartY;
  const totalH = bodyEndY + padBot;

  const TIER_META = {
    actor:    { title: 'TÁC NHÂN',        bg: '#F3F4F6', color: '#1F2937' },
    boundary: { title: 'TẦNG GIAO DIỆN',  bg: '#EDF2F7', color: '#1E3A5F' },
    control:  { title: 'TẦNG NGHIỆP VỤ',  bg: '#FDF6E3', color: '#78350F' },
    entity:   { title: 'TẦNG DỮ LIỆU',    bg: '#EEF6F0', color: '#14532D' },
  };

  let s = '';
  const groups = [];
  columns.forEach((c, idx) => {
    const last = groups[groups.length - 1];
    if (last && last.type === c.type) last.end = idx;
    else groups.push({ type: c.type, start: idx, end: idx });
  });
  groups.forEach((g) => {
    const gx = padX + g.start * colW;
    const gw = (g.end - g.start + 1) * colW;
    const meta = TIER_META[g.type];
    s += `<rect x="${gx}" y="${tierY}" width="${gw}" height="${tierH}" fill="${meta.bg}" stroke="${MAROON}" stroke-width="1.5"/>`;
    s += `<text x="${gx + gw / 2}" y="${tierY + tierH / 2 + 1}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="bold" fill="${meta.color}">${esc(meta.title)}</text>`;
    s += `<line x1="${gx}" y1="${tierY}" x2="${gx}" y2="${lifeStartY + bodyH}" stroke="#94A3B8" stroke-width="1.25"/>`;
  });

  const centers = [];
  columns.forEach((col, i) => {
    const lx = padX + i * colW;
    const cx = lx + colW / 2;
    centers.push(cx);
    s += `<rect x="${lx}" y="${iconY}" width="${colW}" height="${iconH}" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1"/>`;
    s += robIcon(col.type, cx, iconY + 30);
    s += `<text x="${cx}" y="${iconY + 67}" text-anchor="middle" dominant-baseline="middle" font-size="12.0" font-weight="bold" fill="${MAROON}" text-decoration="underline">${esc(col.label)}</text>`;
    s += `<line x1="${cx}" y1="${lifeStartY}" x2="${cx}" y2="${lifeStartY + bodyH}" stroke="#64748B" stroke-width="1.2" stroke-dasharray="6,5"/>`;
  });

  // Sequential phase dividers (clean horizontal banners, NOT alt!)
  phases.forEach((ph) => {
    const py = rowY[ph.beforeRow] - 32;
    s += `<line x1="${padX + 4}" y1="${py - 10}" x2="${width - padX - 4}" y2="${py - 10}" stroke="#1E3A5F" stroke-width="1.35" stroke-dasharray="8,5"/>`;
    const bw = Math.max(220, ph.label.length * 7.2 + 28);
    s += `<rect x="${padX + 12}" y="${py - 22}" width="${bw}" height="24" rx="4" fill="#EFF6FF" stroke="#1E3A5F" stroke-width="1.2"/>`;
    s += `<text x="${padX + 24}" y="${py - 9.5}" dominant-baseline="middle" font-size="12.2" font-weight="bold" fill="#1E3A5F">${esc(ph.label)}</text>`;
  });

  // Combined fragments: alt (mutually exclusive) or opt (optional single guard)
  frags.forEach((alt) => {
    const isOpt = alt.kind === 'opt' || !alt.guard2;
    const fx = padX + alt.colStart * colW + 8;
    const fx2 = padX + (alt.colEnd + 1) * colW - 8;
    const fy1 = rowY[alt.rowStart] - 48;
    const fyMid = (!isOpt && alt.guard2) ? rowY[alt.rowMid] - 48 : 0;
    const endIdx = Math.min(alt.rowEnd, messages.length);
    const fy2 = (endIdx < messages.length ? rowY[endIdx] - 26 : rowY[messages.length - 1] + 22);
    const borderCol = isOpt ? '#0F766E' : '#1E3A5F';
    const tagBg = isOpt ? '#ECFDF5' : '#EDF2F7';
    s += `<rect x="${fx}" y="${fy1}" width="${fx2 - fx}" height="${fy2 - fy1}" fill="#FAF8F5" fill-opacity="0.45" stroke="${borderCol}" stroke-width="1.65"/>`;
    s += `<polygon points="${fx},${fy1} ${fx + 48},${fy1} ${fx + 48},${fy1 + 16} ${fx + 38},${fy1 + 23} ${fx},${fy1 + 23}" fill="${tagBg}" stroke="${borderCol}" stroke-width="1.4"/>`;
    s += `<text x="${fx + 21}" y="${fy1 + 12.5}" text-anchor="middle" dominant-baseline="middle" font-size="12.2" font-weight="bold" fill="${borderCol}">${isOpt ? 'opt' : 'alt'}</text>`;
    const gw1 = Math.max(120, alt.guard1.length * 6.9 + 26);
    s += `<rect x="${fx + 54}" y="${fy1 + 2}" width="${gw1}" height="20" rx="3" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.9"/>`;
    s += `<text x="${fx + 63}" y="${fy1 + 12.5}" dominant-baseline="middle" font-size="11.4" font-weight="bold" fill="${isOpt ? '#065F46' : '#991B1B'}">[${esc(alt.guard1)}]</text>`;
    if (!isOpt && alt.guard2) {
      s += `<line x1="${fx}" y1="${fyMid}" x2="${fx2}" y2="${fyMid}" stroke="#1E3A5F" stroke-width="1.35" stroke-dasharray="6,4"/>`;
      const gw2 = Math.max(120, alt.guard2.length * 6.9 + 26);
      s += `<rect x="${fx + 10}" y="${fyMid + 2}" width="${gw2}" height="20" rx="3" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.9"/>`;
      s += `<text x="${fx + 19}" y="${fyMid + 12.5}" dominant-baseline="middle" font-size="11.4" font-weight="bold" fill="#14532D">[${esc(alt.guard2)}]</text>`;
    }
  });

  const bars = {};
  const addBar = (col, y1, y2) => {
    if (!bars[col]) bars[col] = [];
    bars[col].push([y1, y2]);
  };
  if (continuousCols) {
    Object.entries(continuousCols).forEach(([col, spans]) => {
      spans.forEach(([r1, r2]) => addBar(Number(col), rowY[r1] - 6, rowY[r2] + 10));
    });
  } else {
    columns.forEach((col, ci) => {
      if (col.type === 'control') {
        let start = null, last = null;
        messages.forEach((m, idx) => {
          if (m.to === ci || m.from === ci) { if (start === null) start = idx; last = idx; }
        });
        if (start !== null) addBar(ci, rowY[start] - 6, rowY[last] + 10);
      }
    });
  }

  messages.forEach((m, idx) => {
    const y = rowY[idx];
    const ensureShort = (colIdx, y1, y2) => {
      if (columns[colIdx].type === 'control') return;
      if (continuousCols && continuousCols[colIdx]) return;
      if (!bars[colIdx]) bars[colIdx] = [];
      const arr = bars[colIdx];
      const prev = arr[arr.length - 1];
      if (prev && y1 <= prev[1] + 6) prev[1] = Math.max(prev[1], y2);
      else if (prev && m.ret && y1 - prev[1] <= stepH + 10) prev[1] = Math.max(prev[1], y2);
      else arr.push([y1, y2]);
    };
    if (m.from === m.to) ensureShort(m.from, y - 6, y + 18);
    else { ensureShort(m.from, y - 6, y + 10); ensureShort(m.to, y - 4, y + 14); }
  });

  Object.entries(bars).forEach(([ci, list]) => {
    const cx = centers[Number(ci)];
    list.forEach(([y1, y2]) => {
      s += `<rect x="${cx - 6.5}" y="${y1}" width="13" height="${Math.max(18, y2 - y1)}" fill="#FFFFFF" stroke="${MAROON}" stroke-width="1.4"/>`;
    });
  });

  messages.forEach((m, idx) => {
    const y = rowY[idx];
    const x1 = centers[m.from];
    const x2 = centers[m.to];
    const dash = m.ret ? 'stroke-dasharray="6,4"' : '';
    const marker = m.ret ? 'marker-end="url(#arrOpenGray)"' : 'marker-end="url(#arrOpen)"';
    const stroke = m.ret ? '#475569' : MAROON;
    if (m.from === m.to) {
      s += `<path d="M ${x1 + 6.5} ${y - 6} L ${x1 + 54} ${y - 6} L ${x1 + 54} ${y + 13} L ${x1 + 8.5} ${y + 13}" fill="none" stroke="${stroke}" stroke-width="1.6" ${marker}/>`;
      s += `<text x="${x1 + 60}" y="${y + 4}" dominant-baseline="middle" font-size="11.8" font-weight="bold" fill="${DARK_TEXT}">${esc(m.text)}</text>`;
    } else {
      const startX = x2 > x1 ? x1 + 6.5 : x1 - 6.5;
      const endX = x2 > x1 ? x2 - 7.5 : x2 + 7.5;
      s += `<line x1="${startX}" y1="${y}" x2="${endX}" y2="${y}" stroke="${stroke}" stroke-width="1.6" ${dash} ${marker}/>`;
      const tx = (x1 + x2) / 2;
      const lw = Math.min(Math.max(88, m.text.length * 6.5 + 14), Math.abs(x2 - x1) + 190);
      s += `<rect x="${tx - lw / 2}" y="${y - 20}" width="${lw}" height="17" rx="2" fill="#FFFFFF" opacity="0.96"/>`;
      s += `<text x="${tx}" y="${y - 11}" text-anchor="middle" dominant-baseline="middle" font-size="11.8" font-weight="${m.ret ? 'normal' : 'bold'}" fill="${m.ret ? '#475569' : DARK_TEXT}">${esc(m.text)}</text>`;
    }
  });

  // Draw messages first, then redraw fragment & phase headers on top? No: draw bars, messages, then labels
  // Sequential phase dividers drawn after lines so label text is never struck through
  const drawPhaseLabels = () => phases.map((ph) => {
    const py = rowY[ph.beforeRow] - 32;
    const bw = Math.max(220, ph.label.length * 6.9 + 28);
    return `<rect x="${padX + 12}" y="${py - 22}" width="${bw}" height="24" rx="4" fill="#EFF6FF" stroke="#1E3A5F" stroke-width="1.2"/>`
         + `<text x="${padX + 24}" y="${py - 9.5}" dominant-baseline="middle" font-size="12.0" font-weight="bold" fill="#1E3A5F">${esc(ph.label)}</text>`;
  }).join('');
  const drawFragLabels = () => frags.map((alt) => {
    const isOpt = alt.kind === 'opt' || !alt.guard2;
    const fx = padX + alt.colStart * colW + 8;
    const fy1 = rowY[alt.rowStart] - 48;
    const fyMid = (!isOpt && alt.guard2) ? rowY[alt.rowMid] - 48 : 0;
    const borderCol = isOpt ? '#0F766E' : '#1E3A5F';
    const tagBg = isOpt ? '#ECFDF5' : '#EDF2F7';
    const gw1 = Math.max(120, alt.guard1.length * 6.9 + 26);
    let o = `<polygon points="${fx},${fy1} ${fx + 48},${fy1} ${fx + 48},${fy1 + 16} ${fx + 38},${fy1 + 23} ${fx},${fy1 + 23}" fill="${tagBg}" stroke="${borderCol}" stroke-width="1.4"/>`
          + `<text x="${fx + 21}" y="${fy1 + 12.5}" text-anchor="middle" dominant-baseline="middle" font-size="12.2" font-weight="bold" fill="${borderCol}">${isOpt ? 'opt' : 'alt'}</text>`
          + `<rect x="${fx + 54}" y="${fy1 + 2}" width="${gw1}" height="20" rx="3" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.9"/>`
          + `<text x="${fx + 63}" y="${fy1 + 12.5}" dominant-baseline="middle" font-size="11.4" font-weight="bold" fill="${isOpt ? '#065F46' : '#991B1B'}">[${esc(alt.guard1)}]</text>`;
    if (!isOpt && alt.guard2) {
      const gw2 = Math.max(120, alt.guard2.length * 6.9 + 26);
      o += `<rect x="${fx + 10}" y="${fyMid + 2}" width="${gw2}" height="20" rx="3" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.9"/>`
         + `<text x="${fx + 19}" y="${fyMid + 12.5}" dominant-baseline="middle" font-size="11.4" font-weight="bold" fill="#14532D">[${esc(alt.guard2)}]</text>`;
    }
    return o;
  }).join('');

  s += drawPhaseLabels() + drawFragLabels();
  s += `<rect x="${padX}" y="${tierY}" width="${width - padX * 2}" height="${lifeStartY + bodyH - tierY}" fill="none" stroke="${MAROON}" stroke-width="2"/>`;
  return wrapSvg(width, totalH, s);
}

// ============================================================================
// 3-LAYER CLASS DIAGRAM BUILDER (auto-sized widths so ZERO text overflow!)
// ============================================================================
function estTextW(lines, fs = 11.4) {
  let maxLen = 10;
  for (const l of lines) if (String(l).length > maxLen) maxLen = String(l).length;
  return Math.ceil(maxLen * fs * 0.62) + 26;
}

function class3Layer(ui, biz, dbs, extraUI = null) {
  const fontSizeDB = 11.0;
  const uis = Array.isArray(ui) ? ui : [ui];
  const bizs = Array.isArray(biz) ? biz : [biz];
  const gap = 16;
  const uiGap = 24;
  const bizGap = 32;
  const sidePad = 24;
  const padTop = 26;
  const padBot = 26;

  const uiWidths = uis.map((u) => Math.max(300, estTextW([u.name, ...(u.controls || []), ...(u.methods || [])], 11.6) + 18));
  const extraW = extraUI ? Math.max(290, estTextW([extraUI.name, ...(extraUI.controls || []), ...(extraUI.methods || [])], 11.6) + 18) : 0;
  const bizWidths = bizs.map((b) => Math.max(400, estTextW([b.name, ...(b.attrs || []), ...(b.methods || [])], 11.6)));
  const dbWidths = dbs.map((d) => Math.max(180, estTextW([d.name, ...(d.attrs || []), ...d.methods], fontSizeDB - 0.5)));

  const totalUiW = uiWidths.reduce((a, b) => a + b, 0) + Math.max(0, uis.length - 1) * uiGap + (extraUI ? 64 + extraW : 0);
  const totalBizW = bizWidths.reduce((a, b) => a + b, 0) + Math.max(0, bizs.length - 1) * bizGap;
  const totalDbW = dbWidths.reduce((a, b) => a + b, 0) + Math.max(0, dbs.length - 1) * gap;
  const w = Math.max(1220, totalUiW, totalBizW, totalDbW) + sidePad * 2;

  let s = '';
  let uiCurX = Math.floor((w - totalUiW) / 2);
  const cUIs = uis.map((u, i) => {
    const box = classBox(uiCurX, padTop, uiWidths[i], u.name, u.controls || [], u.methods || [], u.stereotype || '', 'boundary', 11.8);
    uiCurX += uiWidths[i] + uiGap;
    return box;
  });
  let cExtra = null;
  if (extraUI) {
    const exX = uiCurX - uiGap + 64;
    cExtra = classBox(exX, padTop + 18, extraW, extraUI.name, extraUI.controls || [], extraUI.methods || [], '', 'boundary', 11.8);
  }
  const uiBottom = Math.max(...cUIs.map((c) => c.bottom), cExtra ? cExtra.bottom : 0);
  const bizY = uiBottom + 56;

  let bizCurX = Math.floor((w - totalBizW) / 2);
  const cBizs = bizs.map((b, i) => {
    const box = classBox(bizCurX, bizY, bizWidths[i], b.name, b.attrs || [], b.methods || [], b.stereotype || '', '', 11.8);
    bizCurX += bizWidths[i] + bizGap;
    return box;
  });
  const bizBottom = Math.max(...cBizs.map((c) => c.bottom));
  const dbY = bizBottom + 60;

  let dbCurX = Math.floor((w - totalDbW) / 2);
  const cDBs = dbs.map((d, i) => {
    const box = classBox(dbCurX, dbY, dbWidths[i], d.name, d.attrs || [], d.methods, d.stereotype || '', '', fontSizeDB);
    dbCurX += dbWidths[i] + gap;
    return box;
  });
  const totalH = Math.max(...cDBs.map((c) => c.bottom)) + padBot;

  // UI -> extraUI (dashed call)
  if (cExtra) {
    const lastUI = cUIs[cUIs.length - 1];
    const ly = padTop + 48;
    s += `<line x1="${lastUI.right}" y1="${ly}" x2="${cExtra.x}" y2="${ly}" stroke="${MAROON}" stroke-width="1.5" stroke-dasharray="6,4" marker-end="url(#arrOpen)"/>`;
    s += labelTag((lastUI.right + cExtra.x) / 2, ly - 15, 'gọi', MAROON, '#FFFFFF', 11.6);
  }

  // UIs -> Biz bus
  const uiBusY = uiBottom + 28;
  cUIs.forEach((u) => {
    s += `<line x1="${u.cx}" y1="${u.bottom}" x2="${u.cx}" y2="${uiBusY}" stroke="${MAROON}" stroke-width="1.6" marker-start="url(#diamondOpen)"/>`;
  });
  const allTopXs = [...cUIs.map((u) => u.cx), ...cBizs.map((b) => b.cx)];
  if (allTopXs.length > 1) {
    s += `<line x1="${Math.min(...allTopXs)}" y1="${uiBusY}" x2="${Math.max(...allTopXs)}" y2="${uiBusY}" stroke="${MAROON}" stroke-width="1.6"/>`;
  }
  cBizs.forEach((b) => {
    s += `<line x1="${b.cx}" y1="${uiBusY}" x2="${b.cx}" y2="${bizY}" stroke="${MAROON}" stroke-width="1.6"/>`;
  });

  // Bizs -> DB bus
  const dbBusY = dbY - 30;
  cBizs.forEach((b) => {
    s += `<line x1="${b.cx}" y1="${b.bottom}" x2="${b.cx}" y2="${dbBusY}" stroke="${MAROON}" stroke-width="1.6" marker-start="url(#diamondOpen)"/>`;
  });
  const allBotXs = [...cBizs.map((b) => b.cx), ...cDBs.map((d) => d.cx)];
  if (allBotXs.length > 1) {
    s += `<line x1="${Math.min(...allBotXs)}" y1="${dbBusY}" x2="${Math.max(...allBotXs)}" y2="${dbBusY}" stroke="${MAROON}" stroke-width="1.6"/>`;
  }
  cDBs.forEach((db) => {
    s += `<line x1="${db.cx}" y1="${dbBusY}" x2="${db.cx}" y2="${dbY}" stroke="${MAROON}" stroke-width="1.6"/>`;
  });

  s += cUIs.map((c) => c.svg).join('') + (cExtra ? cExtra.svg : '') + cBizs.map((c) => c.svg).join('') + cDBs.map((c) => c.svg).join('');
  return wrapSvg(w, totalH, s);
}

const diagrams = {};

// ============================================================================
// HÌNH 1.1: CƠ CẤU TỔ CHỨC NHÀ TRỌ X
// ============================================================================
diagrams['Hinh_1_1_CoCauToChuc'] = wrapSvg(1040, 466, `
  <rect x="24" y="20" width="992" height="426" rx="10" fill="#FAFCFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="520" y="54" text-anchor="middle" font-size="18" font-weight="bold" fill="#0F172A">CƠ CẤU TỔ CHỨC VẬN HÀNH NHÀ TRỌ X</text>
  <line x1="520" y1="214" x2="520" y2="250" stroke="${MAROON}" stroke-width="2.2"/>
  <line x1="280" y1="250" x2="760" y2="250" stroke="${MAROON}" stroke-width="2.2"/>
  <line x1="280" y1="250" x2="280" y2="278" stroke="${MAROON}" stroke-width="2.2" marker-end="url(#arrOpen)"/>
  <line x1="760" y1="250" x2="760" y2="278" stroke="${MAROON}" stroke-width="2.2" marker-end="url(#arrOpen)"/>
  <rect x="220" y="82" width="600" height="132" rx="8" fill="#FFF4B8" stroke="${MAROON}" stroke-width="2.1"/>
  <text x="520" y="110" text-anchor="middle" font-size="17" font-weight="bold" fill="${DARK_TEXT}">CHỦ TRỌ</text>
  <text x="520" y="136" text-anchor="middle" font-size="13.2" fill="#1E293B">Quản lý chung, danh mục phòng &amp; bảng giá dịch vụ, phân quyền nhân sự,</text>
  <text x="520" y="158" text-anchor="middle" font-size="13.2" fill="#1E293B">đóng dấu/lập, gia hạn &amp; thanh lý hợp đồng, hủy hóa đơn lập sai (DA_HUY),</text>
  <text x="520" y="180" text-anchor="middle" font-size="13.2" fill="#1E293B">duyệt chi phí bảo trì, trả lương nhân viên &amp; giám sát thu chi / lợi nhuận ròng</text>
  <rect x="52" y="282" width="456" height="140" rx="8" fill="${CREAM}" stroke="${MAROON}" stroke-width="2"/>
  <text x="280" y="310" text-anchor="middle" font-size="16" font-weight="bold" fill="${DARK_TEXT}">NHÂN VIÊN VẬN HÀNH</text>
  <text x="280" y="335" text-anchor="middle" font-size="12.6" fill="#1E293B">Quản lý theo tầng được phân công (tầng 1–4): dẫn khách xem &amp;</text>
  <text x="280" y="356" text-anchor="middle" font-size="12.6" fill="#1E293B">xác nhận chốt phòng, kiểm tra vệ sinh mở lại phòng trống,</text>
  <text x="280" y="377" text-anchor="middle" font-size="12.6" fill="#1E293B">chốt điện nước, thu ngân Online/Tiền mặt, nhắc đóng tiền,</text>
  <text x="280" y="398" text-anchor="middle" font-size="12.6" fill="#1E293B">điều phối &amp; duyệt hoàn thành bảo trì, thực hiện việc được giao</text>
  <rect x="556" y="282" width="408" height="140" rx="8" fill="${CREAM}" stroke="${MAROON}" stroke-width="2"/>
  <text x="760" y="310" text-anchor="middle" font-size="16" font-weight="bold" fill="${DARK_TEXT}">KỸ THUẬT VIÊN BẢO TRÌ</text>
  <text x="760" y="340" text-anchor="middle" font-size="13.0" fill="#1E293B">Nhận phân công phiếu sự cố, khảo sát thực tế tại phòng,</text>
  <text x="760" y="364" text-anchor="middle" font-size="13.0" fill="#1E293B">lập báo giá vật tư đề xuất bên chịu phí,</text>
  <text x="760" y="388" text-anchor="middle" font-size="13.0" fill="#1E293B">tiến hành sửa chữa &amp; bàn giao hình ảnh hoàn thành</text>
`);

// ============================================================================
// HÌNH 2.1: SƠ ĐỒ USE-CASE NGHIỆP VỤ (Chuẩn Business Actor / Worker / BUC)
// ============================================================================
function bizWorker(x, y, label) {
  return `<g>
    <circle cx="${x}" cy="${y - 26}" r="28" fill="#C8ECFF" stroke="#1E293B" stroke-width="1.6"/>
    <path d="M ${x - 8} ${y - 54} L ${x + 2} ${y - 50} L ${x - 6} ${y - 44}" fill="none" stroke="#1E293B" stroke-width="1.4"/>
    <circle cx="${x}" cy="${y - 34}" r="7.5" fill="#C8ECFF" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="${x}" y1="${y - 26}" x2="${x}" y2="${y - 12}" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="${x - 10}" y1="${y - 20}" x2="${x + 10}" y2="${y - 20}" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="${x}" y1="${y - 12}" x2="${x - 7}" y2="${y - 4}" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="${x}" y1="${y - 12}" x2="${x + 7}" y2="${y - 4}" stroke="#1E293B" stroke-width="1.5"/>
    <text x="${x}" y="${y + 18}" text-anchor="middle" font-size="12.2" font-style="italic" fill="#334155">&lt;&lt;business worker&gt;&gt;</text>
    <text x="${x}" y="${y + 36}" text-anchor="middle" font-size="13.4" font-weight="bold" fill="#0F172A">${esc(label)}</text>
  </g>`;
}
function bizActor(x, y, label, sub = '(Business Actor)') {
  return `<g>
    <circle cx="${x}" cy="${y - 36}" r="14" fill="#C8ECFF" stroke="#1E293B" stroke-width="1.6"/>
    <line x1="${x}" y1="${y - 22}" x2="${x}" y2="${y + 6}" stroke="#1E293B" stroke-width="1.8"/>
    <line x1="${x - 20}" y1="${y - 12}" x2="${x + 20}" y2="${y - 12}" stroke="#1E293B" stroke-width="1.8"/>
    <line x1="${x}" y1="${y + 6}" x2="${x - 15}" y2="${y + 28}" stroke="#1E293B" stroke-width="1.8"/>
    <line x1="${x}" y1="${y + 6}" x2="${x + 15}" y2="${y + 28}" stroke="#1E293B" stroke-width="1.8"/>
    <text x="${x}" y="${y + 49}" text-anchor="middle" font-size="13.4" font-weight="bold" fill="#0F172A">${esc(label)}</text>
    <text x="${x}" y="${y + 67}" text-anchor="middle" font-size="12.0" fill="#334155">${esc(sub)}</text>
  </g>`;
}
function bizUC(cx, cy, rx, ry, l1, l2 = '') {
  const sx = cx + rx * 0.62;
  const ex = cx + rx * 0.88;
  return `<g>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#B8E9FB" stroke="#1E293B" stroke-width="1.7"/>
    <line x1="${sx}" y1="${cy - ry * 0.78}" x2="${cx + rx * 0.96}" y2="${cy}" stroke="#1E293B" stroke-width="1.4"/>
    <line x1="${cx + rx * 0.96}" y1="${cy}" x2="${sx}" y2="${cy + ry * 0.78}" stroke="#1E293B" stroke-width="1.4"/>
    ${l2
      ? `<text x="${cx - 6}" y="${cy - 8}" text-anchor="middle" dominant-baseline="middle" font-size="13.2" font-weight="bold" fill="#0F172A">${esc(l1)}</text>
         <text x="${cx - 6}" y="${cy + 12}" text-anchor="middle" dominant-baseline="middle" font-size="13.2" font-weight="bold" fill="#0F172A">${esc(l2)}</text>`
      : `<text x="${cx - 6}" y="${cy + 1}" text-anchor="middle" dominant-baseline="middle" font-size="13.2" font-weight="bold" fill="#0F172A">${esc(l1)}</text>`}
  </g>`;
}
diagrams['Hinh_2_1_UC_Nghiep_Vu'] = wrapSvg(1560, 880, `
  <rect x="200" y="28" width="1324" height="824" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.6" stroke-dasharray="9,6"/>
  <text x="862" y="64" text-anchor="middle" font-size="20" font-weight="bold" fill="#6B1D1D">Tổ chức: Nhà trọ X</text>

  <!-- Actors -->
  ${bizActor(96, 408, 'Người thuê trọ')}
  ${bizWorker(1390, 178, 'Nhân viên vận hành')}
  ${bizWorker(1390, 444, 'Kỹ thuật viên')}
  ${bizWorker(1390, 686, 'Chủ trọ')}

  <!-- Business Actor lines (Người thuê trọ -> 4 BUC) -->
  <line x1="126" y1="382" x2="296" y2="162" stroke="#4A1A1A" stroke-width="1.5"/>
  <line x1="126" y1="396" x2="296" y2="328" stroke="#4A1A1A" stroke-width="1.5"/>
  <line x1="126" y1="412" x2="296" y2="512" stroke="#4A1A1A" stroke-width="1.5"/>
  <line x1="126" y1="428" x2="296" y2="692" stroke="#4A1A1A" stroke-width="1.5"/>

  <!-- Nhân viên vận hành -> 6 BUC (neo bên trái vòng tròn icon) -->
  <line x1="1360" y1="146" x2="544" y2="146" stroke="#4A1A1A" stroke-width="1.45"/>
  <line x1="1360" y1="150" x2="544" y2="306" stroke="#4A1A1A" stroke-width="1.45"/>
  <line x1="1360" y1="154" x2="942" y2="318" stroke="#4A1A1A" stroke-width="1.45"/>
  <line x1="1360" y1="158" x2="544" y2="496" stroke="#4A1A1A" stroke-width="1.45"/>
  <line x1="1360" y1="162" x2="544" y2="674" stroke="#4A1A1A" stroke-width="1.35" stroke-dasharray="5,3"/>
  <line x1="1360" y1="166" x2="940" y2="670" stroke="#4A1A1A" stroke-width="1.45"/>

  <!-- Kỹ thuật viên -> Bảo trì -->
  <line x1="1360" y1="420" x2="546" y2="516" stroke="#4A1A1A" stroke-width="1.55"/>

  <!-- Chủ trọ -> đủ 6 BUC (màu xanh đậm để phân biệt rõ với NV) -->
  <path d="M 1360 634 L 1168 634 L 1168 126 L 538 126" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <path d="M 1360 644 L 1184 644 L 1184 282 L 538 282" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <path d="M 1360 652 L 1198 652 L 1198 346 L 938 346" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <line x1="1360" y1="664" x2="546" y2="532" stroke="#0F766E" stroke-width="1.5"/>
  <path d="M 1360 676 L 1110 756 L 534 756 L 534 720" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <line x1="1360" y1="690" x2="944" y2="690" stroke="#0F766E" stroke-width="1.55"/>

  <!-- <<include>> -->
  <line x1="546" y1="328" x2="682" y2="328" stroke="#1E293B" stroke-width="1.5" stroke-dasharray="7,4" marker-end="url(#arrOpenGray)"/>
  ${labelTag(614, 308, '<<include>>', '#1E293B', '#FFFFFF', 12.2, '', true)}

  <!-- 6 Business Use Cases -->
  ${bizUC(420, 148, 128, 42, 'Đăng ký xem & Thuê', 'phòng')}
  ${bizUC(420, 328, 128, 42, 'Thanh toán & Đối', 'soát công nợ')}
  ${bizUC(814, 328, 128, 42, 'Chốt điện nước &', 'Lập hóa đơn')}
  ${bizUC(420, 514, 132, 46, 'Yêu cầu bảo trì, Báo', 'giá & Nghiệm thu')}
  ${bizUC(420, 692, 132, 44, 'Trả phòng, Gia hạn &', 'Thanh lý HĐ')}
  ${bizUC(814, 692, 132, 44, 'Quản trị vận hành &', 'Giám sát')}

  <!-- Legend / note -->
  <rect x="234" y="782" width="1256" height="52" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2"/>
  <text x="862" y="803" text-anchor="middle" font-size="12.0" fill="#1E293B"><tspan font-weight="bold" fill="#0F766E">Đường xanh ngọc:</tspan> Chủ trọ tham gia cả 6 quy trình (độc quyền đóng dấu/gia hạn/thanh lý HĐ, duyệt chi phí bảo trì, hủy hóa đơn &amp; trả lương).</text>
  <text x="862" y="822" text-anchor="middle" font-size="11.8" font-style="italic" fill="#475569">Đường nét đứt từ Nhân viên vận hành đến Trả phòng: NV chỉ thực hiện khâu vệ sinh &amp; mở lại phòng trống (DANG_CHUAN_BI → TRONG) theo tầng phụ trách.</text>
`);

// ============================================================================
// HÌNH 2.2 – 2.7: 6 SƠ ĐỒ HOẠT ĐỘNG THUẦN (ĐỒNG BỘ 100% CODE THỰC TẾ)
// ============================================================================
diagrams['Hinh_2_2_Activity_DangKyThuePhong'] = wrapSvg(1040, 820, `
  ${startNode(340, 34)}
  <line x1="340" y1="46" x2="340" y2="74" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(340, 102, 440, 52, 'Khách xem phòng trống & đặt lịch xem/giữ chỗ (CHO_DUYET, 48h)', 12.6)}
  <line x1="340" y1="128" x2="340" y2="162" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(340, 186, 36, 22, 'Tự hủy / quá 48h?')}
  <line x1="376" y1="186" x2="626" y2="186" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(498, 170, '[Có / quá hạn]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(795, 186, 336, 52, 'Hủy phiếu (HUY) & mở lại phòng trống (TRONG)', 12.4)}
  <line x1="963" y1="186" x2="994" y2="186" stroke="${MAROON}" stroke-width="1.6"/>
  <path d="M 994 186 L 994 760 L 826 760" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>

  <line x1="340" y1="208" x2="340" y2="250" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(268, 228, '[Trong hạn]', '#14532D', '#FFFFFF', 12.2)}
  ${actNode(340, 276, 440, 52, 'Nhân viên tầng dẫn xem phòng & ghi nhận kết quả', 13.0)}
  <line x1="340" y1="302" x2="340" y2="338" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(340, 362, 36, 22, 'Khách chốt phòng?')}
  <line x1="376" y1="362" x2="626" y2="362" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(498, 346, '[Không chốt]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(795, 362, 336, 52, 'Từ chối (TU_CHOI) & mở lại phòng trống (TRONG)', 12.2)}
  <line x1="963" y1="362" x2="994" y2="362" stroke="${MAROON}" stroke-width="1.6"/>

  <line x1="340" y1="384" x2="340" y2="428" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(224, 406, '[KHACH_CHOT_PHONG]', '#14532D', '#FFFFFF', 11.4)}
  ${actNode(340, 456, 470, 54, 'Khách điền CCCD, địa chỉ & thời hạn thuê (CHO_CHU_DONG_DAU)', 12.2)}
  <line x1="340" y1="483" x2="340" y2="518" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(340, 546, 450, 52, 'Chủ trọ kiểm tra hồ sơ, thu cọc & đóng dấu xác nhận', 12.8)}
  <line x1="340" y1="572" x2="340" y2="606" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(340, 630, 36, 22, 'Chủ trọ duyệt?')}
  <line x1="376" y1="630" x2="626" y2="630" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(498, 614, '[Từ chối]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(795, 630, 336, 52, 'Từ chối (TU_CHOI) & mở lại phòng trống (TRONG)', 12.2)}
  <line x1="795" y1="656" x2="795" y2="744" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${endNode(810, 760)}

  <line x1="340" y1="652" x2="340" y2="694" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(270, 672, '[Đồng ý]', '#14532D', '#FFFFFF', 12.2)}
  ${actNode(340, 722, 470, 52, 'Kích hoạt HĐ (DA_DUYET / ACTIVE) & bàn giao phòng (DANG_THUE)', 12.0)}
  <line x1="340" y1="748" x2="340" y2="774" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(340, 790)}
`);

diagrams['Hinh_2_3_Activity_ChotDienNuoc'] = wrapSvg(960, 668, `
  ${startNode(310, 36)}
  <line x1="310" y1="48" x2="310" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 102, 390, 50, 'Chụp ảnh & ghi chỉ số điện nước từng phòng')}
  <line x1="310" y1="127" x2="310" y2="160" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 186, 405, 50, 'Đối chiếu chỉ số mới với kỳ trước & kiểm tra trùng kỳ', 12.8)}
  <line x1="310" y1="211" x2="310" y2="246" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(310, 270, 34, 21, 'Chỉ số hợp lệ?')}
  <line x1="344" y1="270" x2="578" y2="270" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(460, 254, '[Sai lệch / trùng kỳ]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(745, 270, 332, 56, 'Hoàn tác, xóa ảnh tạm & kiểm tra lại đồng hồ', 12.6)}
  <path d="M 745 242 L 745 102 L 508 102" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(626, 86, '[Cập nhật lại]', MAROON, '#FFFFFF', 12.4)}
  <line x1="310" y1="291" x2="310" y2="334" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(252, 312, '[Hợp lệ]', '#14532D', '#FFFFFF', 12.6)}
  ${actNode(310, 360, 420, 52, 'Tính tiền phòng, điện nước, dịch vụ & phụ phí BT', 13.0)}
  <line x1="310" y1="386" x2="310" y2="418" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 444, 390, 50, 'Lập hóa đơn tháng (CHO_THANH_TOAN)', 13.0)}
  <line x1="310" y1="469" x2="310" y2="502" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 528, 370, 50, 'Gửi thông báo hóa đơn đến người thuê trọ')}
  <line x1="310" y1="553" x2="310" y2="578" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(310, 594)}
  <rect x="44" y="618" width="872" height="36" rx="5" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.1"/>
  <text x="480" y="640" text-anchor="middle" font-size="11.6" font-style="italic" fill="#334155">Ghi chú: Ràng buộc chống trùng kỳ (uq_room_billing_month) và kiểm tra tăng đơn điệu (chk_meter_monotonic); nếu lỗi PG tự động xóa ảnh tạm MinIO.</text>
`);

diagrams['Hinh_2_4_Activity_ThanhToan'] = wrapSvg(1060, 772, `
  ${startNode(360, 32)}
  <line x1="360" y1="44" x2="360" y2="72" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 98, 410, 48, 'Thực hiện Chốt điện nước & Lập hóa đơn (CHO_THANH_TOAN)', 12.6)}
  <line x1="360" y1="122" x2="360" y2="156" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(360, 180, 36, 22, 'Quá hạn / hủy?')}

  <!-- Nhánh quá hạn / nhắc nợ & hủy hóa đơn (Chủ trọ) -->
  <line x1="396" y1="180" x2="652" y2="180" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(524, 164, '[Quá hạn]', MAROON, '#FFFFFF', 11.8)}
  ${actNode(828, 180, 350, 50, 'Đánh dấu QUA_HAN & gửi nhắc đóng tiền', 12.6)}
  <path d="M 828 205 L 828 274 L 584 274" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>

  <path d="M 324 180 L 148 180 L 148 248" fill="none" stroke="#64748B" stroke-width="1.6" marker-end="url(#arrOpenGray)"/>
  ${labelTag(226, 164, '[Lập sai - Chủ trọ]', '#475569', '#FFFFFF', 11.4)}
  ${actNode(148, 276, 240, 50, 'Hủy hóa đơn (DA_HUY)', 12.4)}
  <line x1="148" y1="301" x2="148" y2="338" stroke="#64748B" stroke-width="1.6" marker-end="url(#arrOpenGray)"/>
  ${endNode(148, 354)}

  <!-- Phương thức thanh toán -->
  <line x1="360" y1="202" x2="360" y2="250" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(396, 224, '[Đóng tiền]', '#14532D', '#FFFFFF', 11.8)}
  ${decNode(360, 274, 38, 22, 'Hình thức?', 12.0, 'top')}
  <path d="M 360 296 L 360 330" fill="none" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(452, 314, '[ONLINE: Chuyển khoản]', '#14532D', '#FFFFFF', 11.4)}
  ${actNode(360, 356, 380, 50, 'Chuyển khoản VietQR & gửi ảnh biên lai (CHO_DOI_SOAT)', 12.0)}

  <path d="M 398 274 L 610 274 L 610 356 L 696 356" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>
  ${labelTag(642, 304, '[CASH: Tiền mặt]', '#0F766E', '#FFFFFF', 11.4)}
  ${actNode(866, 356, 336, 52, 'Báo đóng tiền mặt / NV thu trực tiếp', 12.2)}
  <path d="M 866 382 L 866 440 L 552 440" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>

  <line x1="360" y1="381" x2="360" y2="414" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 440, 380, 50, 'NV / Chủ trọ đối soát thanh toán', 13.0)}
  <line x1="360" y1="465" x2="360" y2="498" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(360, 522, 34, 21, 'Xác nhận đủ?')}
  <line x1="394" y1="522" x2="646" y2="522" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(520, 506, '[Chưa khớp / thiếu]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(822, 522, 348, 52, 'Từ chối (TU_CHOI), trả về CHO_THANH_TOAN', 12.0)}
  <path d="M 822 496 L 822 466 L 560 466 L 560 356 L 552 356" fill="none" stroke="${MAROON}" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#arrOpen)"/>

  <line x1="360" y1="543" x2="360" y2="580" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(292, 560, '[DA_XAC_NHAN]', '#14532D', '#FFFFFF', 11.6)}
  ${actNode(360, 606, 380, 48, 'Gạch nợ hóa đơn (DA_THANH_TOAN)', 13.0)}
  <line x1="360" y1="630" x2="360" y2="658" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 684, 380, 48, 'Gửi xác nhận hoàn tất cho người thuê trọ', 13.0)}
  <line x1="360" y1="708" x2="360" y2="726" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(360, 738)}
`);

diagrams['Hinh_2_5_Activity_BaoTri'] = wrapSvg(1060, 840, `
  ${startNode(315, 32)}
  <line x1="315" y1="44" x2="315" y2="72" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(315, 98, 400, 48, 'Người thuê báo hỏng thiết bị kèm ảnh (MOI_TAO)', 12.6)}
  <line x1="315" y1="122" x2="315" y2="152" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(315, 178, 415, 48, 'NV tầng tiếp nhận & điều phối KTV (DA_PHAN_CONG)', 12.6)}
  <line x1="315" y1="202" x2="315" y2="234" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(315, 258, 34, 21, 'Cần thay vật tư?')}

  <line x1="349" y1="258" x2="578" y2="258" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(460, 242, '[Cần vật tư]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(752, 258, 344, 52, 'Lập báo giá vật tư (CHO_DUYET_CHI_PHI)', 12.4)}
  <line x1="752" y1="284" x2="752" y2="318" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${actNode(752, 344, 344, 50, 'Chủ trọ xem xét báo giá & chọn bên chịu phí', 12.4)}
  <line x1="752" y1="369" x2="752" y2="396" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${decNode(752, 420, 34, 21, 'Duyệt báo giá?', 12.0, 'bottom')}

  <!-- Từ chối báo giá -> kết thúc phiếu TU_CHOI (khớp PgRepositories.approveCost) -->
  <line x1="786" y1="420" x2="870" y2="420" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(832, 404, '[Từ chối]', MAROON, '#FFFFFF', 11.6)}
  ${actNode(944, 420, 148, 52, 'Đóng phiếu (TU_CHOI)', 11.6)}
  <line x1="944" y1="446" x2="944" y2="488" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${endNode(944, 504)}

  <!-- Đồng ý báo giá -> hội tụ vào sửa chữa -->
  <path d="M 718 420 L 516 420" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(618, 404, '[Đồng ý -> DANG_XU_LY]', '#14532D', '#FFFFFF', 11.4)}

  <line x1="315" y1="279" x2="315" y2="394" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(242, 336, '[Không cần]', '#14532D', '#FFFFFF', 12.0)}
  ${actNode(315, 420, 400, 48, 'KTV sửa chữa & chụp ảnh hoàn thành', 13.0)}
  <line x1="315" y1="444" x2="315" y2="474" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(315, 500, 430, 50, 'NV tầng kiểm tra ảnh & duyệt (CHO_NHAN_VIEN_DUYET)', 12.2)}
  <line x1="315" y1="525" x2="315" y2="554" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(315, 578, 34, 21, 'Đạt yêu cầu?')}
  <path d="M 349 578 L 606 578 L 606 456 L 516 456 L 516 444" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>
  ${labelTag(476, 562, '[Chưa đạt -> DANG_XU_LY]', MAROON, '#FFFFFF', 11.4)}

  <line x1="315" y1="599" x2="315" y2="628" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(258, 612, '[Đạt]', '#14532D', '#FFFFFF', 12.0)}
  ${actNode(315, 654, 415, 48, 'Người thuê kiểm tra & xác nhận nghiệm thu (HOAN_THANH)', 12.0)}
  <line x1="315" y1="678" x2="315" y2="706" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(315, 730, 34, 21, 'Bên chịu chi phí?')}

  <path d="M 281 730 L 160 730 L 160 762" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(212, 714, '[Chủ trọ chịu]', '#14532D', '#FFFFFF', 11.8)}
  ${actNode(160, 788, 280, 44, 'Chủ trọ quyết toán chi phí bảo trì', 12.8)}

  <path d="M 349 730 L 502 730 L 502 762" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(440, 714, '[Người thuê chịu]', MAROON, '#FFFFFF', 11.8)}
  ${actNode(502, 788, 344, 44, 'Cộng MAINTENANCE_FEE vào hóa đơn kỳ sau', 11.2)}

  <path d="M 160 810 L 160 826 L 298 826" fill="none" stroke="${MAROON}" stroke-width="1.7"/>
  <path d="M 502 810 L 502 826 L 332 826" fill="none" stroke="${MAROON}" stroke-width="1.7"/>
  ${endNode(315, 822)}
`);

diagrams['Hinh_2_6_Activity_TraPhong'] = wrapSvg(1060, 892, `
  ${startNode(360, 32)}
  <line x1="360" y1="44" x2="360" y2="72" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 98, 430, 48, 'Người thuê gửi yêu cầu gia hạn / trả phòng', 13.0)}
  <line x1="360" y1="122" x2="360" y2="156" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(360, 180, 34, 21, 'Loại yêu cầu?')}

  <!-- Nhánh Gia hạn có cả Đồng ý và Từ chối -->
  <line x1="394" y1="180" x2="642" y2="180" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(514, 164, '[EXTEND_REQUESTED]', '#14532D', '#FFFFFF', 11.4)}
  ${decNode(680, 180, 36, 22, 'Chủ trọ duyệt?')}
  <line x1="716" y1="180" x2="770" y2="180" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(744, 162, '[Đồng ý]', '#14532D', '#FFFFFF', 11.2)}
  ${actNode(896, 180, 248, 50, 'Gia hạn ngày kết thúc (ACTIVE)', 12.0)}
  <path d="M 680 202 L 680 264 L 770 264" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>
  ${labelTag(722, 248, '[Từ chối]', MAROON, '#FFFFFF', 11.2)}
  ${actNode(896, 264, 248, 48, 'Từ chối, giữ nguyên ACTIVE', 12.0)}
  <path d="M 1020 180 L 1040 180 L 1040 822 L 376 822" fill="none" stroke="${MAROON}" stroke-width="1.6" marker-end="url(#arrOpen)"/>
  <line x1="1020" y1="264" x2="1040" y2="264" stroke="${MAROON}" stroke-width="1.6"/>

  <!-- Nhánh Trả phòng -->
  <line x1="360" y1="201" x2="360" y2="246" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(276, 224, '[CHECKOUT_REQUESTED]', MAROON, '#FFFFFF', 11.2)}
  ${actNode(360, 272, 430, 50, 'Kiểm tra không còn hóa đơn CHO_DOI_SOAT', 12.6)}
  <line x1="360" y1="297" x2="360" y2="332" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 358, 440, 52, 'Chủ trọ kiểm kê tài sản, tính công nợ & khấu trừ*', 12.6)}
  <line x1="360" y1="384" x2="360" y2="418" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(360, 442, 34, 21, 'Tiền cọc >= Tổng chi phí?')}

  <path d="M 326 442 L 180 442 L 180 482" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(246, 426, '[Đủ cọc]', '#14532D', '#FFFFFF', 12.0)}
  ${actNode(180, 508, 300, 48, 'Khấu trừ & hoàn trả cọc dư', 12.8)}

  <path d="M 394 442 L 552 442 L 552 482" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(486, 426, '[Thiếu cọc]', MAROON, '#FFFFFF', 12.0)}
  ${actNode(552, 508, 308, 48, 'Giữ cọc & ghi nhận tenant_owe_more', 12.2)}

  <path d="M 180 532 L 180 562 L 360 562 L 360 582" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  <path d="M 552 532 L 552 562 L 360 562" fill="none" stroke="${MAROON}" stroke-width="1.7"/>

  ${actNode(360, 608, 430, 48, 'Thanh lý HĐ (TERMINATED) & thu hồi chìa khóa', 12.8)}
  <line x1="360" y1="632" x2="360" y2="660" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 686, 430, 48, 'Chuyển trạng thái phòng sang DANG_CHUAN_BI', 12.6)}
  <line x1="360" y1="710" x2="360" y2="738" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(360, 764, 450, 48, 'NV tầng vệ sinh, chụp ảnh & mở lại phòng trống (TRONG)', 12.4)}
  <line x1="360" y1="788" x2="360" y2="806" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(360, 822)}
  <text x="530" y="870" text-anchor="middle" font-size="11.4" font-style="italic" fill="#475569">*Trong ContractService, có ngưỡng duyệt khấu trừ 500.000 đ (CHECKOUT_PENDING_APPROVAL); qua API hiện tại duy nhất Chủ trọ thực hiện thanh lý.</text>
`);

diagrams['Hinh_2_7_Activity_QuanTriVanHanh'] = wrapSvg(980, 694, `
  ${startNode(330, 34)}
  <line x1="330" y1="46" x2="330" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 104, 460, 52, 'Cập nhật danh mục phòng, bảng giá dịch vụ & phân tầng NV', 13.0)}
  <line x1="330" y1="130" x2="330" y2="162" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 190, 460, 52, 'Chủ trọ lập danh sách & giao việc vận hành (CHUA_LAM)', 12.8)}
  <line x1="330" y1="216" x2="330" y2="248" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 276, 460, 54, 'NV vận hành thực hiện & cập nhật tiến độ (DANG_LAM / HOAN_THANH)', 12.2)}
  <line x1="330" y1="303" x2="330" y2="342" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(330, 366, 36, 22, 'Đạt yêu cầu?')}

  <line x1="366" y1="366" x2="600" y2="366" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(482, 350, '[Chưa đạt / trễ hạn]', MAROON, '#FFFFFF', 11.8)}
  ${actNode(772, 366, 326, 56, 'Chủ trọ yêu cầu làm lại (YEU_CAU_LAM_LAI)', 12.4)}
  <path d="M 772 338 L 772 276 L 562 276" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(668, 260, '[Thực hiện lại]', MAROON, '#FFFFFF', 11.8)}

  <line x1="330" y1="388" x2="330" y2="434" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(262, 412, '[Đạt yêu cầu]', '#14532D', '#FFFFFF', 12.0)}
  ${actNode(330, 462, 480, 52, 'Tính & thanh toán lương tháng cho nhân viên (staff_salaries)', 12.8)}
  <line x1="330" y1="488" x2="330" y2="524" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 554, 490, 52, 'Giám sát phòng chờ dọn, công nợ, thu chi & lương trên Dashboard', 12.6)}
  <line x1="330" y1="580" x2="330" y2="624" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(330, 640)}
`);

// ============================================================================
// HÌNH 2.8 – 2.13: 6 SWIMLANE (ĐỒNG BỘ VAI TRÒ & QUY TRÌNH THỰC TẾ)
// ============================================================================
diagrams['Hinh_2_8_Swimlane_DangKyThuePhong'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 1.05 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker - theo tầng)', w: 1.15 },
    { title: 'ct : Chủ trọ', sub: '(Business Worker)', w: 1.15 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.95, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 104, type: 'start' },
    { id: 'a1', lane: 0, y: 170, label: 'Xem phòng trống & đặt giữ chỗ (CHO_DUYET, 48h)', h: 56, fs: 11.8 },
    { id: 'dExp', lane: 1, y: 170, type: 'dec', label: 'Tự hủy / quá 48h?' },
    { id: 'aExp', lane: 1, y: 264, label: 'Hủy (HUY) & mở phòng TRONG', h: 48, fs: 11.6 },
    { id: 'eExp', lane: 1, y: 334, type: 'end' },
    { id: 'a2', lane: 1, y: 398, label: 'Dẫn xem phòng & ghi nhận kết quả', h: 54, fs: 11.8 },
    { id: 'dView', lane: 1, y: 482, type: 'dec', label: 'Khách chốt?' },
    { id: 'aRej1', lane: 1, y: 568, label: 'Từ chối (TU_CHOI) & mở phòng TRONG', h: 52, fs: 11.2 },
    { id: 'eRej1', lane: 1, y: 642, type: 'end' },
    { id: 'a3', lane: 0, y: 482, label: 'Điền CCCD, địa chỉ & thời hạn (CHO_CHU_DONG_DAU)', h: 58, fs: 11.4 },
    { id: 'a4', lane: 2, y: 482, label: 'Kiểm tra hồ sơ, thu cọc & đóng dấu HĐ', h: 58, fs: 11.8 },
    { id: 'dStamp', lane: 2, y: 576, type: 'dec', label: 'Chủ trọ duyệt?' },
    { id: 'aRej2', lane: 2, y: 660, label: 'Từ chối (TU_CHOI) & mở TRONG', h: 50, fs: 11.4 },
    { id: 'eRej2', lane: 2, y: 726, type: 'end' },
    { id: 'a5', lane: 2, y: 358, label: 'Kích hoạt HĐ (DA_DUYET / ACTIVE) & gán DANG_THUE', h: 56, w: 326, fs: 10.6 },
    { id: 'a6', lane: 0, y: 660, label: 'Nhận bàn giao phòng & bắt đầu thuê', h: 54, fs: 11.8 },
    { id: 'e', lane: 0, y: 734, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'dExp', fs: 'r', ts: 'l' },
    { from: 'dExp', to: 'aExp', fs: 'b', ts: 't', label: '[Có]', lx: 632, ly: 218 },
    { from: 'aExp', to: 'eExp', fs: 'b', ts: 't' },
    { from: 'dExp', to: 'a2', fs: 'r', ts: 'r', mid: [[776, 'sy'], [776, 'ey']], label: '[Còn hạn]', lx: 730, ly: 274 },
    { from: 'a2', to: 'dView', fs: 'b', ts: 't' },
    { from: 'dView', to: 'aRej1', fs: 'b', ts: 't', label: '[Không]', lx: 642, ly: 528 },
    { from: 'aRej1', to: 'eRej1', fs: 'b', ts: 't' },
    { from: 'dView', to: 'a3', fs: 'l', ts: 'r', label: '[Chốt phòng]', lx: 438, ly: 466 },
    { from: 'a3', to: 'a4', fs: 'b', ts: 'l', mid: [['sx', 540], [820, 540], [820, 'ey']] },
    { from: 'a4', to: 'dStamp', fs: 'b', ts: 't' },
    { from: 'dStamp', to: 'aRej2', fs: 'b', ts: 't', label: '[Từ chối]', lx: 1030, ly: 616 },
    { from: 'aRej2', to: 'eRej2', fs: 'b', ts: 't' },
    { from: 'dStamp', to: 'a5', fs: 'r', ts: 'r', mid: [[1174, 'sy'], [1174, 'ey']], label: '[Đồng ý]', lx: 1126, ly: 438 },
    { from: 'a5', to: 'a6', fs: 't', ts: 't', mid: [['sx', 300], [800, 300], [800, 616], ['ex', 616]] },
    { from: 'a6', to: 'e', fs: 'b', ts: 't' },
    { from: 'e1', to: 'a1', fs: 'l', ts: 't', obj: true, mid: [[1208, 130], ['ex', 130]] },
    { from: 'a2', to: 'e2', fs: 'r', ts: 'l', obj: true, mid: [[1186, 398], [1186, 260]] },
    { from: 'a5', to: 'e3', fs: 'r', ts: 'l', obj: true },
    { from: 'a5', to: 'e4', fs: 'r', ts: 'l', obj: true, mid: [[1186, 372], [1186, 514]] },
  ],
  [
    { id: 'e1', y: 150, label: ':Danh sách phòng', fs: 11.6 },
    { id: 'e2', y: 260, label: ':Phiếu giữ chỗ', fs: 11.6 },
    { id: 'e3', y: 358, label: ':Hợp đồng thuê phòng', fs: 11.4 },
    { id: 'e4', y: 514, label: ':Hồ sơ bàn giao (Mongo/MinIO)', fs: 10.6 },
  ],
  1560, 774
);

diagrams['Hinh_2_9_Swimlane_ChotDienNuoc'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 1.0 },
    { title: 'nv / ct : Nhân viên hoặc Chủ trọ', sub: '(Business Worker - theo tầng / toàn bộ)', w: 1.32 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.98, entity: true },
  ],
  [
    { id: 's', lane: 1, y: 104, type: 'start' },
    { id: 'a1', lane: 1, y: 174, label: 'Chụp ảnh & ghi chỉ số điện nước mới', h: 52 },
    { id: 'd1', lane: 1, y: 270, type: 'dec', label: 'Hợp lệ & không trùng kỳ?' },
    { id: 'a2', lane: 0, y: 270, label: 'Phối hợp kiểm tra lại đồng hồ điện nước', h: 54 },
    { id: 'a3', lane: 1, y: 382, label: 'Tính tiền phòng, điện nước, dịch vụ & phụ phí BT', h: 58 },
    { id: 'a4', lane: 1, y: 492, label: 'Phát hành hóa đơn tháng (CHO_THANH_TOAN)', h: 52 },
    { id: 'a5', lane: 0, y: 492, label: 'Nhận thông báo hóa đơn hàng tháng', h: 52 },
    { id: 'e', lane: 0, y: 576, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a2', fs: 'l', ts: 'r', label: '[Sai lệch]', lx: 500, ly: 254 },
    { from: 'a2', to: 'a1', fs: 't', ts: 'l', mid: [['sx', 'ey']], label: '[Chốt lại]', lx: 360, ly: 158 },
    { from: 'd1', to: 'a3', fs: 'b', ts: 't', label: '[Hợp lệ]', lx: 760, ly: 322 },
    { from: 'a3', to: 'a4', fs: 'b', ts: 't' },
    { from: 'a4', to: 'a5', fs: 'l', ts: 'r' },
    { from: 'a5', to: 'e', fs: 'b', ts: 't' },
    { from: 'a1', to: 'e1', fs: 'r', ts: 'l', obj: true },
    { from: 'e2', to: 'a3', fs: 'l', ts: 'r', obj: true },
    { from: 'e3', to: 'a3', fs: 'l', ts: 'r', obj: true },
    { from: 'e4', to: 'a3', fs: 'l', ts: 'r', obj: true, mid: [[980, 412], [980, 396]] },
    { from: 'a4', to: 'e5', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 174, label: ':Sổ chỉ số điện nước', fs: 11.6 },
    { id: 'e2', y: 264, label: ':Bảng giá dịch vụ', fs: 11.6 },
    { id: 'e3', y: 338, label: ':Hợp đồng thuê phòng', fs: 11.4 },
    { id: 'e4', y: 412, label: ':Phiếu bảo trì (phụ phí)', fs: 11.2 },
    { id: 'e5', y: 492, label: ':Hóa đơn tháng', fs: 11.6 },
  ],
  1420, 628
);

diagrams['Hinh_2_10_Swimlane_ThanhToan'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 1.04 },
    { title: 'nv / ct : Nhân viên hoặc Chủ trọ', sub: '(Business Worker)', w: 1.32 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.94, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 102, type: 'start' },
    { id: 'a1', lane: 0, y: 174, label: 'Chọn ONLINE (VietQR + biên lai) hoặc CASH (Tiền mặt)', h: 58, fs: 11.6 },
    { id: 'a2', lane: 1, y: 174, label: 'Kiểm tra / thu trực tiếp (confirmDirectPayment)*', h: 56, fs: 11.6 },
    { id: 'd1', lane: 1, y: 282, type: 'dec', label: 'Xác nhận đủ?' },
    { id: 'a3', lane: 0, y: 282, label: 'Gửi lại biên lai / đóng bổ sung phần thiếu', h: 54, fs: 11.8 },
    { id: 'a4', lane: 1, y: 394, label: 'Xác nhận DA_XAC_NHAN & gạch nợ DA_THANH_TOAN', h: 56, fs: 11.6 },
    { id: 'aRemind', lane: 1, y: 492, label: 'Quét QUA_HAN, nhắc nợ / Hủy HĐ sai (chỉ Chủ trọ)', h: 52, fs: 11.4 },
    { id: 'a5', lane: 0, y: 394, label: 'Nhận xác nhận hoàn tất thanh toán', h: 52, fs: 12.0 },
    { id: 'e', lane: 0, y: 484, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'r', ts: 'l' },
    { from: 'a2', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a3', fs: 'l', ts: 'r', label: '[Chưa khớp]', lx: 500, ly: 266 },
    { from: 'a3', to: 'a1', fs: 't', ts: 'b' },
    { from: 'd1', to: 'a4', fs: 'b', ts: 't', label: '[Đủ tiền]', lx: 760, ly: 336 },
    { from: 'a4', to: 'a5', fs: 'l', ts: 'r' },
    { from: 'a5', to: 'e', fs: 'b', ts: 't' },
    { from: 'e1', to: 'a2', fs: 'l', ts: 'r', obj: true },
    { from: 'a4', to: 'e2', fs: 'r', ts: 'l', obj: true },
    { from: 'aRemind', to: 'e1', fs: 'r', ts: 'l', obj: true, mid: [[1020, 492], [1020, 190]] },
  ],
  [
    { id: 'e1', y: 174, label: ':Hóa đơn tháng (invoices)', fs: 11.6 },
    { id: 'e2', y: 394, label: ':Giao dịch thanh toán (payments)', fs: 11.0 },
  ],
  1420, 560
);

diagrams['Hinh_2_11_Swimlane_BaoTri'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 0.92 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.02 },
    { title: 'ktv : Kỹ thuật viên', sub: '(Business Worker)', w: 0.98 },
    { title: 'ct : Chủ trọ', sub: '(Business Worker)', w: 0.92 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.94, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 104, type: 'start' },
    { id: 'a1', lane: 0, y: 174, label: 'Báo hỏng kèm ảnh (MOI_TAO)', h: 52, fs: 11.6 },
    { id: 'a2', lane: 1, y: 174, label: 'Tiếp nhận & giao KTV (DA_PHAN_CONG)', h: 52, fs: 11.2 },
    { id: 'a3', lane: 2, y: 174, label: 'Khảo sát sự cố tại phòng', h: 52, fs: 11.6 },
    { id: 'd1', lane: 2, y: 264, type: 'dec', label: 'Cần vật tư?' },
    { id: 'a4', lane: 2, y: 358, label: 'Báo giá vật tư (CHO_DUYET_CHI_PHI)', h: 54, fs: 11.2 },
    { id: 'a5', lane: 3, y: 358, label: 'Duyệt báo giá & chọn bên chịu phí', h: 54, fs: 11.4 },
    { id: 'dApprove', lane: 3, y: 448, type: 'dec', label: 'Duyệt giá?', lpos: 'bottom' },
    { id: 'aRej', lane: 3, y: 524, label: 'Đóng phiếu (TU_CHOI)', h: 44, fs: 11.4 },
    { id: 'eRej', lane: 3, y: 586, type: 'end' },
    { id: 'a6', lane: 2, y: 524, label: 'Sửa chữa & chụp ảnh xong', h: 52, fs: 11.6 },
    { id: 'aStaffApp', lane: 1, y: 524, label: 'Kiểm tra ảnh & duyệt (CHO_NHAN_VIEN_DUYET)', h: 58, fs: 10.8 },
    { id: 'dStaff', lane: 1, y: 616, type: 'dec', label: 'Đạt?' },
    { id: 'a7', lane: 0, y: 616, label: 'Kiểm tra & nghiệm thu (HOAN_THANH)', h: 56, fs: 11.2 },
    { id: 'a8', lane: 0, y: 704, label: 'Cộng MAINTENANCE_FEE (nếu khách chịu)', h: 52, w: 280, fs: 10.2 },
    { id: 'e', lane: 0, y: 768, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'r', ts: 'l' },
    { from: 'a2', to: 'a3', fs: 'r', ts: 'l' },
    { from: 'a3', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a4', fs: 'b', ts: 't', label: '[Có]', lx: 822, ly: 310 },
    { from: 'd1', to: 'a6', fs: 'l', ts: 't', mid: [[676, 'sy'], [676, 470], ['ex', 470]], label: '[Không]', lx: 710, ly: 376 },
    { from: 'a4', to: 'a5', fs: 'r', ts: 'l' },
    { from: 'a5', to: 'dApprove', fs: 'b', ts: 't' },
    { from: 'dApprove', to: 'aRej', fs: 'b', ts: 't', label: '[Từ chối]', lx: 1146, ly: 484 },
    { from: 'aRej', to: 'eRej', fs: 'b', ts: 't' },
    { from: 'dApprove', to: 'a6', fs: 'l', ts: 'r', mid: [[1006, 'sy'], [1006, 'ey']], label: '[Đồng ý]', lx: 1044, ly: 432 },
    { from: 'a6', to: 'aStaffApp', fs: 'l', ts: 'r' },
    { from: 'aStaffApp', to: 'dStaff', fs: 'b', ts: 't' },
    { from: 'dStaff', to: 'a6', fs: 'r', ts: 'b', mid: [['ex', 'sy']], label: '[Chưa đạt]', lx: 696, ly: 600 },
    { from: 'dStaff', to: 'a7', fs: 'l', ts: 'r', label: '[Đạt]', lx: 356, ly: 600 },
    { from: 'a7', to: 'a8', fs: 'b', ts: 't' },
    { from: 'a8', to: 'e', fs: 'b', ts: 't' },
    { from: 'a2', to: 'e1', fs: 't', ts: 'l', obj: true, mid: [['sx', 120], [1306, 120], [1306, 'ey']] },
    { from: 'a5', to: 'e2', fs: 'r', ts: 'l', obj: true },
    { from: 'a8', to: 'e3', fs: 'r', ts: 'l', obj: true, mid: [[1290, 704], [1290, 668]] },
  ],
  [
    { id: 'e1', y: 174, label: ':Phiếu bảo trì', fs: 11.8 },
    { id: 'e2', y: 358, label: ':Báo giá vật tư', fs: 11.8 },
    { id: 'e3', y: 668, label: ':Hóa đơn / Chi phí bảo trì', fs: 11.0 },
  ],
  1640, 804
);

diagrams['Hinh_2_12_Swimlane_TraPhong'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 0.96 },
    { title: 'ct : Chủ trọ', sub: '(Business Worker - độc quyền HĐ)', w: 1.44 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker - vệ sinh tầng)', w: 1.02 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.90, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 100, type: 'start' },
    { id: 'a1', lane: 0, y: 168, label: 'Gửi YC gia hạn hoặc trả phòng', h: 52, fs: 11.8 },
    { id: 'dReq', lane: 1, y: 168, type: 'dec', label: 'Loại YC?' },
    { id: 'aExtOk', lane: 1, y: 266, label: 'Duyệt gia hạn / Từ chối (ACTIVE)', h: 50, w: 236, dx: 120, fs: 11.4 },
    { id: 'eExt', lane: 1, y: 332, type: 'end', dx: 120 },
    { id: 'a2', lane: 1, y: 266, label: 'Chặn nếu còn HĐ CHO_DOI_SOAT', h: 50, w: 230, dx: -120, fs: 11.2 },
    { id: 'a3', lane: 1, y: 354, label: 'Kiểm kê, tính khấu trừ & công nợ', h: 50, w: 256, dx: -120, fs: 11.4 },
    { id: 'dDep', lane: 1, y: 440, type: 'dec', label: 'Đủ cọc?', dx: -120 },
    { id: 'aRefund', lane: 1, y: 526, label: 'Hoàn trả cọc dư', h: 46, w: 180, dx: -136, fs: 11.4 },
    { id: 'aExtra', lane: 1, y: 526, label: 'Ghi tenant_owe_more', h: 46, w: 180, dx: 104, fs: 11.2 },
    { id: 'aTerm', lane: 1, y: 608, label: 'Thanh lý HĐ (TERMINATED) → DANG_CHUAN_BI', h: 50, w: 340, fs: 11.2 },
    { id: 'a4', lane: 0, y: 608, label: 'Ký biên bản & trả chìa khóa', h: 52, fs: 11.6 },
    { id: 'a5', lane: 2, y: 608, label: 'Vệ sinh, chụp ảnh & mở TRONG', h: 52, fs: 11.4 },
    { id: 'e', lane: 2, y: 696, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'dReq', fs: 'r', ts: 'l' },
    { from: 'dReq', to: 'aExtOk', fs: 'r', ts: 't', mid: [['ex', 'sy']], label: '[Gia hạn]', lx: 734, ly: 168 },
    { from: 'aExtOk', to: 'eExt', fs: 'b', ts: 't' },
    { from: 'dReq', to: 'a2', fs: 'b', ts: 't', mid: [['sx', 216], ['ex', 216]], label: '[Trả phòng]', lx: 560, ly: 216 },
    { from: 'a2', to: 'a3', fs: 'b', ts: 't' },
    { from: 'a3', to: 'dDep', fs: 'b', ts: 't' },
    { from: 'dDep', to: 'aRefund', fs: 'b', ts: 't', mid: [['sx', 480], ['ex', 480]], label: '[Đủ cọc]', lx: 468, ly: 480 },
    { from: 'dDep', to: 'aExtra', fs: 'r', ts: 't', mid: [['ex', 'sy']], label: '[Thiếu cọc]', lx: 678, ly: 440 },
    { from: 'aRefund', to: 'aTerm', fs: 'b', ts: 't', mid: [['sx', 566], ['ex', 566]] },
    { from: 'aExtra', to: 'aTerm', fs: 'b', ts: 't', mid: [['sx', 566], ['ex', 566]] },
    { from: 'aTerm', to: 'a4', fs: 'l', ts: 'r' },
    { from: 'aTerm', to: 'a5', fs: 'r', ts: 'l' },
    { from: 'a5', to: 'e', fs: 'b', ts: 't' },
    { from: 'e1', to: 'aExtOk', fs: 'l', ts: 'r', obj: true },
    { from: 'a3', to: 'e2', fs: 'r', ts: 'l', obj: true, mid: [[1216, 354], [1216, 390]] },
    { from: 'a5', to: 'e3', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 266, label: ':Hợp đồng thuê phòng', fs: 11.4 },
    { id: 'e2', y: 390, label: ':Biên bản kiểm kê thanh lý', fs: 11.0 },
    { id: 'e3', y: 608, label: ':Danh sách phòng', fs: 11.6 },
  ],
  1560, 742
);

diagrams['Hinh_2_13_Swimlane_QuanTriVanHanh'] = buildSwimlane(
  [
    { title: 'ct : Chủ trọ', sub: '(Business Worker)', w: 1.08 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.24 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.96, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 104, type: 'start' },
    { id: 'a1', lane: 0, y: 172, label: 'Cập nhật danh mục phòng, bảng giá & phân tầng', h: 52 },
    { id: 'a2', lane: 0, y: 270, label: 'Lập & giao công việc vận hành định kỳ', h: 52 },
    { id: 'a3', lane: 1, y: 270, label: 'Thực hiện công việc & báo cáo tiến độ', h: 52 },
    { id: 'dOk', lane: 0, y: 368, type: 'dec', label: 'Đạt yêu cầu?' },
    { id: 'aRework', lane: 1, y: 368, label: 'Nhận YC làm lại & bổ sung minh chứng', h: 52 },
    { id: 'aSal', lane: 0, y: 468, label: 'Tính & thanh toán lương tháng nhân viên', h: 52 },
    { id: 'aSalNv', lane: 1, y: 468, label: 'Nhận thông báo / xem bảng lương', h: 52 },
    { id: 'a4', lane: 0, y: 564, label: 'Theo dõi phòng chờ dọn, công nợ, thu chi & lương', h: 54 },
    { id: 'e', lane: 0, y: 644, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'b', ts: 't' },
    { from: 'a2', to: 'a3', fs: 'r', ts: 'l' },
    { from: 'a3', to: 'dOk', fs: 'b', ts: 't', mid: [['sx', 320], ['ex', 320]] },
    { from: 'dOk', to: 'aRework', fs: 'r', ts: 'l', label: '[Chưa đạt]', lx: 500, ly: 352 },
    { from: 'aRework', to: 'a3', fs: 'r', ts: 'r', mid: [[948, 'sy'], [948, 'ey']] },
    { from: 'dOk', to: 'aSal', fs: 'b', ts: 't', label: '[Đạt]', lx: 210, ly: 416 },
    { from: 'aSal', to: 'aSalNv', fs: 'r', ts: 'l' },
    { from: 'aSal', to: 'a4', fs: 'b', ts: 't' },
    { from: 'a4', to: 'e', fs: 'b', ts: 't' },
    { from: 'a1', to: 'e1', fs: 'r', ts: 'l', obj: true },
    { from: 'a3', to: 'e2', fs: 'r', ts: 'l', obj: true },
    { from: 'aSalNv', to: 'e4', fs: 'r', ts: 'l', obj: true },
    { from: 'e3', to: 'a4', fs: 'l', ts: 'r', obj: true },
  ],
  [
    { id: 'e1', y: 172, label: ':Danh mục phòng & Bảng giá', fs: 11.4 },
    { id: 'e2', y: 270, label: ':Phiếu giao việc', fs: 11.6 },
    { id: 'e4', y: 468, label: ':Bảng lương (staff_salaries)', fs: 11.2 },
    { id: 'e3', y: 564, label: ':Báo cáo thu chi & Công nợ', fs: 11.4 },
  ],
  1420, 694
);

// ============================================================================
// HÌNH 2.14: SƠ ĐỒ USE-CASE HỆ THỐNG (3 cột gọn gàng, không bus rối, không extend thừa)
// ============================================================================
diagrams['Hinh_2_14_UC_He_Thong'] = wrapSvg(1680, 962, `
  <rect x="236" y="28" width="1208" height="906" rx="8" fill="#FCFDFF" stroke="${MAROON}" stroke-width="2.1"/>
  <rect x="236" y="28" width="1208" height="38" rx="8" fill="#FDF6E3" stroke="${MAROON}" stroke-width="2.1"/>
  <rect x="236" y="52" width="1208" height="14" fill="#FDF6E3"/>
  <line x1="236" y1="66" x2="1444" y2="66" stroke="${MAROON}" stroke-width="1.4"/>
  <text x="840" y="48" text-anchor="middle" dominant-baseline="middle" font-size="17" font-weight="bold" fill="${MAROON}">Hệ thống Phần mềm Quản lý Phòng trọ X</text>

  <!-- 4 ACTORS -->
  ${sysActor(110, 290, 'Người thuê trọ')}
  ${sysActor(110, 650, 'Nhân viên vận hành')}
  ${sysActor(1570, 250, 'Kỹ thuật viên')}
  ${sysActor(1570, 590, 'Chủ trọ')}

  <!-- Lines: Người thuê trọ -> UC02, UC01, UC03, UC04, UC07, UC09 -->
  <path d="M 140 258 L 194 258 L 194 118 L 692 118" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <line x1="140" y1="274" x2="292" y2="210" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="286" x2="292" y2="294" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="298" x2="292" y2="378" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="312" x2="292" y2="462" stroke="${MAROON}" stroke-width="1.5"/>
  <path d="M 140 326 L 176 326 L 176 546 L 296 546" fill="none" stroke="${MAROON}" stroke-width="1.35" stroke-dasharray="5,3"/>

  <!-- Lines: Nhân viên vận hành -> UC02, UC03, UC05, UC06, UC08, UC10, UC14, UC15 -->
  <path d="M 140 618 L 208 618 L 208 134 L 692 134" fill="none" stroke="${MAROON}" stroke-width="1.25" stroke-dasharray="4,3"/>
  <line x1="140" y1="630" x2="292" y2="562" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="642" x2="292" y2="646" stroke="${MAROON}" stroke-width="1.5" stroke-dasharray="5,3"/>
  <line x1="140" y1="654" x2="292" y2="730" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="666" x2="292" y2="812" stroke="${MAROON}" stroke-width="1.5"/>
  <!-- Direct clean fan lines from Nhân viên -> center shared UCs (UC10, UC14, UC15) -->
  <path d="M 140 626 L 642 420 L 680 420" fill="none" stroke="#1E3A5F" stroke-width="1.35"/>
  <path d="M 140 650 L 642 600 L 680 600" fill="none" stroke="#1E3A5F" stroke-width="1.35"/>
  <path d="M 140 676 L 642 742 L 680 742" fill="none" stroke="#1E3A5F" stroke-width="1.35"/>

  <!-- Lines: Kỹ thuật viên -> UC02, UC11, UC15 (chỉ /todo/today) -->
  <path d="M 1540 226 L 1476 226 L 1476 118 L 988 118" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <line x1="1540" y1="252" x2="1388" y2="278" stroke="${MAROON}" stroke-width="1.6"/>
  <path d="M 1540 278 L 1460 278 L 1460 726 L 1002 726" fill="none" stroke="#475569" stroke-width="1.3" stroke-dasharray="5,3"/>

  <!-- Lines: Chủ trọ -> UC02, UC03, UC05, UC06, UC08, UC12, UC13, UC14, UC15 (KHÔNG nối UC10) -->
  <path d="M 1540 554 L 1492 554 L 1492 134 L 988 134" fill="none" stroke="${MAROON}" stroke-width="1.25" stroke-dasharray="4,3"/>
  <line x1="1540" y1="572" x2="1388" y2="462" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="1540" y1="588" x2="1388" y2="626" stroke="${MAROON}" stroke-width="1.5"/>
  <path d="M 1540 602 L 1038 600 L 1000 600" fill="none" stroke="#0F766E" stroke-width="1.35"/>
  <path d="M 1540 618 L 1038 742 L 1000 742" fill="none" stroke="#0F766E" stroke-width="1.35"/>
  <!-- Chủ trọ -> UC03, UC05, UC06, UC08 (qua hành lang đáy sạch sẽ) -->
  <path d="M 1540 634 L 1516 634 L 1516 862 L 628 862 L 628 562 L 620 562" fill="none" stroke="#0F766E" stroke-width="1.3"/>
  <path d="M 628 646 L 620 646" fill="none" stroke="#0F766E" stroke-width="1.3"/>
  <path d="M 628 730 L 620 730" fill="none" stroke="#0F766E" stroke-width="1.3"/>
  <path d="M 628 812 L 620 812" fill="none" stroke="#0F766E" stroke-width="1.3"/>

  <!-- Center column: UC02 + shared UC10, UC14, UC15 -->
  ${suc(840, 126, 148, 34, 'UC02', 'Đăng nhập & Xác thực', 12.6)}
  ${suc(840, 420, 160, 34, 'UC10', 'Điều phối & Duyệt sửa (NV)', 11.8)}
  ${suc(840, 600, 160, 34, 'UC14', 'Giao việc & Tiến độ VH', 12.4)}
  ${suc(840, 742, 162, 34, 'UC15', 'Dashboard, 48h & Tra cứu', 12.2)}

  <!-- Left column: Tenant (4) + Staff/Landlord (4) -->
  ${suc(456, 210, 164, 33, 'UC01', 'Tìm phòng & Đặt giữ chỗ', 12.4)}
  ${suc(456, 294, 164, 33, 'UC04', 'Xem HĐ & YC gia hạn/trả', 12.4)}
  ${suc(456, 378, 164, 33, 'UC07', 'Xem hóa đơn & Nộp biên lai', 12.2)}
  ${suc(456, 462, 164, 33, 'UC09', 'Tạo phiếu & Nghiệm thu BT', 12.2)}
  ${suc(456, 562, 164, 33, 'UC03', 'Dẫn xem, Chốt & Đóng dấu HĐ', 11.8)}
  ${suc(456, 646, 164, 33, 'UC05', 'Gia hạn, Thanh lý & Sẵn sàng', 12.0)}
  ${suc(456, 730, 164, 33, 'UC06', 'Chốt điện nước & Hóa đơn', 12.2)}
  ${suc(456, 812, 164, 33, 'UC08', 'Đối soát, Nhắc nợ & Hủy HĐ', 11.8)}

  <!-- Right column: KTV (1) + Landlord (2) -->
  ${suc(1224, 278, 164, 34, 'UC11', 'Khảo sát, Báo giá & Sửa chữa', 12.0)}
  ${suc(1224, 462, 164, 34, 'UC12', 'Phê duyệt chi phí bảo trì', 12.4)}
  ${suc(1224, 626, 164, 34, 'UC13', 'Phòng, Giá, Phân tầng & Lương', 11.6)}

  <text x="840" y="896" text-anchor="middle" font-size="11.4" font-style="italic" fill="${MUTED}">Ghi chú: UC03–UC15 yêu cầu đăng nhập (UC02). Chỉ Chủ trọ đóng dấu/gia hạn/thanh lý HĐ (UC03, UC05) &amp; hủy hóa đơn (UC08). Chỉ NV tầng điều phối/duyệt BT (UC10).</text>
  <text x="840" y="916" text-anchor="middle" font-size="11.2" font-style="italic" fill="${MUTED}">Tại UC15: Kỹ thuật viên chỉ xem Cần làm hôm nay (/todo/today); Nhân viên bị ẩn doanh thu/lợi nhuận ròng &amp; chi phí lương tổng.</text>
`);

// ============================================================================
// HÌNH 2.15: SƠ ĐỒ LỚP MỨC PHÂN TÍCH (Cỡ chữ lớn, ĐỦ tên quan hệ & bản số 2 đầu, bỏ khung nét đứt thừa)
// ============================================================================
const ac = [
  classBox(32,   48,  256, 'NguoiDung', ['+ maNguoiDung', '+ hoTen', '+ soDienThoai', '+ email'], ['+ dangNhap()', '+ capNhatHoSo()'], '', '', 12.6),
  classBox(348,  48,  258, 'NguoiThueTro', ['+ soCCCD'], ['+ datGiuCho()', '+ nopBienLai()', '+ baoHongVaNghiemThu()'], '', '', 12.6),
  classBox(666,  48,  276, 'QuanLy', ['+ tangPhuTrach', '+ permissions : JSON', '+ luongCoBan'], ['+ tiepKhachChuyenHD()', '+ ghiSoThuChi()', '+ doiSoatVietQR()', '+ sapXepKTV()'], '', '', 12.2),
  classBox(1002, 48,  248, 'KyThuatVien', ['+ trangThaiHoatDong'], ['+ khaoSatSuCo()', '+ lapBaoGiaVatTu()', '+ hoanThanhSuaChua()'], '', '', 12.4),
  classBox(1310, 48,  276, 'ChuTro', ['+ vaiTro = landlord'], ['+ dongDauHopDong()', '+ giaHanThanhLyHD()', '+ duyetChiPhiBaoTri()', '+ traLuongNhanVien()'], '', '', 12.2),
  classBox(1646, 48,  244, 'LuongNhanVien', ['+ thangLuong', '+ luongCoBan, thuong', '+ khauTru, thucLinh', '+ hinhThuc, trangThai'], ['+ tinhThucLinh()', '+ xacNhanChiTra()'], '', '', 12.0),

  classBox(32,   392, 260, 'PhongTro', ['+ maPhong', '+ tenPhong', '+ tang', '+ dienTich', '+ giaThueCoBan', '+ trangThai'], ['+ capNhatTrangThai()'], '', '', 12.8),
  classBox(390,  392, 250, 'PhieuGiuCho', ['+ maPhieu', '+ tenKhach', '+ soDienThoai', '+ ngayHenXem', '+ hanGiuCho', '+ trangThai'], ['+ ghiNhanXem()', '+ duyet()'], '', '', 12.4),
  classBox(740,  392, 264, 'HopDongThue', ['+ maHopDong', '+ ngayBatDau', '+ ngayKetThuc', '+ tienCoc', '+ trangThai'], ['+ giaHan()', '+ thanhLy()'], '', '', 12.8),
  classBox(1106, 392, 256, 'BienBanKiemKe', ['+ loaiKiemKe', '+ danhSachNoiThat', '+ ghiChu', '+ anhMinhChung'], ['+ luuKiemKe()'], '', '', 12.8),
  classBox(1460, 392, 256, 'CongViecVanHanh', ['+ maCongViec', '+ tieuDe', '+ hanHoanThanh', '+ trangThai'], ['+ giaoViec()', '+ capNhatTienDo()'], '', '', 12.6),

  classBox(32,   748, 240, 'ChiSoDienNuoc', ['+ kyHoaDon', '+ dienCu, dienMoi', '+ nuocCu, nuocMoi', '+ anhDongHo'], ['+ tinhTieuThu()'], '', '', 12.4),
  classBox(362,  748, 236, 'HoaDon', ['+ maHoaDon', '+ kyHoaDon', '+ hanThanhToan', '+ tongTien', '+ trangThai'], ['+ phatHanh()'], '', '', 12.6),
  classBox(688,  748, 236, 'ChiTietHoaDon', ['+ loaiKhoanThu', '+ soLuong', '+ donGia', '+ thanhTien'], ['+ tinhThanhTien()'], '', '', 12.6),
  classBox(1012, 748, 236, 'BangGiaDichVu', ['+ maDichVu', '+ tenDichVu', '+ donViTinh', '+ donGia', '+ dangApDung'], ['+ capNhatDonGia()'], '', '', 12.4),
  classBox(1336, 748, 224, 'ThanhToan', ['+ maGiaoDich', '+ soTien', '+ hinhThuc (VietQR/Cash)', '+ anhBienLai', '+ trangThai'], ['+ xacNhanDoiSoat()'], '', '', 12.0),
  classBox(1640, 748, 248, 'PhieuBaoTri', ['+ maPhieu', '+ tieuDe', '+ moTaSuCo', '+ chiPhiDuToan', '+ benChiuPhi', '+ trangThai'], ['+ phanCong()', '+ baoGia()', '+ duyetChiPhi()', '+ nghiemThu()'], '', '', 12.0),
];

diagrams['Hinh_2_15_SoDoLop_PhanTich'] = wrapSvg(1920, 1110, `
  <!-- Inheritance hierarchy (NguoiThueTro, NhanVienVanHanh, KyThuatVien, ChuTro -> NguoiDung) -->
  <line x1="${ac[1].cx}" y1="278" x2="${ac[4].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[1].cx}" y1="${ac[1].bottom}" x2="${ac[1].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[2].cx}" y1="${ac[2].bottom}" x2="${ac[2].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[3].cx}" y1="${ac[3].bottom}" x2="${ac[3].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[4].cx}" y1="${ac[4].bottom}" x2="${ac[4].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <path d="M ${ac[1].cx} 278 L 318 278 L 318 ${ac[0].cy} L ${ac[0].right + 2} ${ac[0].cy}" fill="none" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrInherit)"/>

  <!-- ChuTro (1) -- chi trả -- (0..*) LuongNhanVien -->
  <line x1="${ac[4].right}" y1="128" x2="${ac[5].x}" y2="128" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[4].right + 6}" y="118" font-size="11.8" font-weight="bold" fill="${MAROON}">1</text>
  <text x="${ac[5].x - 24}" y="118" font-size="11.8" font-weight="bold" fill="${MAROON}">0..*</text>
  ${labelTag(1616, 148, 'chi trả', MAROON, '#FFFFFF', 11.0, '', true)}

  <!-- NhanVienVanHanh (1) -- nhận lương -- (0..*) LuongNhanVien (top rail) -->
  <path d="M ${ac[2].cx} ${ac[2].y} L ${ac[2].cx} 22 L ${ac[5].cx} 22 L ${ac[5].cx} ${ac[5].y}" fill="none" stroke="#0F766E" stroke-width="1.45"/>
  <text x="${ac[2].cx + 8}" y="38" font-size="11.8" font-weight="bold" fill="#0F766E">1</text>
  <text x="${ac[5].cx + 8}" y="38" font-size="11.8" font-weight="bold" fill="#0F766E">0..*</text>
  ${labelTag(1280, 22, 'nhận bảng lương', '#0F766E', '#FFFFFF', 11.4, '', true)}

  <!-- NguoiThueTro (0..1) -- đặt giữ chỗ -- (0..*) PhieuGiuCho -->
  <path d="M ${ac[1].cx - 60} ${ac[1].bottom} L ${ac[1].cx - 60} 336 L ${ac[7].cx - 20} 336 L ${ac[7].cx - 20} ${ac[7].y}" fill="none" stroke="#1E3A5F" stroke-width="1.5"/>
  <text x="${ac[1].cx - 90}" y="${ac[1].bottom + 18}" font-size="11.8" font-weight="bold" fill="#1E3A5F">0..1</text>
  <text x="${ac[7].cx - 12}" y="${ac[7].y - 10}" font-size="11.8" font-weight="bold" fill="#1E3A5F">0..*</text>
  ${labelTag(456, 336, 'đặt giữ chỗ', '#1E3A5F', '#FFFFFF', 11.2, '', true)}

  <!-- NguoiThueTro (1) -- ký -- (0..*) HopDongThue -->
  <path d="M ${ac[1].cx - 12} ${ac[1].bottom} L ${ac[1].cx - 12} 312 L ${ac[8].cx - 35} 312 L ${ac[8].cx - 35} ${ac[8].y}" fill="none" stroke="#1E3A5F" stroke-width="1.6"/>
  <text x="${ac[1].cx - 4}" y="${ac[1].bottom + 18}" font-size="12.2" font-weight="bold" fill="#1E3A5F">1</text>
  <text x="${ac[8].cx - 26}" y="${ac[8].y - 10}" font-size="12.2" font-weight="bold" fill="#1E3A5F">0..*</text>
  ${labelTag(650, 312, 'ký kết', '#1E3A5F', '#FFFFFF', 12.0, '', true)}

  <!-- ChuTro (1) -- giao -- (0..*) CongViecVanHanh -->
  <path d="M ${ac[4].cx + 28} ${ac[4].bottom} L ${ac[4].cx + 28} 336 L ${ac[10].cx + 30} 336 L ${ac[10].cx + 30} ${ac[10].y}" fill="none" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[4].cx + 36}" y="${ac[4].bottom + 20}" font-size="12.2" font-weight="bold" fill="${MAROON}">1</text>
  <text x="${ac[10].cx + 38}" y="${ac[10].y - 12}" font-size="12.2" font-weight="bold" fill="${MAROON}">0..*</text>
  ${labelTag(1524, 336, 'giao việc', MAROON, '#FFFFFF', 11.8, '', true)}

  <!-- NhanVienVanHanh (1) -- nhận -- (0..*) CongViecVanHanh -->
  <path d="M ${ac[2].cx + 40} ${ac[2].bottom} L ${ac[2].cx + 40} 336 L ${ac[10].cx - 58} 336 L ${ac[10].cx - 58} ${ac[10].y}" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <text x="${ac[2].cx + 48}" y="${ac[2].bottom + 18}" font-size="12.2" font-weight="bold" fill="#0F766E">1</text>
  <text x="${ac[10].cx - 88}" y="${ac[10].y - 10}" font-size="12.2" font-weight="bold" fill="#0F766E">0..*</text>
  ${labelTag(1150, 336, 'thực hiện', '#0F766E', '#FFFFFF', 11.8, '', true)}

  <!-- KyThuatVien (0..1) -- xử lý -- (0..*) PhieuBaoTri -->
  <path d="M ${ac[3].cx + 30} ${ac[3].bottom} L ${ac[3].cx + 30} 360 L 1786 360 L 1786 ${ac[16].y}" fill="none" stroke="#475569" stroke-width="1.5"/>
  <text x="${ac[3].cx + 38}" y="${ac[3].bottom + 18}" font-size="12.2" font-weight="bold" fill="#475569">0..1</text>
  <text x="1794" y="${ac[16].y - 12}" font-size="12.2" font-weight="bold" fill="#475569">0..*</text>
  ${labelTag(1340, 360, 'xử lý kỹ thuật', '#475569', '#FFFFFF', 11.8, '', true)}

  <!-- Row 2 associations -->
  <line x1="${ac[6].right}" y1="494" x2="${ac[7].x}" y2="494" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[6].right + 8}" y="484" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[7].x - 28}" y="484" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(341, 514, 'được đặt', MAROON, '#FFFFFF', 11.8, '', true)}

  <line x1="${ac[7].right}" y1="494" x2="${ac[8].x}" y2="494" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[7].right + 6}" y="484" font-size="12.2" font-weight="bold">0..1</text>
  <text x="${ac[8].x - 16}" y="484" font-size="12.2" font-weight="bold">1</text>
  ${labelTag(690, 514, 'chuyển thành', MAROON, '#FFFFFF', 11.4, '', true)}

  <line x1="${ac[8].right}" y1="494" x2="${ac[9].x}" y2="494" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[8].right + 8}" y="484" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[9].x - 28}" y="484" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(1055, 514, 'kèm theo', MAROON, '#FFFFFF', 11.6, '', true)}

  <!-- PhongTro (1) -- cho thuê -- (0..*) HopDongThue -->
  <path d="M ${ac[6].cx} ${ac[6].y} L ${ac[6].cx} 366 L ${ac[8].cx + 30} 366 L ${ac[8].cx + 30} ${ac[8].y}" fill="none" stroke="${MAROON}" stroke-width="1.55"/>
  <text x="${ac[6].cx + 8}" y="${ac[6].y - 10}" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[8].cx + 38}" y="${ac[8].y - 10}" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(510, 366, 'cho thuê theo', MAROON, '#FFFFFF', 11.8, '', true)}

  <!-- PhongTro -> ChiSoDienNuoc -->
  <line x1="${ac[11].cx}" y1="${ac[6].bottom}" x2="${ac[11].cx}" y2="${ac[11].y}" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[11].cx + 10}" y="${ac[6].bottom + 20}" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[11].cx + 10}" y="${ac[11].y - 12}" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(ac[11].cx + 50, 686, 'ghi nhận', MAROON, '#FFFFFF', 11.8, '', true)}

  <!-- HopDongThue -> HoaDon -->
  <path d="M ${ac[8].cx} ${ac[8].bottom} L ${ac[8].cx} 680 L ${ac[12].cx} 680 L ${ac[12].cx} ${ac[12].y}" fill="none" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[8].cx + 8}" y="${ac[8].bottom + 20}" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[12].cx + 8}" y="${ac[12].y - 12}" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(670, 680, 'phát sinh hóa đơn', MAROON, '#FFFFFF', 11.8, '', true)}

  <!-- PhongTro -> PhieuBaoTri -->
  <path d="M ${ac[6].right - 34} ${ac[6].bottom} L ${ac[6].right - 34} 714 L ${ac[16].cx - 35} 714 L ${ac[16].cx - 35} ${ac[16].y}" fill="none" stroke="${MAROON}" stroke-width="1.5"/>
  <text x="${ac[6].right - 26}" y="${ac[6].bottom + 20}" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[16].cx - 26}" y="${ac[16].y - 12}" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(1150, 714, 'phát sinh sự cố bảo trì', MAROON, '#FFFFFF', 11.8, '', true)}

  <!-- Row 3 associations -->
  <line x1="${ac[11].right}" y1="846" x2="${ac[12].x}" y2="846" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[11].right + 6}" y="836" font-size="11.6" font-weight="bold">0..1</text>
  <text x="${ac[12].x - 28}" y="836" font-size="11.6" font-weight="bold">0..*</text>
  ${labelTag(317, 868, 'lập', MAROON, '#FFFFFF', 11.4, '', true)}

  <line x1="${ac[12].right}" y1="846" x2="${ac[13].x}" y2="846" stroke="${MAROON}" stroke-width="1.75" marker-start="url(#diamondSolid)"/>
  <text x="${ac[12].right + 14}" y="836" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[13].x - 28}" y="836" font-size="12.2" font-weight="bold">1..*</text>
  ${labelTag(643, 868, 'bao gồm', MAROON, '#FFFFFF', 11.6, '', true)}

  <line x1="${ac[14].x}" y1="846" x2="${ac[13].right}" y2="846" stroke="${MAROON}" stroke-width="1.65" stroke-dasharray="5,3"/>
  <text x="${ac[13].right + 8}" y="836" font-size="11.6" font-weight="bold">0..*</text>
  <text x="${ac[14].x - 16}" y="836" font-size="11.6" font-weight="bold">1</text>
  ${labelTag(968, 868, 'tham chiếu giá', MAROON, '#FFFFFF', 10.6, '', true)}

  <!-- HoaDon (1) -- thanh toán -- (0..*) ThanhToan (bottom rail y=1042) -->
  <path d="M ${ac[12].cx} ${ac[12].bottom} L ${ac[12].cx} 1042 L ${ac[15].cx - 18} 1042 L ${ac[15].cx - 18} ${ac[15].bottom}" fill="none" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[12].cx + 8}" y="${ac[12].bottom + 20}" font-size="12.2" font-weight="bold">1</text>
  <text x="${ac[15].cx - 10}" y="${ac[15].bottom + 20}" font-size="12.2" font-weight="bold">0..*</text>
  ${labelTag(960, 1042, 'được thanh toán bởi', MAROON, '#FFFFFF', 12.0, '', true)}

  <!-- NguoiThueTro (1) -- thực hiện -- (0..*) ThanhToan (outer top/left/bottom rail) -->
  <path d="M ${ac[1].cx - 60} ${ac[1].y} L ${ac[1].cx - 60} 18 L 12 18 L 12 1082 L ${ac[15].cx + 24} 1082 L ${ac[15].cx + 24} ${ac[15].bottom}" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <text x="${ac[1].cx - 50}" y="36" font-size="12.0" font-weight="bold" fill="#0F766E">1</text>
  <text x="${ac[15].cx + 34}" y="${ac[15].bottom + 20}" font-size="12.0" font-weight="bold" fill="#0F766E">0..*</text>
  ${labelTag(960, 1082, 'thanh toán (Online / Tiền mặt)', '#0F766E', '#FFFFFF', 11.8, '', true)}

  <!-- ChuTro (1) -- cấu hình -- (0..*) BangGiaDichVu (outer right rail) -->
  <path d="M ${ac[4].cx - 28} ${ac[4].y} L ${ac[4].cx - 28} 34 L 1906 34 L 1906 1012 L ${ac[14].cx} 1012 L ${ac[14].cx} ${ac[14].bottom}" fill="none" stroke="#475569" stroke-width="1.4"/>
  <text x="${ac[14].cx + 10}" y="${ac[14].bottom + 20}" font-size="12.0" font-weight="bold" fill="#475569">0..*</text>
  ${labelTag(1510, 1012, 'cấu hình đơn giá', '#475569', '#FFFFFF', 11.8, '', true)}

  ${ac.map((c) => c.svg).join('')}
`);

// ============================================================================
// HÌNH 3.1 & 3.2: TÁCH MÔ HÌNH DỮ LIỆU QUAN HỆ THÀNH 2 HÌNH LỚN (CHỈ POSTGRESQL 16!)
// ============================================================================
function dbTablePG(x, y, w, name, cols) {
  const rowH = 26;
  const hdrH = 38;
  const subH = 26;
  const totalH = hdrH + subH + cols.length * rowH + 6;
  const cTag = 44;
  const cType = 160;
  const cNull = 54;
  const cNameW = w - cTag - cType - cNull;

  let s = `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${totalH}" fill="#FFFFFF" stroke="#334155" stroke-width="1.75"/>
    <rect x="${x}" y="${y}" width="${w}" height="${hdrH}" fill="#DCE6F1" stroke="#334155" stroke-width="1.75"/>
    <text x="${x + 12}" y="${y + hdrH / 2 + 1}" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">${esc(name)}</text>
    <rect x="${x}" y="${y + hdrH}" width="${w}" height="${subH}" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1"/>
    <text x="${x + cTag + 6}" y="${y + hdrH + subH / 2 + 0.5}" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="13.2" font-weight="bold" fill="#334155">Column Name</text>
    <text x="${x + cTag + cNameW + 6}" y="${y + hdrH + subH / 2 + 0.5}" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="13.2" font-weight="bold" fill="#334155">Data Type</text>
    <text x="${x + w - cNull / 2}" y="${y + hdrH + subH / 2 + 0.5}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="13.2" font-weight="bold" fill="#334155">Nulls</text>
    <line x1="${x + cTag}" y1="${y + hdrH}" x2="${x + cTag}" y2="${y + totalH}" stroke="#CBD5E1" stroke-width="1"/>
    <line x1="${x + cTag + cNameW}" y1="${y + hdrH}" x2="${x + cTag + cNameW}" y2="${y + totalH}" stroke="#CBD5E1" stroke-width="1"/>
    <line x1="${x + w - cNull}" y1="${y + hdrH}" x2="${x + w - cNull}" y2="${y + totalH}" stroke="#CBD5E1" stroke-width="1"/>`;

  cols.forEach(([tag, colName, dtype, isNull], i) => {
    const ry = y + hdrH + subH + i * rowH;
    if (i % 2 === 1) s += `<rect x="${x + 1}" y="${ry}" width="${w - 2}" height="${rowH}" fill="#F8FAFC"/>`;
    if (tag === 'PK') {
      s += `<circle cx="${x + 14}" cy="${ry + 13}" r="4.5" fill="#F59E0B" stroke="#78350F" stroke-width="1.1"/>
            <line x1="${x + 18}" y1="${ry + 13}" x2="${x + 32}" y2="${ry + 13}" stroke="#78350F" stroke-width="1.5"/>
            <line x1="${x + 27}" y1="${ry + 13}" x2="${x + 27}" y2="${ry + 18}" stroke="#78350F" stroke-width="1.4"/>
            <line x1="${x + 32}" y1="${ry + 13}" x2="${x + 32}" y2="${ry + 18}" stroke="#78350F" stroke-width="1.4"/>`;
    } else if (tag === 'FK') {
      s += `<text x="${x + cTag / 2}" y="${ry + 13.5}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#0F766E">FK</text>`;
    } else if (tag === 'UQ') {
      s += `<text x="${x + cTag / 2}" y="${ry + 13.5}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#92400E">UQ</text>`;
    }
    const fw = tag === 'PK' ? 'bold' : 'normal';
    const fi = tag === 'FK' ? 'italic' : 'normal';
    s += `<text x="${x + cTag + 6}" y="${ry + 13.5}" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="14.6" font-weight="${fw}" font-style="${fi}" fill="#0F172A">${esc(colName)}</text>`;
    s += `<text x="${x + cTag + cNameW + 6}" y="${ry + 13.5}" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="13.5" fill="#334155">${esc(dtype)}</text>`;
    const bx = x + w - cNull / 2 - 6;
    const by = ry + 7;
    s += `<rect x="${bx}" y="${by}" width="12.5" height="12.5" fill="#FFFFFF" stroke="#64748B" stroke-width="1.2"/>`;
    if (isNull) {
      s += `<path d="M ${bx + 2} ${by + 6.2} L ${bx + 5.2} ${by + 9.4} L ${bx + 10.5} ${by + 3.0}" fill="none" stroke="#0F172A" stroke-width="1.6"/>`;
    }
  });
  s += `</g>`;
  return { svg: s, h: totalH, x, y, w, right: x + w, bottom: y + totalH, cx: x + w / 2 };
}

function dbStub(x, y, w, name) {
  return {
    svg: `<g>
      <rect x="${x}" y="${y}" width="${w}" height="68" fill="#F1F5F9" stroke="#64748B" stroke-width="1.5" stroke-dasharray="5,3"/>
      <text x="${x + w / 2}" y="${y + 24}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="15.5" font-weight="bold" fill="#334155">${esc(name)} (xem Hình 3.1)</text>
      <text x="${x + w / 2}" y="${y + 49}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="13.5" fill="#475569">PK: id (SERIAL)</text>
    </g>`,
    x, y, w, h: 68, right: x + w, bottom: y + 68, cx: x + w / 2,
  };
}

// HÌNH 3.1: Phần 1 — Lưu trú, Phòng & Quản trị (7 bảng, bổ sung staff_salaries & đầy đủ cột mới)
const p1Users = dbTablePG(48, 72, 494, 'users', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'username', 'VARCHAR(60)', false], ['', 'password_hash', 'TEXT', false],
  ['', 'full_name', 'VARCHAR(120)', false], ['UQ', 'phone', 'VARCHAR(20)', true], ['', 'email', 'VARCHAR(120)', true],
  ['', 'cccd', 'TEXT', true], ['', 'role', 'VARCHAR(20)', false], ['', 'managed_floor', 'INTEGER', true],
  ['', 'permissions', 'JSONB', true], ['', 'base_salary', 'NUMERIC(12,0)', false], ['', 'is_active', 'BOOLEAN', false],
  ['', 'is_deleted', 'BOOLEAN', false], ['', 'created_at', 'TIMESTAMPTZ', false],
]);
const p1Rooms = dbTablePG(620, 72, 520, 'rooms', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'room_code', 'VARCHAR(20)', false], ['', 'room_name', 'VARCHAR(100)', false],
  ['', 'floor', 'INTEGER', false], ['', 'area_m2', 'NUMERIC(6,2)', false], ['', 'base_rent', 'NUMERIC(12,0)', false],
  ['', 'status', 'VARCHAR(20)', false], ['', 'preparing_since', 'TIMESTAMPTZ', true], ['', 'public_image_key', 'TEXT', true],
  ['', 'image_source_url', 'TEXT', true], ['', 'cleaning_evidence_key', 'TEXT', true], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);
const p1Bookings = dbTablePG(1224, 72, 504, 'bookings', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'room_id', 'INTEGER', false], ['FK', 'tenant_id', 'INTEGER', true],
  ['FK', 'assigned_staff_id', 'INTEGER', true], ['', 'guest_name', 'VARCHAR(120)', false], ['', 'guest_phone', 'VARCHAR(20)', false],
  ['', 'guest_email', 'VARCHAR(120)', true], ['', 'visit_date', 'DATE', false], ['', 'note', 'TEXT', true],
  ['', 'status', 'VARCHAR(25)', false], ['', 'viewing_note', 'TEXT', true], ['', 'viewed_at', 'TIMESTAMPTZ', true],
  ['', 'tenant_info_json', 'JSONB', true], ['', 'submitted_info_at', 'TIMESTAMPTZ', true], ['FK', 'processed_by', 'INTEGER', true],
  ['', 'expires_at', 'TIMESTAMPTZ', false], ['', 'cancel_reason', 'TEXT', true], ['', 'created_at', 'TIMESTAMPTZ', false],
]);
const p1Contracts = dbTablePG(48, 636, 540, 'contracts', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'contract_code', 'VARCHAR(30)', false], ['FK', 'room_id', 'INTEGER', false],
  ['FK', 'tenant_id', 'INTEGER', false], ['FK', 'staff_id', 'INTEGER', false], ['FK', 'booking_id', 'INTEGER', true],
  ['', 'start_date', 'DATE', false], ['', 'end_date', 'DATE', false], ['', 'monthly_rent', 'NUMERIC(12,0)', false],
  ['', 'deposit_amount', 'NUMERIC(12,0)', false], ['', 'status', 'VARCHAR(30)', false], ['', 'requested_date', 'DATE', true],
  ['', 'request_reason', 'TEXT', true], ['', 'checkin_evidence_key', 'TEXT', true], ['', 'checkout_evidence_key', 'TEXT', true],
  ['', 'damage_fee', 'NUMERIC(12,0)', false], ['', 'external_cleaning_fee', 'NUMERIC(12,0)', false],
  ['', 'unpaid_debt', 'NUMERIC(12,0)', false], ['', 'deposit_refund', 'NUMERIC(12,0)', true],
  ['', 'tenant_owe_more', 'NUMERIC(12,0)', false], ['FK', 'checkout_requested_by', 'INTEGER', true],
  ['', 'checkout_note', 'TEXT', true], ['FK', 'stamped_by', 'INTEGER', true], ['', 'stamped_at', 'TIMESTAMPTZ', true],
  ['', 'terminated_at', 'TIMESTAMPTZ', true], ['', 'created_at', 'TIMESTAMPTZ', false],
]);
const p1Prices = dbTablePG(656, 636, 480, 'service_prices', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'service_code', 'VARCHAR(30)', false], ['', 'service_name', 'VARCHAR(100)', false],
  ['', 'unit', 'VARCHAR(30)', false], ['', 'unit_price', 'NUMERIC(12,0)', false], ['', 'is_active', 'BOOLEAN', false],
  ['FK', 'updated_by', 'INTEGER', true], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);
const p1Tasks = dbTablePG(1224, 636, 504, 'staff_tasks', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'task_code', 'VARCHAR(30)', false], ['', 'title', 'VARCHAR(160)', false],
  ['', 'description', 'TEXT', true], ['FK', 'room_id', 'INTEGER', true], ['FK', 'assigned_to', 'INTEGER', false],
  ['FK', 'created_by', 'INTEGER', false], ['', 'due_date', 'DATE', false], ['', 'status', 'VARCHAR(20)', false],
  ['', 'evidence_key', 'TEXT', true], ['', 'created_at', 'TIMESTAMPTZ', false], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);
const p1Salaries = dbTablePG(656, 944, 480, 'staff_salaries', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'staff_id', 'INTEGER', false], ['', 'salary_month', 'VARCHAR(7)', false],
  ['', 'base_salary', 'NUMERIC(12,0)', false], ['', 'bonus', 'NUMERIC(12,0)', false], ['', 'deduction', 'NUMERIC(12,0)', false],
  ['', 'net_salary', 'NUMERIC(12,0)', false], ['', 'payment_method', 'VARCHAR(20)', true], ['', 'status', 'VARCHAR(20)', false],
  ['', 'note', 'TEXT', true], ['FK', 'paid_by', 'INTEGER', true], ['', 'paid_at', 'TIMESTAMPTZ', true],
  ['', 'created_at', 'TIMESTAMPTZ', false],
]);

diagrams['Hinh_3_1_MoHinhDuLieuQuanHe_Phan1'] = wrapSvg(1780, 1410, `
  <!-- Distinct FK lines -->
  <path d="M 290 72 L 290 26 L 1476 26 L 1476 72" fill="none" stroke="#334155" stroke-width="1.6" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(880, 26, 'users.id → bookings (tenant_id / assigned_staff_id / processed_by)', '#334155', '#FFFFFF', 11.4)}
  <line x1="250" y1="${p1Users.bottom}" x2="250" y2="636" stroke="#334155" stroke-width="1.7" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(172, 594, 'tenant_id / staff_id / stamped_by / checkout_req', '#334155', '#FFFFFF', 10.2)}
  <path d="M 410 ${p1Users.bottom} L 410 568 L 896 568 L 896 636" fill="none" stroke="#0F766E" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(660, 568, 'updated_by', '#0F766E', '#FFFFFF', 11.0)}
  <path d="M 520 ${p1Users.bottom} L 520 536 L 1380 536 L 1380 636" fill="none" stroke="#1E40AF" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(960, 536, 'assigned_to / created_by', '#1E40AF', '#FFFFFF', 11.0)}
  <path d="M 542 460 L 620 460 L 620 1120 L 656 1120" fill="none" stroke="#92400E" stroke-width="1.55" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(622, 916, 'staff_id', '#92400E', '#FFFFFF', 10.2)}
  <text x="622" y="932" text-anchor="middle" font-size="9.6" fill="#92400E" font-weight="bold">paid_by</text>

  <line x1="${p1Rooms.right}" y1="220" x2="${p1Bookings.x}" y2="220" stroke="#334155" stroke-width="1.7" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 760 ${p1Rooms.bottom} L 760 598 L 500 598 L 500 636" fill="none" stroke="#334155" stroke-width="1.6" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 1020 ${p1Rooms.bottom} L 1020 598 L 1280 598 L 1280 636" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 1468 ${p1Bookings.bottom} L 1468 616 L 560 616 L 560 636" fill="none" stroke="#8B1E24" stroke-width="1.5" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1020, 616, 'booking_id (0..1 – 1)', '#8B1E24', '#FFFFFF', 11.0)}

  ${[p1Users, p1Rooms, p1Bookings, p1Contracts, p1Prices, p1Tasks, p1Salaries].map((t) => t.svg).join('')}

  <rect x="1224" y="1062" width="504" height="292" rx="8" fill="#F8FAFC" stroke="#334155" stroke-width="1.6"/>
  <text x="1248" y="1102" font-family="Arial, sans-serif" font-size="14.5" font-weight="bold" fill="#0F172A">CHÚ THÍCH LƯỢC ĐỒ (PHẦN 1/2: 7 BẢNG)</text>
  <text x="1248" y="1142" font-family="Arial, sans-serif" font-size="13.2" fill="#1E293B">• PK (in đậm, chìa khóa vàng): Khóa chính SERIAL.</text>
  <text x="1248" y="1176" font-family="Arial, sans-serif" font-size="13.2" fill="#1E293B">• FK (in nghiêng): Khóa ngoại | UQ: UNIQUE.</text>
  <text x="1248" y="1210" font-family="Arial, sans-serif" font-size="13.2" fill="#1E293B">• Nulls: ☐ = NOT NULL | ☑ = cho phép NULL.</text>
  <text x="1248" y="1244" font-family="Arial, sans-serif" font-size="13.2" fill="#1E293B">• users.cccd lưu TEXT (mã hóa AES-256-GCM).</text>
  <text x="1248" y="1278" font-family="Arial, sans-serif" font-size="13.2" fill="#1E293B">• Bổ sung permissions (JSONB), image_source_url</text>
  <text x="1248" y="1304" font-family="Arial, sans-serif" font-size="13.2" fill="#1E293B">  &amp; bảng cashflow_entries (tổng 13 bảng ACID).</text>
`);

// HÌNH 3.2: Phần 2 — Điện nước, Thanh toán & Bảo trì (5 bảng + 3 stub tham chiếu)
const p2StubUsers = dbStub(48, 34, 300, 'users');
const p2StubRooms = dbStub(660, 34, 300, 'rooms');
const p2StubContracts = dbStub(1280, 34, 320, 'contracts');

const p2Readings = dbTablePG(48, 178, 490, 'utility_readings', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'room_id', 'INTEGER', false], ['FK', 'contract_id', 'INTEGER', false],
  ['', 'billing_month', 'VARCHAR(7)', false], ['', 'old_electric', 'INTEGER', false], ['', 'new_electric', 'INTEGER', false],
  ['', 'old_water', 'INTEGER', false], ['', 'new_water', 'INTEGER', false], ['', 'meter_photo_key', 'TEXT', false],
  ['FK', 'recorded_by', 'INTEGER', false], ['', 'recorded_at', 'TIMESTAMPTZ', false],
]);
const p2Invoices = dbTablePG(608, 178, 496, 'invoices', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'invoice_code', 'VARCHAR(30)', false], ['FK', 'contract_id', 'INTEGER', false],
  ['FK', 'room_id', 'INTEGER', false], ['FK', 'tenant_id', 'INTEGER', false], ['FK', 'utility_reading_id', 'INTEGER', true],
  ['', 'billing_month', 'VARCHAR(7)', false], ['', 'due_date', 'DATE', false], ['', 'total_amount', 'NUMERIC(12,0)', false],
  ['', 'status', 'VARCHAR(20)', false], ['', 'void_reason', 'TEXT', true], ['FK', 'voided_by', 'INTEGER', true],
  ['', 'voided_at', 'TIMESTAMPTZ', true], ['', 'remind_count', 'INTEGER', false], ['', 'last_reminded_at', 'TIMESTAMPTZ', true],
  ['', 'payment_method', 'VARCHAR(20)', true], ['FK', 'issued_by', 'INTEGER', false], ['', 'created_at', 'TIMESTAMPTZ', false],
  ['', 'paid_at', 'TIMESTAMPTZ', true],
]);
const p2InvItems = dbTablePG(1176, 178, 480, 'invoice_items', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'invoice_id', 'INTEGER', false], ['', 'item_type', 'VARCHAR(25)', false],
  ['', 'description', 'VARCHAR(255)', false], ['', 'quantity', 'NUMERIC(10,2)', false],
  ['', 'unit_price', 'NUMERIC(12,0)', false], ['', 'amount', 'NUMERIC(12,0)', false],
]);
const p2Payments = dbTablePG(48, 728, 500, 'payments', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'invoice_id', 'INTEGER', false], ['FK', 'tenant_id', 'INTEGER', false],
  ['', 'amount', 'NUMERIC(12,0)', false], ['', 'payment_method', 'VARCHAR(20)', false], ['', 'transaction_ref', 'VARCHAR(100)', true],
  ['', 'receipt_image_key', 'TEXT', true], ['', 'status', 'VARCHAR(20)', false], ['FK', 'reconciled_by', 'INTEGER', true],
  ['', 'reconcile_note', 'TEXT', true], ['', 'submitted_at', 'TIMESTAMPTZ', false], ['', 'reconciled_at', 'TIMESTAMPTZ', true],
]);
const p2Tickets = dbTablePG(1090, 560, 566, 'maintenance_tickets', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'ticket_code', 'VARCHAR(30)', false], ['FK', 'room_id', 'INTEGER', false],
  ['FK', 'contract_id', 'INTEGER', true], ['FK', 'tenant_id', 'INTEGER', false], ['FK', 'assigned_staff_id', 'INTEGER', true],
  ['FK', 'technician_id', 'INTEGER', true], ['', 'title', 'VARCHAR(160)', false], ['', 'description', 'TEXT', false],
  ['', 'priority', 'VARCHAR(20)', false], ['', 'status', 'VARCHAR(25)', false], ['', 'estimated_cost', 'NUMERIC(12,0)', false],
  ['', 'approved_cost', 'NUMERIC(12,0)', false], ['', 'cost_bearer', 'VARCHAR(20)', true], ['FK', 'billed_invoice_id', 'INTEGER', true],
  ['', 'issue_photo_key', 'TEXT', true], ['', 'completion_photo_key', 'TEXT', true], ['FK', 'approved_completion_by', 'INTEGER', true],
  ['', 'approved_completion_note', 'TEXT', true], ['', 'completed_at', 'TIMESTAMPTZ', true], ['', 'confirmed_at', 'TIMESTAMPTZ', true],
  ['', 'created_at', 'TIMESTAMPTZ', false], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);
const p2Cashflow = dbTablePG(576, 916, 480, 'cashflow_entries (MỚI)', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'entry_code', 'VARCHAR(30)', false], ['', 'entry_type', 'VARCHAR(10)', false],
  ['', 'category', 'VARCHAR(80)', false], ['', 'amount', 'NUMERIC(12,0)', false], ['', 'entry_date', 'DATE', false],
  ['', 'floor', 'INTEGER', true], ['', 'note', 'TEXT', true], ['FK', 'created_by', 'INTEGER', false],
  ['', 'created_at', 'TIMESTAMPTZ', false],
]);

diagrams['Hinh_3_2_MoHinhDuLieuQuanHe_Phan2'] = wrapSvg(1720, 1340, `
  <!-- Stub FK connections -->
  <line x1="198" y1="${p2StubUsers.bottom}" x2="198" y2="178" stroke="#0F766E" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(198, 138, 'recorded_by', '#0F766E', '#FFFFFF', 11.2)}
  <path d="M 300 ${p2StubUsers.bottom} L 300 124 L 680 124 L 680 178" fill="none" stroke="#0F766E" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(490, 124, 'tenant_id / issued_by / voided_by', '#0F766E', '#FFFFFF', 11.0)}
  <!-- users -> payments (outer left rail) -->
  <path d="M 48 68 L 22 68 L 22 920 L 48 920" fill="none" stroke="#0F766E" stroke-width="1.45" marker-end="url(#crowMany)"/>
  <!-- users -> maintenance_tickets (outer top-to-right rail) -->
  <path d="M 198 34 L 198 14 L 1696 14 L 1696 760 L 1656 760" fill="none" stroke="#0F766E" stroke-width="1.4" stroke-dasharray="6,4" marker-end="url(#crowMany)"/>
  ${labelTag(980, 14, 'users.id → tickets (tenant/assigned_staff/technician/approved_completion_by)', '#0F766E', '#FFFFFF', 10.6)}

  <line x1="810" y1="${p2StubRooms.bottom}" x2="810" y2="178" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(810, 144, 'room_id', '#334155', '#FFFFFF', 11.2)}
  <path d="M 730 ${p2StubRooms.bottom} L 730 152 L 400 152 L 400 178" fill="none" stroke="#334155" stroke-width="1.4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <!-- rooms -> maintenance_tickets -->
  <path d="M 960 72 L 1140 72 L 1140 560" fill="none" stroke="#334155" stroke-width="1.4" stroke-dasharray="6,4" marker-end="url(#crowMany)"/>
  ${labelTag(1140, 128, 'room_id', '#334155', '#FFFFFF', 10.4)}

  <path d="M 1340 ${p2StubContracts.bottom} L 1340 144 L 980 144 L 980 178" fill="none" stroke="#1E40AF" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1150, 144, 'contract_id', '#1E40AF', '#FFFFFF', 11.0)}
  <path d="M 1590 ${p2StubContracts.bottom} L 1590 120 L 1676 120 L 1676 610 L 1656 610" fill="none" stroke="#1E40AF" stroke-width="1.4" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>

  <!-- Core entity FK lines -->
  <line x1="${p2Readings.right}" y1="340" x2="${p2Invoices.x}" y2="340" stroke="#334155" stroke-width="1.75" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(576, 318, '1–0..1', '#334155', '#FFFFFF', 11.0)}
  <line x1="${p2Invoices.right}" y1="290" x2="${p2InvItems.x}" y2="290" stroke="#334155" stroke-width="1.75" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1140, 268, '1–1..*', '#334155', '#FFFFFF', 11.0)}
  <path d="M 740 ${p2Invoices.bottom} L 740 848 L 548 848" fill="none" stroke="#8B1E24" stroke-width="1.75" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(644, 826, 'invoice_id (1–0..*)', '#8B1E24', '#FFFFFF', 11.2)}
  <path d="M 960 ${p2Invoices.bottom} L 960 848 L 1090 848" fill="none" stroke="#475569" stroke-width="1.65" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1025, 874, 'billed_invoice_id', '#475569', '#FFFFFF', 10.6)}

  ${[p2StubUsers, p2StubRooms, p2StubContracts, p2Readings, p2Invoices, p2InvItems, p2Payments, p2Tickets, p2Cashflow].map((t) => t.svg).join('')}

  <rect x="48" y="1116" width="496" height="196" rx="8" fill="#F8FAFC" stroke="#334155" stroke-width="1.6"/>
  <text x="68" y="1152" font-family="Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#0F172A">CHÚ THÍCH (PHẦN 2/2: 6 BẢNG)</text>
  <text x="68" y="1186" font-family="Arial, sans-serif" font-size="12.2" fill="#1E293B">• Tổng 13 bảng PostgreSQL 16 (3NF).</text>
  <text x="68" y="1216" font-family="Arial, sans-serif" font-size="12.2" fill="#1E293B">• 4 bảng gắn Trigger chặn DELETE (RB4):</text>
  <text x="68" y="1240" font-family="Arial, sans-serif" font-size="11.6" fill="#991B1B">  invoices, payments, utility_readings,</text>
  <text x="68" y="1264" font-family="Arial, sans-serif" font-size="11.6" fill="#991B1B">  cashflow_entries (bất biến Thu–Chi).</text>
  <text x="68" y="1294" font-family="Arial, sans-serif" font-size="11.6" fill="#1E293B">• Hỗ trợ đối soát VietQR &amp; Tiền mặt.</text>
`);

// ============================================================================
// HÌNH 4.1: KIẾN TRÚC TỔNG THỂ HỆ THỐNG (ĐỒNG BỘ 100% CODE THỰC TẾ)
// ============================================================================
diagrams['Hinh_4_1_KienTruc_HeThong'] = wrapSvg(1280, 504, `
  <rect x="28" y="28" width="256" height="448" rx="10" fill="#EDF2F7" stroke="#1E3A5F" stroke-width="2"/>
  <text x="156" y="64" text-anchor="middle" font-size="16" font-weight="bold" fill="#1E3A5F">Tầng Trình diễn (Web)</text>
  <text x="156" y="88" text-anchor="middle" font-size="12.6" fill="#475569">HTML5 / CSS3 / JavaScript</text>
  <rect x="48" y="116" width="216" height="52" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="156" y="147" text-anchor="middle" font-size="13.4" font-weight="bold">20 Màn hình giao diện</text>
  <rect x="48" y="186" width="216" height="52" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="156" y="217" text-anchor="middle" font-size="13.2" font-weight="bold">Phân quyền động 4 vai trò</text>
  <rect x="48" y="256" width="216" height="52" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="156" y="287" text-anchor="middle" font-size="13.2" font-weight="bold">Tra cứu hồ sơ hợp nhất</text>
  <rect x="48" y="326" width="216" height="52" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="156" y="357" text-anchor="middle" font-size="12.6" font-weight="bold">Cảnh báo phòng chờ quá 48h</text>
  <text x="156" y="426" text-anchor="middle" font-size="12.4" fill="#1E3A5F" font-weight="bold">Giao thức HTTP (JWT Bearer)</text>

  <rect x="352" y="28" width="448" height="448" rx="10" fill="#F8FAFC" stroke="#334155" stroke-width="2"/>
  <text x="576" y="64" text-anchor="middle" font-size="16" font-weight="bold" fill="#0F172A">Backend API (Node.js 24 / Express)</text>
  <rect x="376" y="88" width="400" height="82" rx="6" fill="#FDF6E3" stroke="#92400E" stroke-width="1.5"/>
  <text x="576" y="114" text-anchor="middle" font-size="14" font-weight="bold" fill="#92400E">Xác thực &amp; Kiểm soát quyền (Middleware)</text>
  <text x="576" y="137" text-anchor="middle" font-size="12.2" fill="#78350F">Lớp 1: requireAuth (JWT + bcrypt) &amp; requireRole</text>
  <text x="576" y="157" text-anchor="middle" font-size="12.2" fill="#78350F">Lớp 2: Quyền sở hữu &amp; cô lập tầng (managed_floor)</text>
  <rect x="376" y="188" width="400" height="120" rx="6" fill="#FFFFFF" stroke="#475569" stroke-width="1.3"/>
  <text x="576" y="214" text-anchor="middle" font-size="14" font-weight="bold">Tầng Nghiệp vụ (6 Services)</text>
  <text x="576" y="238" text-anchor="middle" font-size="12.2">AuthService • BookingService • ContractService</text>
  <text x="576" y="259" text-anchor="middle" font-size="12.2">BillingService • MaintenanceService • DashboardService</text>
  <text x="576" y="279" text-anchor="middle" font-size="11.0" fill="#475569" font-style="italic">(Route /api/admin/* gọi trực tiếp các Repository tương ứng)</text>
  <text x="576" y="298" text-anchor="middle" font-size="11.6" fill="#8B1E24" font-weight="bold">Lỗi giao dịch PG → ROLLBACK + MinIO removeObject()</text>
  <rect x="376" y="324" width="400" height="128" rx="6" fill="#EDF2F7" stroke="#1E3A5F" stroke-width="1.3"/>
  <text x="576" y="348" text-anchor="middle" font-size="13.2" font-weight="bold" fill="#1E3A5F">Tầng Truy cập Dữ liệu (11 PG + 4 Mongo + S3)</text>
  <text x="576" y="370" text-anchor="middle" font-size="9.6">UserDB • RoomDB • BookingDB • ContractDB • ServicePriceDB • UtilityReadingDB</text>
  <text x="576" y="388" text-anchor="middle" font-size="9.6">InvoiceDB • PaymentDB • MaintenanceTicketDB • StaffTaskDB • StaffSalaryDB</text>
  <text x="576" y="408" text-anchor="middle" font-size="9.0" fill="#065F46">AuditLogMongoDB • TicketTimelineMongoDB • InspectionMongoDB • NotificationMongoDB</text>
  <text x="576" y="430" text-anchor="middle" font-size="10.4" fill="#334155" font-weight="bold">MinIOStorage • Kiểm tra magic bytes &amp; ≤5MB • HMAC 600s</text>

  <rect x="868" y="28" width="384" height="134" rx="10" fill="#EDF2F7" stroke="#1E40AF" stroke-width="2"/>
  <text x="1060" y="60" text-anchor="middle" font-size="15.5" font-weight="bold" fill="#1E3A8A">PostgreSQL 16 (Cổng 5433)</text>
  <text x="1060" y="88" text-anchor="middle" font-size="12.6" fill="#0F172A">12 bảng ACID • CHECK • Partial Unique Index</text>
  <text x="1060" y="112" text-anchor="middle" font-size="12.4" fill="#0F172A">Triggers chặn DELETE tài chính &amp; khóa role</text>
  <text x="1060" y="138" text-anchor="middle" font-size="12" fill="#1E40AF" font-weight="bold">AES-256-GCM CCCD • Chỉ lưu object_key</text>

  <rect x="868" y="184" width="384" height="134" rx="10" fill="#EEF6F0" stroke="#0F766E" stroke-width="2"/>
  <text x="1060" y="216" text-anchor="middle" font-size="15.5" font-weight="bold" fill="#065F46">MongoDB 7 (--auth, Cổng 27018)</text>
  <text x="1060" y="244" text-anchor="middle" font-size="12.6" fill="#0F172A">audit_logs (chỉ insertOne – bất biến)</text>
  <text x="1060" y="268" text-anchor="middle" font-size="12.6" fill="#0F172A">ticket_timelines (Text Index vật tư động)</text>
  <text x="1060" y="292" text-anchor="middle" font-size="12.6" fill="#0F172A">room_inspections • notifications</text>

  <rect x="868" y="340" width="384" height="134" rx="10" fill="#FDF2F2" stroke="${MAROON}" stroke-width="2"/>
  <text x="1060" y="372" text-anchor="middle" font-size="15.5" font-weight="bold" fill="${MAROON}">MinIO S3 (Cổng 9000 / 9001)</text>
  <text x="1060" y="400" text-anchor="middle" font-size="12.6" fill="#0F172A">Bucket public-rooms (công khai đọc)</text>
  <text x="1060" y="424" text-anchor="middle" font-size="12.6" fill="#0F172A">Bucket private-evidence (riêng tư)</text>
  <text x="1060" y="448" text-anchor="middle" font-size="11.6" fill="${MAROON}" font-weight="bold">Proxy /api/media/private ký HMAC-SHA256 (600s)</text>

  <line x1="284" y1="248" x2="352" y2="248" stroke="#1E40AF" stroke-width="2.2" marker-end="url(#arrSolidBlue)"/>
  <line x1="800" y1="142" x2="868" y2="96" stroke="#1E40AF" stroke-width="2.2" marker-end="url(#arrSolidBlue)"/>
  <line x1="800" y1="248" x2="868" y2="248" stroke="#0F766E" stroke-width="2.2" marker-end="url(#arrSolidGreen)"/>
  <line x1="800" y1="358" x2="868" y2="404" stroke="${MAROON}" stroke-width="2.2" marker-end="url(#arrSolidRed)"/>
`);

// ============================================================================
// HÌNH 3.18: SƠ ĐỒ LỚP MỨC THIẾT KẾ (ĐỦ 12 BẢNG + KHÔNG LIÊN KẾT SAI InvoiceItem-ServicePrice)
// ============================================================================
const dc = [
  // Row 1 (y=36)
  classBox(32,   36,  248, 'User', ['- id : int', '- username : String', '- passwordHash : String', '- fullName : String', '- phone : String', '- email : String', '- cccd : String (AES)', '- role : RoleEnum', '- managedFloor : int', '- permissions : JSONB', '- baseSalary : Decimal', '- isActive : boolean'], ['+ checkPassword() : boolean', '+ hasPermission(perm)'], '', '', 10.4),
  classBox(328,  36,  256, 'Room', ['- id : int', '- roomCode : String', '- floor : int (26 phòng)', '- areaM2 : Decimal', '- baseRent : Decimal', '- status : RoomStatus', '- preparingSince : DateTime', '- publicImageKey : String', '- imageSourceUrl : String'], ['+ changeStatus(st) : void', '+ getOverduePreparing(48)'], '', '', 10.4),
  classBox(632,  36,  248, 'Booking', ['- id : int', '- room : Room', '- tenant : User', '- assignedStaff : User', '- guestName : String', '- guestPhone : String', '- expiresAt : DateTime', '- status : String'], ['+ recordViewingResult(id, ok)', '+ submitTenantInfo(data)', '+ landlordStamp(id, ok)'], '', '', 10.6),
  classBox(928,  36,  274, 'Contract', ['- id : int', '- contractCode : String', '- room : Room', '- tenant, staff : User', '- booking : Booking', '- startDate, endDate : Date', '- monthlyRent, depositAmount : Decimal', '- damageFee, externalCleaningFee : Decimal', '- unpaidDebt, depositRefund : Decimal', '- tenantOweMore : Decimal', '- status : String'], ['+ requestAction(t) : void', '+ approveExtension(d) : void', '+ terminate(fees) : Decimal'], '', '', 10.2),
  classBox(1250, 36,  246, 'UtilityReading', ['- id : int', '- contract : Contract', '- billingMonth : String', '- oldElectric, newElectric : int', '- oldWater, newWater : int', '- meterPhotoKey : String'], ['+ getElectricUsage() : int', '+ getWaterUsage() : int'], '', '', 10.6),
  classBox(1544, 36,  244, 'ServicePrice', ['- id : int', '- serviceCode : String', '- serviceName : String', '- unit : String', '- unitPrice : Decimal', '- isActive : boolean'], ['+ updatePrice(val) : void'], '', '', 10.8),

  // Row 2 (y=462)
  classBox(32,   486, 256, 'Invoice', ['- id : int', '- invoiceCode : String', '- contract : Contract', '- utilityReading : UtilityReading', '- billingMonth : String', '- items : List<InvoiceItem>', '- dueDate : Date', '- totalAmount : Decimal', '- voidReason : String', '- remindCount : int', '- status : InvoiceStatus'], ['+ addItem(item) : void', '+ markPaid() : void', '+ markOverdue() : void', '+ voidInvoice(reason) : void'], '', '', 10.2),
  classBox(332,  486, 240, 'InvoiceItem', ['- id : int', '- invoice : Invoice', '- itemType : String', '- description : String', '- quantity : Decimal', '- unitPrice : Decimal', '- amount : Decimal'], ['+ calcAmount() : Decimal'], '', '', 10.6),
  classBox(616,  486, 248, 'Payment', ['- id : int', '- invoice : Invoice', '- tenant : User', '- amount : Decimal', '- paymentMethod : String', '- transactionRef : String', '- receiptImageKey : String', '- status : String'], ['+ reconcile(ok) : void'], '', '', 10.4),
  classBox(908,  486, 294, 'MaintenanceTicket', ['- id : int', '- ticketCode : String', '- room : Room', '- tenant, assignedStaff : User', '- technician : User', '- billedInvoice : Invoice', '- title, description : String', '- priority, status : String', '- estimatedCost, approvedCost : Decimal', '- costBearer : String', '- issuePhotoKey, completionPhotoKey'], ['+ assign(techId) : void', '+ startWork() : void', '+ quote(items) : void', '+ approve(ok, bearer) : void'], '', '', 10.0),
  classBox(1246, 486, 244, 'StaffTask', ['- id : int', '- taskCode : String', '- assignee : User', '- room : Room', '- evidenceKey : String', '- dueDate : Date', '- status : TaskStatus'], ['+ updateStatus(st) : void', '+ reassign(userId) : void'], '', '', 10.6),
  classBox(1534, 486, 254, 'StaffSalary', ['- id : int', '- staff, paidBy : User', '- salaryMonth : String', '- baseSalary, bonus : Decimal', '- deduction, netSalary : Decimal', '- paymentMethod : String', '- status : String'], ['+ calcNetSalary() : Decimal', '+ markPaid(method) : void'], '', '', 10.4),

  // Row 3: 5 Repository / Storage classes (y=904)
  classBox(32,   904, 314, 'AuditLogMongoDB', ['- collection : String'], ['+ <<static>> insertLog(doc)', '+ <<static>> queryLogs(filter)'], 'Repository', '', 11.2),
  classBox(382,  904, 326, 'TicketTimelineMongoDB', ['- collection : String'], ['+ <<static>> insertEvent(doc)', '+ <<static>> textSearch(q)'], 'Repository', '', 11.2),
  classBox(744,  904, 326, 'InspectionMongoDB', ['- collection : String'], ['+ <<static>> insertInspection(doc)', '+ <<static>> findByContractOrRoom()'], 'Repository', '', 11.0),
  classBox(1106, 904, 322, 'NotificationMongoDB', ['- collection : String'], ['+ <<static>> create(doc)', '+ <<static>> listForUser(user)'], 'Repository', '', 11.2),
  classBox(1464, 904, 324, 'MinIOStorage', ['- publicBucket : String', '- privateBucket : String', '- expiresSec : int'], ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()', '+ <<static>> getMediaUrl(key, uid)'], 'Storage', '', 11.0),
];

diagrams['Hinh_3_18_SoDoLop_ThietKe'] = wrapSvg(1836, 1106, `
  <!-- User -> Contract (top rail y=14) -->
  <path d="M ${dc[0].cx} ${dc[0].y} L ${dc[0].cx} 14 L ${dc[3].cx} 14 L ${dc[3].cx} ${dc[3].y}" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <text x="${dc[0].cx + 8}" y="28" font-size="11">1</text><text x="${dc[3].cx + 8}" y="28" font-size="11">0..*</text>

  <!-- Row 1 horizontal -->
  <line x1="${dc[1].right}" y1="150" x2="${dc[2].x}" y2="150" stroke="${MAROON}" stroke-width="1.5" marker-end="url(#arrOpen)"/>
  <text x="${dc[1].right + 8}" y="142" font-size="11">1</text><text x="${dc[2].x - 26}" y="142" font-size="11">0..*</text>
  <line x1="${dc[2].right}" y1="150" x2="${dc[3].x}" y2="150" stroke="${MAROON}" stroke-width="1.5" marker-end="url(#arrOpen)"/>
  <text x="${dc[2].right + 6}" y="142" font-size="11">0..1</text><text x="${dc[3].x - 16}" y="142" font-size="11">1</text>
  <line x1="${dc[3].right}" y1="150" x2="${dc[4].x}" y2="150" stroke="${MAROON}" stroke-width="1.5" marker-end="url(#arrOpen)"/>
  <text x="${dc[3].right + 8}" y="142" font-size="11">1</text><text x="${dc[4].x - 26}" y="142" font-size="11">0..*</text>

  <!-- Clean corridor 1 (y=396..466) between Row 1 and Row 2 -->
  <path d="M ${dc[1].cx} ${dc[1].bottom} L ${dc[1].cx} 404 L ${dc[3].cx - 60} 404 L ${dc[3].cx - 60} ${dc[3].bottom}" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <path d="M ${dc[1].cx + 46} ${dc[1].bottom} L ${dc[1].cx + 46} 422 L ${dc[9].cx} 422 L ${dc[9].cx} ${dc[9].y}" fill="none" stroke="#1E3A5F" stroke-width="1.3"/>
  <path d="M ${dc[9].cx} 422 L ${dc[10].cx} 422 L ${dc[10].cx} ${dc[10].y}" fill="none" stroke="#1E3A5F" stroke-width="1.3"/>
  <path d="M ${dc[3].cx} ${dc[3].bottom} L ${dc[3].cx} 444 L ${dc[6].cx - 30} 444 L ${dc[6].cx - 30} ${dc[6].y}" fill="none" stroke="${MAROON}" stroke-width="1.4" marker-end="url(#arrOpen)"/>
  <path d="M ${dc[4].cx} ${dc[4].bottom} L ${dc[4].cx} 462 L ${dc[6].cx + 30} 462 L ${dc[6].cx + 30} ${dc[6].y}" fill="none" stroke="${MAROON}" stroke-width="1.4" marker-end="url(#arrOpen)"/>

  <!-- Row 2 horizontal: Invoice 1 ◆-- 1..* InvoiceItem (KHÔNG nối trực tiếp ServicePrice) -->
  <line x1="${dc[6].right}" y1="590" x2="${dc[7].x}" y2="590" stroke="${MAROON}" stroke-width="1.6" marker-start="url(#diamondSolid)"/>
  <text x="${dc[6].right + 14}" y="582" font-size="11">1</text><text x="${dc[7].x - 26}" y="582" font-size="11">1..*</text>

  <!-- Clean corridor 2 (y=806..882) between Row 2 and Row 3 -->
  <path d="M ${dc[6].cx} ${dc[6].bottom} L ${dc[6].cx} 810 L ${dc[8].cx} 810 L ${dc[8].cx} ${dc[8].bottom}" fill="none" stroke="${MAROON}" stroke-width="1.5" marker-end="url(#arrOpen)"/>
  <path d="M ${dc[9].cx - 80} ${dc[9].bottom} L ${dc[9].cx - 80} 826 L ${dc[6].cx + 50} 826 L ${dc[6].cx + 50} ${dc[6].bottom}" fill="none" stroke="#475569" stroke-width="1.3" stroke-dasharray="5,3"/>

  <path d="M ${dc[6].cx - 40} ${dc[6].bottom} L ${dc[6].cx - 40} 844 L ${dc[12].cx} 844 L ${dc[12].cx} ${dc[12].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[9].cx - 30} ${dc[9].bottom} L ${dc[9].cx - 30} 858 L ${dc[13].cx} 858 L ${dc[13].cx} ${dc[13].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[8].cx + 50} ${dc[8].bottom} L ${dc[8].cx + 50} 872 L ${dc[14].cx} 872 L ${dc[14].cx} ${dc[14].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[9].cx + 50} ${dc[9].bottom} L ${dc[9].cx + 50} 844 L ${dc[15].cx} 844 L ${dc[15].cx} ${dc[15].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[10].cx} ${dc[10].bottom} L ${dc[10].cx} 884 L ${dc[16].cx} 884 L ${dc[16].cx} ${dc[16].y}" fill="none" stroke="${MAROON}" stroke-width="1.4" stroke-dasharray="5,4" marker-end="url(#arrOpen)"/>
  ${labelTag(1580, 868, '<<uses>> MinIO *_key', MAROON, '#FFFFFF', 10.4)}

  <!-- Outer side rails: User -> StaffTask & User -> StaffSalary (1 -- 0..*) & Room -> MinIO -->
  <path d="M ${dc[0].x} 130 L 14 130 L 14 800 L ${dc[10].cx + 40} 800 L ${dc[10].cx + 40} ${dc[10].bottom}" fill="none" stroke="#0F766E" stroke-width="1.25" stroke-dasharray="5,4"/>
  <path d="M ${dc[0].cx + 30} ${dc[0].y} L ${dc[0].cx + 30} 6 L 1818 6 L 1818 590 L ${dc[11].right} 590" fill="none" stroke="#92400E" stroke-width="1.3" stroke-dasharray="5,3"/>
  ${labelTag(1620, 6, 'User (1) – (0..*) StaffSalary', '#92400E', '#FFFFFF', 10.2)}
  <path d="M ${dc[1].cx} ${dc[1].y} L ${dc[1].cx} 22 L 1806 22 L 1806 980 L ${dc[16].right} 980" fill="none" stroke="${MAROON}" stroke-width="1.25" stroke-dasharray="5,4" marker-end="url(#arrOpen)"/>

  ${dc.map((c) => c.svg).join('')}
`);

// ============================================================================
// MỤC 3.5: ĐỦ 15 CẶP SƠ ĐỒ LỚP 3 LỚP & TUẦN TỰ (HÌNH 3.19 – 3.48)
// Đồng bộ tuyệt đối tên hàm/tham số; mọi UC có MHThongBao; phaseDividers thay alt sai;
// không gộp 2 hàm trên 1 mũi tên; không mã HTTP hay SLA trong sơ đồ tuần tự!
// ============================================================================

// --- UC01 (3.19 / 3.20) ---
diagrams['Hinh_3_19_UC01_Class3Lop'] = class3Layer(
  { name: 'MHDatGiuCho', controls: ['cbbTrangThaiLoc : Select', 'txtGiaToiDa : Number', 'btnLocPhong : Button', 'dgvPhongTrong : Table', 'cbbPhongChon : Select', 'dtpNgayXemPhong : Date', 'txtHoTenKhach : Input', 'txtSoDienThoai : Input', 'txtEmailKhach : Input', 'txtGhiChu : Input', 'btnGuiYeuCauGiuCho : Button'], methods: ['+ HienThi()', '+ btnLocPhong_Click()', '+ btnGuiYeuCauGiuCho_Click()'] },
  { name: 'BookingService', attrs: ['- roomDB : RoomDB', '- userDB : UserDB', '- bookingDB : BookingDB', '- minio : MinIOStorage', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> expireStaleBookings()', '+ <<static>> listPublicRooms(status, maxPrice)', '+ <<static>> createBooking(payload, authUser = null)'] },
  [
    { name: 'RoomDB', methods: ['+ <<static>> listAll(filter)', '+ <<static>> findById(id, client)', '+ <<static>> updateStatus(id, st, opts, client)'] },
    { name: 'UserDB', methods: ['+ <<static>> findStaffByFloor(floor, client)'] },
    { name: 'BookingDB', methods: ['+ <<static>> expireStale(client)', '+ <<static>> countPendingByRoom(roomId, client)', '+ <<static>> countPendingByPhoneOrTenant(opts, client)', '+ <<static>> create(data, client)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> getPublicUrl(key)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_20_UC01_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nt: NguoiThueTro', type: 'actor' },
    { label: ': MHDatGiuCho', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': BookingService', type: 'control' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': UserDB', type: 'entity' },
    { label: ': BookingDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnLocPhong_Click(status, maxPrice)' },
    { from: 1, to: 3, text: '2: listPublicRooms(status, maxPrice)' },
    { from: 3, to: 3, text: '3: expireStaleBookings()' },
    { from: 3, to: 4, text: '4: listAll({ status, maxPrice })' },
    { from: 4, to: 3, text: '5: rooms[]', ret: true },
    { from: 3, to: 7, text: '6: getPublicUrl(publicImageKey)' },
    { from: 7, to: 3, text: '7: publicImageUrl', ret: true },
    { from: 3, to: 1, text: '8: danhSachPhongTrong[]', ret: true },
    { from: 1, to: 0, text: '9: hienThiDanhSachPhong', ret: true },
    { from: 0, to: 1, text: '10: btnGuiYeuCauGiuCho_Click(payload)' },
    { from: 1, to: 3, text: '11: createBooking(payload, authUser)' },
    { from: 3, to: 3, text: '12: expireStaleBookings()' },
    { from: 3, to: 6, text: '13: countPendingByPhoneOrTenant({ phone, tenantId }, tx)' },
    { from: 6, to: 3, text: '14: pendingCount', ret: true },
    { from: 3, to: 1, text: '15: baoLoi("Đã có 1 phiếu giữ chỗ đang chờ")', ret: true },
    { from: 1, to: 2, text: '16: CapNhatThongBao("Vượt giới hạn giữ chỗ")' },
    { from: 3, to: 4, text: '17: findById(roomId, tx)' },
    { from: 4, to: 3, text: '18: room', ret: true },
    { from: 3, to: 5, text: '19: findStaffByFloor(room.floor, tx)' },
    { from: 5, to: 3, text: '20: floorStaff', ret: true },
    { from: 3, to: 6, text: '21: create(bookingData, tx)' },
    { from: 6, to: 3, text: '22: booking', ret: true },
    { from: 3, to: 4, text: '23: updateStatus(roomId, "DANG_GIU_CHO", {}, tx)' },
    { from: 4, to: 3, text: '24: updatedRoom', ret: true },
    { from: 3, to: 8, text: '25: insertLog(BOOKING_CREATED)' },
    { from: 8, to: 3, text: '26: logOk', ret: true },
    { from: 3, to: 9, text: '27: create(floorStaffOrLandlordNotif)' },
    { from: 9, to: 3, text: '28: notifOk', ret: true },
    { from: 3, to: 1, text: '29: bookingCreated', ret: true },
    { from: 1, to: 2, text: '30: CapNhatThongBao("Đặt giữ chỗ thành công")' },
    { from: 1, to: 0, text: '31: hienThiKetQuaGiuCho', ret: true },
  ],
  [{ colStart: 1, colEnd: 9, rowStart: 14, rowMid: 16, rowEnd: 30, guard1: 'Đã có 1 phiếu chờ duyệt (BOOKING_LIMIT_REACHED)', guard2: 'Chưa có phiếu & phòng TRONG' }],
  1700,
  { 3: [[1, 7], [10, 28]] }
);

// --- UC02 (3.21 / 3.22) — Đầy đủ MHDangKy + AuthService.register + GET /api/auth/me ---
diagrams['Hinh_3_21_UC02_Class3Lop'] = class3Layer(
  [
    { name: 'MHDangKy', controls: ['regFullName : Input', 'regUsername : Input', 'regPhone : Input', 'regCccd : Input (9–12 số)', 'regEmail : Input', 'regPassword : Password', 'regConfirm : Password', 'btnSubmitRegister : Button'], methods: ['+ HienThi()  [Web 1 :8080]', '+ btnSubmitRegister_Click()'] },
    { name: 'MHDangNhap', controls: ['txtTenDangNhap : Input', 'txtMatKhau : Password', 'hidPortal : customer | admin', 'btnDangNhap : Button', 'btnGoRegister : Button'], methods: ['+ HienThi()', '+ btnDangNhap_Click()', '+ btnGoRegister_Click()'] },
  ],
  { name: 'AuthService', attrs: ['- userDB : UserDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> register(payload) [CCCD bắt buộc]', '+ <<static>> login(user, pass, portal)'] },
  [
    { name: 'UserDB', methods: ['+ <<static>> findByUsername(username)', '+ <<static>> findByPhone(phone)', '+ <<static>> create(data)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> listForUser(user, limit)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_22_UC02_Sequence'] = buildSequenceDiagram(
  [
    { label: 'u: NguoiDung', type: 'actor' },
    { label: ': MHDangKy', type: 'boundary' },
    { label: ': MHDangNhap', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': AuthService', type: 'control' },
    { label: ': UserDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnSubmitRegister_Click(payload)' },
    { from: 1, to: 4, text: '2: register(payload)' },
    { from: 4, to: 5, text: '3: findByUsername(username)' },
    { from: 5, to: 4, text: '4: null / existing', ret: true },
    { from: 4, to: 5, text: '5: findByPhone(phone)' },
    { from: 5, to: 4, text: '6: null / existing', ret: true },
    { from: 4, to: 5, text: '7: create({ ...data, role: "tenant" })' },
    { from: 5, to: 4, text: '8: newUser', ret: true },
    { from: 4, to: 6, text: '9: insertLog(USER_REGISTERED)' },
    { from: 6, to: 4, text: '10: logOk', ret: true },
    { from: 4, to: 1, text: '11: { token, user }', ret: true },
    { from: 1, to: 3, text: '12: CapNhatThongBao("Đăng ký thành công")' },
    { from: 0, to: 2, text: '13: btnDangNhap_Click(username, password)' },
    { from: 2, to: 4, text: '14: login(username, password)' },
    { from: 4, to: 5, text: '15: findByUsername(username)' },
    { from: 5, to: 4, text: '16: user / null', ret: true },
    { from: 4, to: 4, text: '17: bcrypt.compare & checkActive' },
    { from: 4, to: 2, text: '18: baoLoi("Sai thông tin hoặc bị khóa")', ret: true },
    { from: 2, to: 3, text: '19: CapNhatThongBao("Đăng nhập thất bại")' },
    { from: 4, to: 6, text: '20: insertLog(LOGIN)' },
    { from: 6, to: 4, text: '21: logOk', ret: true },
    { from: 4, to: 2, text: '22: { token, user }', ret: true },
    { from: 2, to: 7, text: '23: GET /api/auth/me -> listForUser(user, 10)' },
    { from: 7, to: 2, text: '24: notifications[] & has_active_contract', ret: true },
    { from: 2, to: 0, text: '25: dieuHuongTheoVaiTro', ret: true },
  ],
  [{ colStart: 2, colEnd: 7, rowStart: 17, rowMid: 19, rowEnd: 24, guard1: 'Sai mật khẩu / tài khoản bị khóa', guard2: 'Xác thực hợp lệ' }],
  1680,
  { 4: [[1, 10], [13, 21]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1: Tự đăng ký tài khoản (khóa cứng vai trò tenant, 1 SĐT/1 TK)' },
    { beforeRow: 12, label: 'Giai đoạn 2: Đăng nhập & nạp phiên (/api/auth/me)' },
  ]
);

// --- UC03 (3.23 / 3.24) — SỬA TOÀN DIỆN theo quy trình 4 bước BookingService + checkIn của Chủ trọ ---
diagrams['Hinh_3_23_UC03_Class3Lop'] = class3Layer(
  [
    { name: 'MHXuLyYeuCauKhach', controls: ['dgvPhieuChoXem : Table', 'txtGhiChuXemPhong : Input', 'btnChotPhong : Button', 'btnTuChoiXem : Button'], methods: ['+ HienThi()', '+ btnChotPhong_Click()'] },
    { name: 'MHDatGiuCho', controls: ['myBookingsCard : Card', 'txtCCCD : Input', 'txtDiaChi : Input', 'dtpNgayThue : Date', 'btnGuiHoSo : Button'], methods: ['+ btnGuiHoSo_Click()'] },
    { name: 'MHLapHopDong', controls: ['dgvChoDongDau : Table', 'data-stamp-ok / no : Button', 'data-reveal-cccd : Button', 'cbbTaiKhoanKhach : Select', 'cbbPhongCheckIn : Select', 'txtSoDienThoai : Input', 'txtChecklistNoiThat : TextArea', 'fileAnhBanGiao : FileInput', 'btnLapHopDong : Button'], methods: ['+ HienThi()', '+ btnDongDau_Click()', '+ btnLapHopDong_Click()'] },
  ],
  [
    { name: 'BookingService', attrs: ['- bookingDB : BookingDB', '- userDB : UserDB', '- contractDB : ContractDB', '- roomDB : RoomDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> recordViewingResult({ actor, bookingId, agreed, note })', '+ <<static>> submitTenantInfo({ user, bookingId, payload })', '+ <<static>> landlordStamp({ landlord, bookingId, approved, deposit, file })'] },
    { name: 'ContractService', attrs: ['- bookingDB : BookingDB', '- contractDB : ContractDB', '- roomDB : RoomDB', '- userDB : UserDB', '- minio : MinIOStorage', '- inspect : InspectionMongoDB'], methods: ['+ <<static>> checkIn({ staff, payload, file })'] },
  ],
  [
    { name: 'BookingDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> markViewingConfirmed()', '+ <<static>> submitTenantInfo()', '+ <<static>> updateStatus()'] },
    { name: 'UserDB', methods: ['+ <<static>> findById(id)', '+ <<static>> findByPhone(p)', '+ <<static>> findByUsername(u)', '+ <<static>> create(data)'] },
    { name: 'ContractDB', methods: ['+ <<static>> create(data, client)'] },
    { name: 'RoomDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> updateStatus()'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()'] },
    { name: 'InspectionMongoDB', methods: ['+ <<static>> insertInspection()'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog()'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create()'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_24_UC03_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv/nt/chu: Actors', type: 'actor' },
    { label: ': MHXuLy/DatGiu/LapHD', type: 'boundary' },
    { label: ': BookingService', type: 'control' },
    { label: ': ContractService', type: 'control' },
    { label: ': BookingDB', type: 'entity' },
    { label: ': UserDB', type: 'entity' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': ContractDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': Audit/Inspect/Notif', type: 'entity' },
  ],
  [
    // GĐ1: Quy trình 4 bước (BookingService)
    { from: 0, to: 1, text: '1: [NV tầng] btnChotPhong_Click(bookingId, agreed, note)' },
    { from: 1, to: 2, text: '2: recordViewingResult({ actor, bookingId, agreed, note })' },
    { from: 2, to: 4, text: '3: markViewingConfirmed(id, "KHACH_CHOT_PHONG")' },
    { from: 4, to: 2, text: '4: updatedBooking', ret: true },
    { from: 0, to: 1, text: '5: [Khách] btnGuiHoSo_Click(bookingId, cccd, dates)' },
    { from: 1, to: 2, text: '6: submitTenantInfo({ user, bookingId, payload })' },
    { from: 2, to: 4, text: '7: submitTenantInfo(id, "CHO_CHU_DONG_DAU")' },
    { from: 4, to: 2, text: '8: waitingStampBooking', ret: true },
    { from: 0, to: 1, text: '9: [Chủ trọ] btnDongDau_Click(bookingId, approved, deposit)' },
    { from: 1, to: 2, text: '10: landlordStamp({ landlord, bookingId, approved, ... })' },
    { from: 2, to: 5, text: '11: findById / create tenantUser' },
    { from: 5, to: 2, text: '12: tenantUser', ret: true },
    { from: 2, to: 7, text: '13: create(contractData, tx)' },
    { from: 7, to: 2, text: '14: activeContract', ret: true },
    { from: 2, to: 6, text: '15: updateStatus(roomId, "DANG_THUE", {}, tx)' },
    { from: 6, to: 2, text: '16: updatedRoom', ret: true },
    { from: 2, to: 9, text: '17: insertLog & NotificationMongoDB.create' },
    { from: 9, to: 2, text: '18: ok', ret: true },
    // GĐ2: Lập nhanh hợp đồng (ContractService.checkIn — chỉ Chủ trọ)
    { from: 0, to: 1, text: '19: [Chủ trọ] btnLapHopDong_Click(payload, file)' },
    { from: 1, to: 3, text: '20: checkIn({ staff: landlord, payload, file })' },
    { from: 3, to: 4, text: '21: findById(bookingId) (kiểm tra CHO_DUYET)' },
    { from: 4, to: 3, text: '22: booking', ret: true },
    { from: 3, to: 6, text: '23: findById(roomId) (TRONG / DANG_GIU_CHO)' },
    { from: 6, to: 3, text: '24: room', ret: true },
    { from: 3, to: 5, text: '25: findById / findByPhone / create(tenant)' },
    { from: 5, to: 3, text: '26: tenant', ret: true },
    { from: 3, to: 8, text: '27: putUploadFile("private-evidence", "checkin", file)' },
    { from: 8, to: 3, text: '28: uploadedKey', ret: true },
    { from: 3, to: 7, text: '29: create(contractData, tx) & update room DANG_THUE' },
    { from: 7, to: 3, text: '30: contract / lỗi PG', ret: true },
    { from: 3, to: 8, text: '31: removeObject(uploadedKey) (rollback bù trừ)' },
    { from: 8, to: 3, text: '32: removed', ret: true },
    { from: 3, to: 9, text: '33: insertInspection(CHECK_IN) & insertLog(CONTRACT_CHECKIN)' },
    { from: 9, to: 3, text: '34: ok', ret: true },
    { from: 3, to: 1, text: '35: ketQuaLapHopDong', ret: true },
  ],
  [{ kind: 'opt', colStart: 3, colEnd: 8, rowStart: 30, rowEnd: 32, guard1: 'Lỗi giao dịch PG -> rollback xóa ảnh MinIO' }],
  1740,
  { 2: [[1, 3], [5, 7], [9, 17]], 3: [[19, 34]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1: Quy trình 4 bước (BookingService — route từ chối phiếu gọi trực tiếp BookingDB)' },
    { beforeRow: 18, label: 'Giai đoạn 2: Nhánh lập nhanh hợp đồng (chỉ Chủ trọ — ContractService.checkIn)' },
  ]
);

// --- UC04 (3.25 / 3.26) — Sửa getMediaUrl, bỏ ContractService.listMyContracts, thêm check ownership ---
diagrams['Hinh_3_25_UC04_Class3Lop'] = class3Layer(
  { name: 'MHHopDongCuaToi', controls: ['dgvHopDongCuaToi : Table', 'cbbHopDongYC : Select', 'cbbLoaiYeuCau : Select', 'dtpNgayMongMuon : Date', 'txtLyDoYeuCau : Input', 'btnGuiYeuCauHopDong : Button'], methods: ['+ HienThi()  [GET /api/contracts/my]', '+ btnGuiYeuCauHopDong_Click()'] },
  { name: 'ContractService', attrs: ['- contractDB : ContractDB', '- inspect : InspectionMongoDB', '- notify : NotificationMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> tenantRequestAction(user, id, type, date, reason)', '(Ghi chú: GET /contracts/my gọi thẳng ContractDB + MinIOStorage)'] },
  [
    { name: 'ContractDB', methods: ['+ <<static>> listByTenant(uid)', '+ <<static>> findById(id)', '+ <<static>> updateRequest(id, st, date, reason)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> getMediaUrl(key, userId)'] },
    { name: 'InspectionMongoDB', methods: ['+ <<static>> insertInspection(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_26_UC04_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nt: NguoiThueTro', type: 'actor' },
    { label: ': MHHopDongCuaToi', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': ContractService', type: 'control' },
    { label: ': ContractDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': InspectionMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: HienThi()' },
    { from: 1, to: 4, text: '2: GET /api/contracts/my -> listByTenant(user.id)' },
    { from: 4, to: 1, text: '3: contracts[]', ret: true },
    { from: 1, to: 5, text: '4: getMediaUrl(checkin_evidence_key, user.id)' },
    { from: 5, to: 1, text: '5: hmacMediaUrl', ret: true },
    { from: 1, to: 0, text: '6: hienThiHopDongCuaToi', ret: true },
    { from: 0, to: 1, text: '7: btnGuiYeuCauHopDong_Click()' },
    { from: 1, to: 3, text: '8: tenantRequestAction(user, id, type, date, reason)' },
    { from: 3, to: 4, text: '9: findById(id)' },
    { from: 4, to: 3, text: '10: contract', ret: true },
    { from: 3, to: 1, text: '11: baoLoi("Không thuộc sở hữu / đã thanh lý")', ret: true },
    { from: 1, to: 2, text: '12: CapNhatThongBao("Không thể gửi yêu cầu")' },
    { from: 3, to: 4, text: '13: updateRequest(id, nextStatus, date, reason)' },
    { from: 4, to: 3, text: '14: updatedContract', ret: true },
    { from: 3, to: 6, text: '15: insertInspection(TENANT_REQUEST)' },
    { from: 6, to: 3, text: '16: inspectOk', ret: true },
    { from: 3, to: 7, text: '17: create(staffNotification)' },
    { from: 7, to: 3, text: '18: notifOk', ret: true },
    { from: 3, to: 8, text: '19: insertLog(TENANT_REQUEST_EXTEND / CHECKOUT)' },
    { from: 8, to: 3, text: '20: logOk', ret: true },
    { from: 3, to: 1, text: '21: updatedContract', ret: true },
    { from: 1, to: 2, text: '22: CapNhatThongBao("Đã gửi yêu cầu")' },
    { from: 1, to: 0, text: '23: capNhatTrangThaiHopDong', ret: true },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 10, rowMid: 12, rowEnd: 22, guard1: 'tenant_id != user.id (403) / đã TERMINATED', guard2: 'Hợp đồng hợp lệ & thuộc sở hữu' }],
  1680,
  { 3: [[7, 20]] }
);

// --- UC05 (3.27 / 3.28) — Đầy đủ InvoiceDB, approveCheckout, phân tách vai trò chu / nv ---
diagrams['Hinh_3_27_UC05_Class3Lop'] = class3Layer(
  { name: 'MHThanhLyTraPhong', controls: ['dgvGiaHanChoDuyet : Table', 'data-ext-ok / data-ext-no : Button', 'data-co-ok / data-co-no : Button', 'cbbHopDongDangThue : Select', 'txtPhiHuHai : Number', 'txtPhiVeSinhNgoai : Number', 'txtGhiChuKiemKe : TextArea', 'fileAnhCheckOut : FileInput', 'btnThanhLyCheckOut : Button', 'cbbPhongDangChuanBi : Select', 'txtGhiChuVeSinh : TextArea', 'fileAnhVeSinhDatChuan : FileInput', 'btnXacNhanPhongSanSang : Button'], methods: ['+ btnDuyetGiaHan_Click(id, ok)', '+ btnDuyetKhauTru_Click(id, ok)', '+ btnThanhLyCheckOut_Click()', '+ btnXacNhanPhongSanSang_Click()'] },
  { name: 'ContractService', attrs: ['- contractDB : ContractDB', '- invoiceDB : InvoiceDB', '- roomDB : RoomDB', '- minio : MinIOStorage', '- inspect : InspectionMongoDB', '- notify : NotificationMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> approveExtension(landlord, id, newEndDate, ok, note)', '+ <<static>> checkOut(actor, id, fees, file)', '+ <<static>> approveCheckout(landlord, id, approved, fees, note)', '+ <<static>> confirmRoomReady(actor, roomId, note, file)'] },
  [
    { name: 'ContractDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> extendContract()', '+ <<static>> markCheckoutPendingApproval()', '+ <<static>> rejectCheckoutPending()', '+ <<static>> terminate()'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> findUnsettledByContract(id, client)'] },
    { name: 'RoomDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> updateStatus()'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()'] },
    { name: 'InspectionMongoDB', methods: ['+ <<static>> insertInspection()'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create()'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog()'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_28_UC05_Sequence'] = buildSequenceDiagram(
  [
    { label: 'chu / nv: Actors', type: 'actor' },
    { label: ': MHThanhLyTraPhong', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': ContractService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': ContractDB', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': Inspect/Notify', type: 'entity' },
  ],
  [
    // GĐ1: Gia hạn (chỉ Chủ trọ)
    { from: 0, to: 1, text: '1: [Chủ trọ] btnDuyetGiaHan_Click(id, ok)' },
    { from: 1, to: 3, text: '2: approveExtension(chu, id, newEndDate, ok, note)' },
    { from: 3, to: 5, text: '3: findById(id, tx)' },
    { from: 5, to: 3, text: '4: contract', ret: true },
    { from: 3, to: 5, text: '5: extendContract(id, { newEndDate, ok }, tx)' },
    { from: 5, to: 3, text: '6: extendedContract', ret: true },
    { from: 3, to: 8, text: '7: insertLog(CONTRACT_EXTENDED)' },
    { from: 8, to: 3, text: '8: logOk', ret: true },
    { from: 3, to: 9, text: '9: NotificationMongoDB.create(tenantNotif)' },
    { from: 9, to: 3, text: '10: notifOk', ret: true },
    { from: 3, to: 1, text: '11: ketQuaGiaHan', ret: true },
    // GĐ2: Thanh lý Check-out (chỉ Chủ trọ qua API)
    { from: 0, to: 1, text: '12: [Chủ trọ] btnThanhLyCheckOut_Click(id, fees, file)' },
    { from: 1, to: 3, text: '13: checkOut(chu, id, fees, file)' },
    { from: 3, to: 5, text: '14: findById(id, tx)' },
    { from: 5, to: 3, text: '15: contract', ret: true },
    { from: 3, to: 6, text: '16: findUnsettledByContract(contract.id, tx)' },
    { from: 6, to: 3, text: '17: unsettledInvoices[]', ret: true },
    { from: 3, to: 1, text: '18: baoLoi("Còn HĐ CHO_DOI_SOAT / thiếu ảnh")', ret: true },
    { from: 1, to: 2, text: '19: CapNhatThongBao("Chặn thanh lý")' },
    { from: 3, to: 4, text: '20: putUploadFile("private-evidence", "checkout", file)' },
    { from: 4, to: 3, text: '21: checkoutKey', ret: true },
    { from: 3, to: 5, text: '22: terminate(id, { unpaid_debt, deposit_refund, owe }, tx)' },
    { from: 5, to: 3, text: '23: terminatedContract', ret: true },
    { from: 3, to: 7, text: '24: updateStatus(roomId, "DANG_CHUAN_BI", {}, tx)' },
    { from: 7, to: 3, text: '25: updatedRoom', ret: true },
    { from: 3, to: 9, text: '26: insertInspection(CHECK_OUT)' },
    { from: 9, to: 3, text: '27: ok', ret: true },
    { from: 3, to: 8, text: '28: insertLog(CONTRACT_CHECKOUT)' },
    { from: 8, to: 3, text: '29: logOk', ret: true },
    { from: 3, to: 4, text: '30: removeObject(checkoutKey) [nếu lỗi PG]' },
    { from: 4, to: 3, text: '31: removed', ret: true },
    // GĐ3: Xác nhận phòng sẵn sàng (NV tầng hoặc Chủ trọ)
    { from: 0, to: 1, text: '32: [NV/Chủ trọ] confirmRoomReady(roomId, note, cleanFile)' },
    { from: 1, to: 3, text: '33: confirmRoomReady(actor, roomId, note, cleanFile)' },
    { from: 3, to: 7, text: '34: findById(roomId) & assertStaffFloor' },
    { from: 7, to: 3, text: '35: room', ret: true },
    { from: 3, to: 4, text: '36: putUploadFile("private-evidence", "cleaning", file)' },
    { from: 4, to: 3, text: '37: cleaningKey', ret: true },
    { from: 3, to: 7, text: '38: updateStatus(roomId, "TRONG", opts, tx)' },
    { from: 7, to: 3, text: '39: readyRoom', ret: true },
    { from: 3, to: 9, text: '40: insertInspection(CLEANING_READY)' },
    { from: 9, to: 3, text: '41: ok', ret: true },
    { from: 3, to: 8, text: '42: insertLog(ROOM_CONFIRMED_READY)' },
    { from: 8, to: 3, text: '43: logOk', ret: true },
  ],
  [
    { colStart: 1, colEnd: 9, rowStart: 17, rowMid: 19, rowEnd: 29, guard1: 'Còn HĐ CHO_DOI_SOAT / thiếu ảnh / phí âm', guard2: 'Hợp lệ (cấn trừ nợ & hoàn cọc)' },
    { kind: 'opt', colStart: 3, colEnd: 4, rowStart: 29, rowEnd: 31, guard1: 'Lỗi PG -> removeObject(checkoutKey)' },
  ],
  1740,
  { 3: [[1, 10], [12, 29], [32, 42]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1 (Chủ trọ): Duyệt / Từ chối gia hạn hợp đồng' },
    { beforeRow: 11, label: 'Giai đoạn 2 (Chủ trọ): Thanh lý Check-out (ngưỡng duyệt 500k nếu staff)' },
    { beforeRow: 31, label: 'Giai đoạn 3 (NV tầng / Chủ trọ): Xác nhận vệ sinh mở lại TRONG' },
  ]
);

// --- UC06 (3.29 / 3.30) — Đầy đủ RoomDB, ServicePriceDB, MaintenanceTicketDB, NotificationMongoDB ---
diagrams['Hinh_3_29_UC06_Class3Lop'] = class3Layer(
  { name: 'MHChotDienNuoc', controls: ['cbbPhongDangThue : Select', 'txtKyHoaDon : Input', 'txtChiSoDienCu : Number', 'txtChiSoDienMoi : Number', 'txtChiSoNuocCu : Number', 'txtChiSoNuocMoi : Number', 'fileAnhDongHo : FileInput', 'btnChotVaPhatHanh : Button', 'dgvChiSoVaHoaDon : Table'], methods: ['+ HienThi()', '+ btnChotVaPhatHanh_Click()'] },
  { name: 'BillingService', attrs: ['- minio : MinIOStorage', '- roomDB : RoomDB', '- priceDB : ServicePriceDB', '- readingDB : UtilityReadingDB', '- invoiceDB : InvoiceDB', '- ticketDB : MaintenanceTicketDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> recordReadingAndIssueInvoice({ staff, payload, file })'] },
  [
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
    { name: 'RoomDB', methods: ['+ <<static>> findById(id, client)'] },
    { name: 'ServicePriceDB', methods: ['+ <<static>> listAll(client)'] },
    { name: 'UtilityReadingDB', methods: ['+ <<static>> create(data, client)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> create(data, client)', '+ <<static>> addItem(invId, item, client)'] },
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> findUnbilledTenantCharges()', '+ <<static>> markBilled(ids, invId)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_30_UC06_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv/chu: NV / Chủ trọ', type: 'actor' },
    { label: ': MHChotDienNuoc', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': BillingService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': Room/PriceDB', type: 'entity' },
    { label: ': UtilityReadingDB', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': TicketDB', type: 'entity' },
    { label: ': Audit / Notif', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnChotVaPhatHanh_Click(payload, file)' },
    { from: 1, to: 3, text: '2: recordReadingAndIssueInvoice({ staff, payload, file })' },
    { from: 3, to: 4, text: '3: putUploadFile("private-evidence", "readings/${billing_month}", file)' },
    { from: 4, to: 3, text: '4: uploadedKey', ret: true },
    { from: 3, to: 5, text: '5: RoomDB.findById & ServicePriceDB.listAll(tx)' },
    { from: 5, to: 3, text: '6: room, prices[]', ret: true },
    { from: 3, to: 6, text: '7: create(readingData, tx)' },
    { from: 6, to: 3, text: '8: reading / lỗi CHECK / trùng kỳ', ret: true },
    { from: 3, to: 8, text: '9: findUnbilledTenantCharges(roomId, tx)' },
    { from: 8, to: 3, text: '10: tenantChargeTickets[]', ret: true },
    { from: 3, to: 7, text: '11: create(invoicePayload, tx)' },
    { from: 7, to: 3, text: '12: invoice / lỗi giao dịch', ret: true },
    { from: 3, to: 7, text: '13: addItem(invoice.id, item, tx)' },
    { from: 7, to: 3, text: '14: itemSaved', ret: true },
    { from: 3, to: 8, text: '15: markBilled(ticketIds, invoice.id, tx)' },
    { from: 8, to: 3, text: '16: marked', ret: true },
    { from: 3, to: 4, text: '17: removeObject(uploadedKey)' },
    { from: 4, to: 3, text: '18: removed', ret: true },
    { from: 3, to: 1, text: '19: baoLoi("Vi phạm ràng buộc / trùng kỳ")', ret: true },
    { from: 1, to: 2, text: '20: CapNhatThongBao("Đã hủy thao tác & xóa ảnh")' },
    { from: 3, to: 9, text: '21: AuditLogMongoDB.insertLog(UTILITY_AND_INVOICE_ISSUED)' },
    { from: 9, to: 3, text: '22: logOk', ret: true },
    { from: 3, to: 9, text: '23: NotificationMongoDB.create(tenantNotif)' },
    { from: 9, to: 3, text: '24: notifOk', ret: true },
    { from: 3, to: 1, text: '25: { reading, invoice }', ret: true },
    { from: 1, to: 2, text: '26: CapNhatThongBao("Phát hành hóa đơn thành công")' },
  ],
  [{ colStart: 1, colEnd: 9, rowStart: 16, rowMid: 20, rowEnd: 25, guard1: 'Lỗi PG ở Reading/Invoice (xóa tệp MinIO)', guard2: 'Giao dịch PG thành công' }],
  1720,
  { 3: [[1, 24]] }
);

// --- UC07 (3.31 / 3.32) — Sửa InvoiceDB.listAll, getMediaUrl, cbbHinhThucTT, UserDB.findStaffByFloor, opt CASH/ONLINE ---
diagrams['Hinh_3_31_UC07_Class3Lop'] = class3Layer(
  { name: 'MHHoaDonCuaToi', controls: ['dgvHoaDonCuaToi : Table', 'cbbHoaDonNop : Select', 'cbbHinhThucTT : Select (ONLINE/CASH)', 'txtMaGiaoDich : Input', 'txtSoTienChuyen : Number', 'fileAnhBienLai : FileInput', 'btnNopMinhChung : Button'], methods: ['+ HienThi()  [GET /api/billing/my-invoices]', '+ btnNopMinhChung_Click()'] },
  { name: 'BillingService', attrs: ['- minio : MinIOStorage', '- invoiceDB : InvoiceDB', '- paymentDB : PaymentDB', '- userDB : UserDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> submitPaymentProof(user, invId, payload, file)', '(Ghi chú: GET /my-invoices gọi thẳng InvoiceDB.listAll + getMediaUrl)'] },
  [
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()', '+ <<static>> getMediaUrl(key, userId)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> listAll({ tenantId })', '+ <<static>> findById(id, client)', '+ <<static>> updateStatus()'] },
    { name: 'PaymentDB', methods: ['+ <<static>> create(data, client)'] },
    { name: 'UserDB', methods: ['+ <<static>> findStaffByFloor(floor, client)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_32_UC07_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nt: NguoiThueTro', type: 'actor' },
    { label: ': MHHoaDonCuaToi', type: 'boundary' },
    { label: ': BillingService', type: 'control' },
    { label: 'vqr: VietQR / NganHang', type: 'actor' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': PaymentDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: [IN] HienThiHoaDon()' },
    { from: 1, to: 5, text: '2: listAll({ tenantId })' },
    { from: 5, to: 1, text: '3: invoices[]', ret: true },
    { from: 1, to: 0, text: '4: [OUT] hienThiHoaDonVaMaVietQR', ret: true },
    { from: 0, to: 3, text: '5: [IN] quetVietQR & chuyenKhoan()' },
    { from: 3, to: 0, text: '6: [OUT] xacThucGD & bienLaiDienTu', ret: true },
    { from: 0, to: 1, text: '7: [IN] btnNopMinhChung_Click(payload, file)' },
    { from: 1, to: 2, text: '8: submitPaymentProof(user, invId, payload, file)' },
    { from: 2, to: 4, text: '9: putUploadFile("private-evidence", "receipts", file)' },
    { from: 4, to: 2, text: '10: uploadedKey', ret: true },
    { from: 2, to: 5, text: '11: findById(invId, tx)' },
    { from: 5, to: 2, text: '12: invoice', ret: true },
    { from: 2, to: 4, text: '13: removeObject(uploadedKey)' },
    { from: 4, to: 2, text: '14: removed', ret: true },
    { from: 2, to: 1, text: '15: [OUT] baoLoi("Đã thanh toán / sai quyền")', ret: true },
    { from: 2, to: 6, text: '16: create(paymentData, tx)' },
    { from: 6, to: 2, text: '17: payment', ret: true },
    { from: 2, to: 5, text: '18: updateStatus(invId, "CHO_DOI_SOAT", tx)' },
    { from: 5, to: 2, text: '19: updatedInvoice', ret: true },
    { from: 2, to: 7, text: '20: create(managerNotification)' },
    { from: 7, to: 2, text: '21: notifOk', ret: true },
    { from: 2, to: 1, text: '22: [OUT] paymentSubmitted', ret: true },
  ],
  [
    { kind: 'opt', colStart: 0, colEnd: 3, rowStart: 4, rowEnd: 6, guard1: 'method == "ONLINE" (VietQR)' },
    { colStart: 1, colEnd: 7, rowStart: 12, rowMid: 15, rowEnd: 21, guard1: 'Không hợp lệ / đã TT (xóa ảnh)', guard2: 'Hợp lệ (VietQR hoặc Tiền mặt)' },
  ],
  1680,
  { 2: [[7, 21]] }
);

// --- UC08 (3.33 / 3.34) — Bổ sung confirmDirectPayment, remindInvoice, voidInvoice; bỏ getReceiptUrls/markOverdueInvoices ---
diagrams['Hinh_3_33_UC08_Class3Lop'] = class3Layer(
  { name: 'MHDoiSoatThuNgan', controls: ['cbbTrangThaiHoaDon : Select', 'dgvHoaDonChoDoiSoat : Table', 'txtGhiChuDoiSoat : Input', 'btnXacNhanThuTien : Button', 'btnTuChoiMinhChung : Button', 'btnThuTrucTiep : Button', 'btnNhacDongTien : Button', 'btnCapNhatQuaHan : Button', 'btnHuyHoaDon : Button (Chủ trọ)'], methods: ['+ HienThi()  [GET /api/billing/invoices]', '+ btnXacNhanThuTien_Click()', '+ btnThuTrucTiep_Click()', '+ btnNhacDongTien_Click()', '+ btnHuyHoaDon_Click()'] },
  { name: 'BillingService', attrs: ['- paymentDB : PaymentDB', '- invoiceDB : InvoiceDB', '- ticketDB : MaintenanceTicketDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> reconcilePayment(actor, payId, ok, note)', '+ <<static>> confirmDirectPayment(actor, invId, method, note)', '+ <<static>> remindInvoice(actor, invId, note)', '+ <<static>> voidInvoice(landlord, invId, reason)', '(POST /mark-overdue gọi trực tiếp InvoiceDB.markOverdue())'] },
  [
    { name: 'MinIOStorage', methods: ['+ <<static>> getMediaUrl(key, userId)'] },
    { name: 'PaymentDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> reconcile(id, data, client)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> listAll(filter)', '+ <<static>> updateStatus()', '+ <<static>> markReminded()', '+ <<static>> markOverdue()', '+ <<static>> voidInvoice()'] },
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> unbillByInvoice(invId)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_34_UC08_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv/chu: NV / Chủ trọ', type: 'actor' },
    { label: ': MHDoiSoatThuNgan', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': BillingService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': PaymentDB', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: HienThi()' },
    { from: 1, to: 6, text: '2: GET /api/billing/invoices -> listAll(filter)' },
    { from: 6, to: 1, text: '3: invoices[]', ret: true },
    { from: 1, to: 4, text: '4: getMediaUrl(receipt_image_key, user.id)' },
    { from: 4, to: 1, text: '5: hmacMediaUrls[]', ret: true },
    { from: 0, to: 1, text: '6: btnXacNhanThuTien_Click(payId, note)' },
    { from: 1, to: 3, text: '7: reconcilePayment(actor, payId, true, note)' },
    { from: 3, to: 5, text: '8: findById(payId, tx)' },
    { from: 5, to: 3, text: '9: payment', ret: true },
    { from: 3, to: 5, text: '10: reconcile(payId, { status: "DA_XAC_NHAN" }, tx)' },
    { from: 5, to: 3, text: '11: reconciledPayment', ret: true },
    { from: 3, to: 6, text: '12: updateStatus(invId, "DA_THANH_TOAN", opts, tx)' },
    { from: 6, to: 3, text: '13: updatedInvoice', ret: true },
    { from: 3, to: 7, text: '14: insertLog(PAYMENT_RECONCILED_APPROVED)' },
    { from: 7, to: 3, text: '15: logOk', ret: true },
    { from: 3, to: 8, text: '16: create(tenantConfirmNotif)' },
    { from: 8, to: 3, text: '17: notifOk', ret: true },
    { from: 3, to: 1, text: '18: daDongBoDoanhThu', ret: true },
    { from: 1, to: 2, text: '19: CapNhatThongBao("Đã xác nhận thu tiền")' },
    { from: 0, to: 1, text: '20: btnTuChoiMinhChung_Click(payId, note)' },
    { from: 1, to: 3, text: '21: reconcilePayment(actor, payId, false, note)' },
    { from: 3, to: 5, text: '22: reconcile(payId, { status: "TU_CHOI" }, tx)' },
    { from: 5, to: 3, text: '23: rejectedPayment', ret: true },
    { from: 3, to: 6, text: '24: updateStatus(invId, "CHO_THANH_TOAN", {}, tx)' },
    { from: 6, to: 3, text: '25: updatedInvoice', ret: true },
    { from: 3, to: 7, text: '26: insertLog(PAYMENT_RECONCILED_REJECTED)' },
    { from: 7, to: 3, text: '27: logOk', ret: true },
    { from: 3, to: 8, text: '28: create(tenantRejectNotif)' },
    { from: 8, to: 3, text: '29: notifOk', ret: true },
    { from: 0, to: 1, text: '30: btnCapNhatQuaHan_Click()' },
    { from: 1, to: 6, text: '31: POST /invoices/mark-overdue -> markOverdue()' },
    { from: 6, to: 1, text: '32: overdueRows[]', ret: true },
    { from: 1, to: 2, text: '33: CapNhatThongBao("Đã cập nhật HĐ quá hạn")' },
  ],
  [{ colStart: 0, colEnd: 8, rowStart: 5, rowMid: 19, rowEnd: 29, guard1: 'Xác nhận thu tiền (DA_XAC_NHAN)', guard2: 'Từ chối (TU_CHOI)' }],
  1680,
  { 3: [[6, 17], [20, 28]] },
  [{ beforeRow: 29, label: 'Quét quá hạn (cũng hỗ trợ confirmDirectPayment, remindInvoice, voidInvoice [Chủ trọ])' }]
);

// --- UC09 (3.35 / 3.36) — Sửa prefix maintenance/issues, thêm UserDB.findStaffByFloor & removeObject ---
diagrams['Hinh_3_35_UC09_Class3Lop'] = class3Layer(
  { name: 'MHBaoTriKhachThue', controls: ['txtTieuDeSuCo : Input', 'cbbMucDoUuTien : Select', 'txtMoTaSuCo : TextArea', 'fileAnhSuCo : FileInput', 'btnGuiPhieuBaoTri : Button', 'dgvPhieuBaoTriCuaToi : Table', 'btnXacNhanNghiemThu : Button'], methods: ['+ HienThi()  [GET /maintenance/my-tickets]', '+ btnGuiPhieuBaoTri_Click()', '+ btnXacNhanNghiemThu_Click(id)'] },
  { name: 'MaintenanceService', attrs: ['- ticketDB : MaintenanceTicketDB', '- userDB : UserDB', '- minio : MinIOStorage', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> createTicket(user, payload, file)', '+ <<static>> tenantConfirm(user, ticketId, note)'] },
  [
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> listAll(filter)', '+ <<static>> create(data, client)', '+ <<static>> findById(id)', '+ <<static>> confirm(id)'] },
    { name: 'UserDB', methods: ['+ <<static>> findStaffByFloor(floor, client)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()', '+ <<static>> getMediaUrl()'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> insertEvent(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_36_UC09_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nt: NguoiThueTro', type: 'actor' },
    { label: ': MHBaoTriKhachThue', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': MaintenanceService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': MaintenanceTicketDB', type: 'entity' },
    { label: ': UserDB', type: 'entity' },
    { label: ': Timeline / Audit', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnGuiPhieuBaoTri_Click(payload, file)' },
    { from: 1, to: 3, text: '2: createTicket(user, payload, file)' },
    { from: 3, to: 4, text: '3: putUploadFile("private-evidence", "maintenance/issues", file)' },
    { from: 4, to: 3, text: '4: uploadedKey', ret: true },
    { from: 3, to: 5, text: '5: create(ticketData, tx)' },
    { from: 5, to: 3, text: '6: ticket / lỗi PG -> removeObject()', ret: true },
    { from: 3, to: 6, text: '7: findStaffByFloor(contract.floor, tx)' },
    { from: 6, to: 3, text: '8: floorStaff', ret: true },
    { from: 3, to: 7, text: '9: insertEvent(CREATED) & insertLog(TICKET_CREATED)' },
    { from: 7, to: 3, text: '10: ok', ret: true },
    { from: 3, to: 8, text: '11: create(staffNotification)' },
    { from: 8, to: 3, text: '12: notifOk', ret: true },
    { from: 3, to: 1, text: '13: ticketCreated', ret: true },
    { from: 1, to: 2, text: '14: CapNhatThongBao("Đã gửi phiếu bảo trì")' },
    { from: 0, to: 1, text: '15: btnXacNhanNghiemThu_Click(ticketId)' },
    { from: 1, to: 3, text: '16: tenantConfirm(user, ticketId, note)' },
    { from: 3, to: 5, text: '17: findById(ticketId)' },
    { from: 5, to: 3, text: '18: ticket', ret: true },
    { from: 3, to: 5, text: '19: confirm(ticketId)' },
    { from: 5, to: 3, text: '20: updatedTicket ("HOAN_THANH")', ret: true },
    { from: 3, to: 7, text: '21: insertEvent(TENANT_CONFIRMED) & insertLog(TICKET_CONFIRMED)' },
    { from: 7, to: 3, text: '22: ok', ret: true },
    { from: 3, to: 1, text: '23: daDongPhieuBaoTri', ret: true },
    { from: 1, to: 2, text: '24: CapNhatThongBao("Đã xác nhận nghiệm thu")' },
  ],
  [],
  1680,
  { 3: [[1, 12], [15, 22]] },
  [
    { beforeRow: 0, label: 'Phiên 1: Tạo phiếu sự cố kèm ảnh (nếu lỗi PG gọi MinIOStorage.removeObject)' },
    { beforeRow: 14, label: 'Phiên 2 (sau khi NV tầng duyệt): Người thuê xác nhận nghiệm thu' },
  ]
);

// --- UC10 (3.37 / 3.38) — CHỈ staff (NV tầng) + bổ sung staffApproveCompletion ---
diagrams['Hinh_3_37_UC10_Class3Lop'] = class3Layer(
  { name: 'MHDieuPhoiBaoTri', controls: ['cbbTrangThaiBaoTri : Select', 'cbbKyThuatVien : Select (drag/drop)', 'txtGhiChuDieuPhoi : Input', 'dgvPhieuBaoTri : Table', 'data-staff-app : Button'], methods: ['+ HienThi()  [GET /maintenance/tickets]', '+ btnGanKTV_Click(ticketId)', '+ btnDuyetHoanThanh_Click(ticketId, ok)'] },
  { name: 'MaintenanceService', attrs: ['- userDB : UserDB', '- ticketDB : MaintenanceTicketDB', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> assignTicket(staff, ticketId, techId, note)', '+ <<static>> staffApproveCompletion({ staff, ticketId, approved, note })'] },
  [
    { name: 'UserDB', methods: ['+ <<static>> findById(id)', '+ <<static>> listByRole("technician")'] },
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> listAll(filter)', '+ <<static>> findById(id)', '+ <<static>> assign(id, data)', '+ <<static>> staffApproveCompletion()'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> getMediaUrl(key, userId)'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> insertEvent(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_38_UC10_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv: NhanVienTang', type: 'actor' },
    { label: ': MHDieuPhoiBaoTri', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': MaintenanceService', type: 'control' },
    { label: ': UserDB', type: 'entity' },
    { label: ': MaintenanceTicketDB', type: 'entity' },
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnGanKTV_Click(ticketId, techId, note)' },
    { from: 1, to: 3, text: '2: assignTicket(staff, ticketId, techId, note)' },
    { from: 3, to: 4, text: '3: findById(techId)' },
    { from: 4, to: 3, text: '4: techUser', ret: true },
    { from: 3, to: 1, text: '5: baoLoi("Không phải tài khoản KTV")', ret: true },
    { from: 1, to: 2, text: '6: CapNhatThongBao("Chọn lại kỹ thuật viên")' },
    { from: 3, to: 5, text: '7: findById(ticketId) & assertStaffFloor' },
    { from: 5, to: 3, text: '8: ticket', ret: true },
    { from: 3, to: 5, text: '9: assign(ticketId, { staffId, techId })' },
    { from: 5, to: 3, text: '10: updatedTicket ("DA_PHAN_CONG")', ret: true },
    { from: 3, to: 6, text: '11: insertEvent(ASSIGNED)' },
    { from: 6, to: 3, text: '12: eventOk', ret: true },
    { from: 3, to: 7, text: '13: insertLog(TICKET_ASSIGNED)' },
    { from: 7, to: 3, text: '14: logOk', ret: true },
    { from: 3, to: 8, text: '15: create(techNotification)' },
    { from: 8, to: 3, text: '16: notifOk', ret: true },
    { from: 3, to: 1, text: '17: updatedTicket', ret: true },
    { from: 1, to: 2, text: '18: CapNhatThongBao("Đã phân công KTV")' },
    { from: 0, to: 1, text: '19: btnDuyetHoanThanh_Click(ticketId, approved, note)' },
    { from: 1, to: 3, text: '20: staffApproveCompletion({ staff, ticketId, approved, note })' },
    { from: 3, to: 5, text: '21: findById(ticketId) [CHO_NHAN_VIEN_DUYET]' },
    { from: 5, to: 3, text: '22: ticket', ret: true },
    { from: 3, to: 5, text: '23: staffApproveCompletion(id, approved -> HOAN_THANH / DANG_XU_LY)' },
    { from: 5, to: 3, text: '24: updatedTicket', ret: true },
    { from: 3, to: 6, text: '25: insertEvent(STAFF_APPROVED / STAFF_REJECTED)' },
    { from: 6, to: 3, text: '26: eventOk', ret: true },
    { from: 3, to: 7, text: '27: insertLog(TICKET_STAFF_APPROVED / REJECTED)' },
    { from: 7, to: 3, text: '28: logOk', ret: true },
    { from: 3, to: 8, text: '29: create(tenantOrTechNotification)' },
    { from: 8, to: 3, text: '30: notifOk', ret: true },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 4, rowMid: 6, rowEnd: 18, guard1: 'Tài khoản không phải KTV', guard2: 'KTV hợp lệ' }],
  1680,
  { 3: [[1, 16], [19, 29]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1 (chỉ NV tầng - requireRole(["staff"])): Phân công Kỹ thuật viên' },
    { beforeRow: 18, label: 'Giai đoạn 2 (chỉ NV tầng): Kiểm tra ảnh & duyệt hoàn thành / yêu cầu sửa lại' },
  ]
);

// --- UC11 (3.39 / 3.40) — Đầy đủ findById, UserDB, NotificationMongoDB, removeObject, CHO_NHAN_VIEN_DUYET ---
diagrams['Hinh_3_39_UC11_Class3Lop'] = class3Layer(
  { name: 'MHXuLyKyThuat', controls: ['dgvPhieuDuocGan : Table', 'cbbPhieuKTV : Select', 'txtMoTaKhaoSat : TextArea', 'dgvVatTuDong : Table', 'cbbBenChiuPhiDeXuat : Select', 'btnBatDauXuLy : Button', 'btnGuiBaoGia : Button', 'fileAnhNghiemThu : FileInput', 'btnHoanThanhSuaChua : Button'], methods: ['+ HienThi()', '+ btnBatDauXuLy_Click()', '+ btnGuiBaoGia_Click()', '+ btnHoanThanhSuaChua_Click()'] },
  { name: 'MaintenanceService', attrs: ['- ticketDB : MaintenanceTicketDB', '- userDB : UserDB', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB', '- minio : MinIOStorage'], methods: ['+ <<static>> technicianStart({ user, ticketId, note })', '+ <<static>> technicianQuote({ user, ticketId, note, materials, costBearer })', '+ <<static>> technicianComplete({ user, ticketId, note, file })'] },
  [
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> findById(id)', '+ <<static>> startWork(id)', '+ <<static>> submitQuote(id, data)', '+ <<static>> complete(id, { completion_photo_key })'] },
    { name: 'UserDB', methods: ['+ <<static>> findStaffByFloor(floor)'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> insertEvent(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_40_UC11_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ktv: KyThuatVien', type: 'actor' },
    { label: ': MHXuLyKyThuat', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': MaintenanceService', type: 'control' },
    { label: ': MaintenanceTicketDB', type: 'entity' },
    { label: ': UserDB', type: 'entity' },
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnBatDauXuLy_Click(ticketId, note)' },
    { from: 1, to: 3, text: '2: technicianStart({ user, ticketId, note })' },
    { from: 3, to: 4, text: '3: findById(ticketId) & check ownership' },
    { from: 4, to: 3, text: '4: ticket', ret: true },
    { from: 3, to: 4, text: '5: startWork(ticketId)' },
    { from: 4, to: 3, text: '6: updatedTicket ("DANG_XU_LY")', ret: true },
    { from: 3, to: 6, text: '7: insertEvent(STARTED_NO_MATERIALS)' },
    { from: 6, to: 3, text: '8: eventOk', ret: true },
    { from: 3, to: 1, text: '9: daBatDauSuaChua', ret: true },
    { from: 0, to: 1, text: '10: btnGuiBaoGia_Click(note, materials, costBearer)' },
    { from: 1, to: 3, text: '11: technicianQuote({ user, ticketId, note, materials, costBearer })' },
    { from: 3, to: 4, text: '12: findById(ticketId) & submitQuote(id, { estimated_cost, cost_bearer })' },
    { from: 4, to: 3, text: '13: quotedTicket ("CHO_DUYET_CHI_PHI")', ret: true },
    { from: 3, to: 6, text: '14: insertEvent(QUOTE_SUBMITTED, materials[])' },
    { from: 6, to: 3, text: '15: eventOk', ret: true },
    { from: 3, to: 7, text: '16: insertLog(TICKET_QUOTE_SUBMITTED)' },
    { from: 7, to: 3, text: '17: logOk', ret: true },
    { from: 3, to: 8, text: '18: create(landlordNotification)' },
    { from: 8, to: 3, text: '19: notifOk', ret: true },
    { from: 3, to: 1, text: '20: daGuiBaoGia', ret: true },
    { from: 0, to: 1, text: '21: btnHoanThanhSuaChua_Click(note, file)' },
    { from: 1, to: 3, text: '22: technicianComplete({ user, ticketId, note, file })' },
    { from: 3, to: 4, text: '23: findById(ticketId) & check ownership' },
    { from: 4, to: 3, text: '24: ticket', ret: true },
    { from: 3, to: 9, text: '25: putUploadFile("private-evidence", "maintenance/done", file)' },
    { from: 9, to: 3, text: '26: completionKey', ret: true },
    { from: 3, to: 4, text: '27: complete(id, { completion_photo_key })' },
    { from: 4, to: 3, text: '28: ticket ("CHO_NHAN_VIEN_DUYET")', ret: true },
    { from: 3, to: 5, text: '29: findStaffByFloor(ticket.floor)' },
    { from: 5, to: 3, text: '30: floorStaff', ret: true },
    { from: 3, to: 6, text: '31: insertEvent(COMPLETED_WAITING_STAFF_APPROVAL)' },
    { from: 6, to: 3, text: '32: eventOk', ret: true },
    { from: 3, to: 7, text: '33: insertLog(TICKET_COMPLETED_BY_TECH)' },
    { from: 7, to: 3, text: '34: logOk', ret: true },
    { from: 3, to: 8, text: '35: create(staffApprovalNotif)' },
    { from: 8, to: 3, text: '36: notifOk', ret: true },
    { from: 3, to: 1, text: '37: choNhanVienDuyet ("CHO_NHAN_VIEN_DUYET")', ret: true },
    { from: 1, to: 2, text: '38: CapNhatThongBao("Đã gửi ảnh chờ NV tầng duyệt")' },
  ],
  [],
  1740,
  { 3: [[1, 8], [10, 19], [21, 36]] },
  [
    { beforeRow: 0, label: 'Tùy chọn A: Bắt đầu sửa chữa ngay (không tốn vật tư)' },
    { beforeRow: 9, label: 'Tùy chọn B: Khảo sát & gửi báo giá vật tư cho Chủ trọ' },
    { beforeRow: 20, label: 'Hoàn tất: Tải ảnh nghiệm thu -> CHO_NHAN_VIEN_DUYET (lỗi PG gọi removeObject)' },
  ]
);

// --- UC12 (3.41 / 3.42) — findById + đúng tham số approveCost + 3 nút thực tế ---
diagrams['Hinh_3_41_UC12_Class3Lop'] = class3Layer(
  { name: 'MHDuyetChiPhiBaoTri', controls: ['dgvPhieuChoDuyet : Table', 'txtGhiChuPheDuyet : Input', 'btnDongYChuTroTra [data-app, landlord]', 'btnDongYKhachChiu [data-app, tenant]', 'btnTuChoiBaoGia [data-rej]'], methods: ['+ HienThi()', '+ btnDongY_Click(id, bearer)', '+ btnTuChoiBaoGia_Click(id)'] },
  { name: 'MaintenanceService', attrs: ['- ticketDB : MaintenanceTicketDB', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> landlordApprove(ct, id, ok, bearer, note)'] },
  [
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> findById(id)', '+ <<static>> approveCost(id, { approved, cost_bearer, approved_cost })'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> insertEvent(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_42_UC12_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ct: ChuTro', type: 'actor' },
    { label: ': MHDuyetChiPhiBaoTri', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': MaintenanceService', type: 'control' },
    { label: ': MaintenanceTicketDB', type: 'entity' },
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnDongY_Click(ticketId, cost_bearer, note)' },
    { from: 1, to: 3, text: '2: landlordApprove(ct, ticketId, true, cost_bearer, note)' },
    { from: 3, to: 4, text: '3: findById(ticketId) [kiểm tra CHO_DUYET_CHI_PHI]' },
    { from: 4, to: 3, text: '4: ticket', ret: true },
    { from: 3, to: 4, text: '5: approveCost(id, { approved: true, cost_bearer, approved_cost })' },
    { from: 4, to: 3, text: '6: updatedTicket ("DANG_XU_LY")', ret: true },
    { from: 3, to: 5, text: '7: insertEvent(COST_APPROVED)' },
    { from: 5, to: 3, text: '8: eventOk', ret: true },
    { from: 3, to: 6, text: '9: insertLog(TICKET_COST_APPROVED)' },
    { from: 6, to: 3, text: '10: logOk', ret: true },
    { from: 3, to: 1, text: '11: ketQuaPheDuyet', ret: true },
    { from: 1, to: 2, text: '12: CapNhatThongBao("Đã phê duyệt chi phí")' },
    { from: 0, to: 1, text: '13: btnTuChoiBaoGia_Click(ticketId, note)' },
    { from: 1, to: 3, text: '14: landlordApprove(ct, ticketId, false, null, note)' },
    { from: 3, to: 4, text: '15: approveCost(id, { approved: false, cost_bearer, approved_cost: 0 })' },
    { from: 4, to: 3, text: '16: rejectedTicket ("TU_CHOI")', ret: true },
    { from: 3, to: 5, text: '17: insertEvent(COST_REJECTED)' },
    { from: 5, to: 3, text: '18: eventOk', ret: true },
    { from: 3, to: 6, text: '19: insertLog(TICKET_COST_REJECTED)' },
    { from: 6, to: 3, text: '20: logOk', ret: true },
    { from: 3, to: 1, text: '21: daDongPhieuTuChoi', ret: true },
    { from: 1, to: 2, text: '22: CapNhatThongBao("Đã từ chối báo giá (TU_CHOI)")' },
  ],
  [{ colStart: 0, colEnd: 6, rowStart: 0, rowMid: 12, rowEnd: 22, guard1: 'Phê duyệt chi phí & chốt bên chịu phí', guard2: 'Từ chối báo giá (chuyển TU_CHOI)' }],
  1660,
  { 3: [[1, 10], [13, 20]] }
);

// --- UC13 (3.43 / 3.44) — SỬA TOÀN DIỆN: AdminRoutes (api.js), bỏ updateUserRole, tách MHQuanLyTaiKhoan & MHLuongNhanVien ---
diagrams['Hinh_3_43_UC13_Class3Lop'] = class3Layer(
  [
    { name: 'MHQuanTriHeThong', controls: ['dgvDanhMucPhong : Table', 'txtMaPhong : Input', 'fileAnhPhongCongKhai : FileInput', 'btnLuuPhong : Button', 'dgvBangGiaDichVu : Table'], methods: ['+ HienThi()', '+ btnLuuPhong_Click()', '+ btnLuuBangGia_Click(id, price)'] },
    { name: 'MHQuanLyTaiKhoan', controls: ['dgvTaiKhoan : Table', 'cbbTangPhuTrach : Select', 'chkPermissions : JSONB Checkboxes', 'btnLuuQuyen : Button', 'btnKhoaMoTK : Button', 'btnXoaKhach : Button'], methods: ['+ HienThi()', '+ btnLuuTang_Click()', '+ btnLuuQuyen_Click()', '+ btnXoaKhach_Click()'] },
    { name: 'MHLuongNhanVien', controls: ['inpThangLuong : Month', 'dgvBangLuong : Table', 'btnThanhToanLuong : Button'], methods: ['+ HienThi()', '+ btnThanhToanLuong_Click()'] },
  ],
  { name: 'AdminRoutes (api.js)', attrs: ['- roomDB : RoomDB', '- priceDB : ServicePriceDB', '- userDB : UserDB', '- salaryDB : StaffSalaryDB', '- cashflowDB : CashflowDB', '- audit : AuditLogMongoDB'], methods: ['+ POST/PUT /api/admin/rooms (26 phòng)', '+ PATCH /api/admin/users/:id/permissions', '+ PATCH /api/admin/users/:id/floor', '+ POST /api/admin/salaries/pay'] },
  [
    { name: 'RoomDB', methods: ['+ <<static>> listAll()', '+ <<static>> findById(id)', '+ <<static>> create(data)', '+ <<static>> update(id, data)'] },
    { name: 'ServicePriceDB', methods: ['+ <<static>> listAll()', '+ <<static>> update(id, data)'] },
    { name: 'UserDB', methods: ['+ <<static>> create()', '+ <<static>> updateManagedFloor()', '+ <<static>> setActive()', '+ <<static>> updatePassword()', '+ <<static>> softOrHardDeleteTenant()'] },
    { name: 'StaffSalaryDB', methods: ['+ <<static>> listByMonth(m)', '+ <<static>> paySalary(data)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_44_UC13_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ct: ChuTro', type: 'actor' },
    { label: ': MHQuanTri / TaiKhoan', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': AdminRoutes (api.js)', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': ServicePriceDB', type: 'entity' },
    { label: ': UserDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnLuuPhong_Click(roomData, file)' },
    { from: 1, to: 3, text: '2: POST /api/admin/rooms' },
    { from: 3, to: 4, text: '3: putUploadFile("public-rooms", "rooms", file)' },
    { from: 4, to: 3, text: '4: publicImageKey', ret: true },
    { from: 3, to: 5, text: '5: create({ ...roomData, publicImageKey })' },
    { from: 5, to: 3, text: '6: room / lỗi trùng mã', ret: true },
    { from: 3, to: 4, text: '7: removeObject(publicImageKey)' },
    { from: 4, to: 3, text: '8: removed', ret: true },
    { from: 3, to: 1, text: '9: baoLoi("Mã phòng đã tồn tại")', ret: true },
    { from: 1, to: 2, text: '10: CapNhatThongBao("Không thể thêm phòng")' },
    { from: 3, to: 8, text: '11: insertLog(ROOM_CREATED)' },
    { from: 8, to: 3, text: '12: logOk', ret: true },
    { from: 3, to: 1, text: '13: createdRoom', ret: true },
    { from: 1, to: 2, text: '14: CapNhatThongBao("Thêm phòng thành công")' },
    { from: 0, to: 1, text: '15: btnLuuBangGia_Click(priceId, unit_price)' },
    { from: 1, to: 3, text: '16: PUT /api/admin/service-prices/:id' },
    { from: 3, to: 6, text: '17: listAll() [lấy before_state]' },
    { from: 6, to: 3, text: '18: oldPrices[]', ret: true },
    { from: 3, to: 6, text: '19: update(priceId, { unit_price, updated_by })' },
    { from: 6, to: 3, text: '20: updatedPrice', ret: true },
    { from: 3, to: 8, text: '21: insertLog(SERVICE_PRICE_UPDATED)' },
    { from: 8, to: 3, text: '22: logOk', ret: true },
    { from: 1, to: 2, text: '23: CapNhatThongBao("Đã cập nhật bảng giá")' },
    { from: 0, to: 1, text: '24: [MHQuanLyTaiKhoan] btnLuuTang_Click(userId, floor)' },
    { from: 1, to: 3, text: '25: PATCH /api/admin/users/:id/floor' },
    { from: 3, to: 7, text: '26: updateManagedFloor(userId, floor)' },
    { from: 7, to: 3, text: '27: updatedUser (role KHÓA CỨNG qua Trigger)', ret: true },
    { from: 3, to: 8, text: '28: insertLog(STAFF_FLOOR_ASSIGNED)' },
    { from: 8, to: 3, text: '29: logOk', ret: true },
    { from: 1, to: 2, text: '30: CapNhatThongBao("Đã cập nhật tầng phụ trách")' },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 6, rowMid: 10, rowEnd: 14, guard1: 'Trùng mã phòng (xóa ảnh MinIO)', guard2: 'Hợp lệ' }],
  1680,
  { 3: [[1, 12], [15, 21], [24, 28]] },
  [
    { beforeRow: 0, label: 'Thao tác 1: Thêm phòng trọ mới kèm ảnh công khai' },
    { beforeRow: 14, label: 'Thao tác 2: Điều chỉnh bảng giá dịch vụ gốc' },
    { beforeRow: 23, label: 'Thao tác 3: Phân tầng nhân viên (khóa đổi role API + Trigger SQL; trả lương qua StaffSalaryDB)' },
  ]
);

// --- UC14 (3.45 / 3.46) — AdminRoutes (api.js), Kanban/reassign, opt upload ảnh ---
diagrams['Hinh_3_45_UC14_Class3Lop'] = class3Layer(
  { name: 'MHCongViecVanHanh', controls: ['txtTieuDeCongViec : Input', 'cbbNhanVienThucHien : Select', 'dtpHanHoanThanh : Date', 'btnGiaoViec : Button', 'dgvCongViec : Kanban [data-drop-status]', 'drawerChiTiet [data-dr-st]'], methods: ['+ HienThi()', '+ btnGiaoViec_Click()', '+ changeTaskStatus(taskId, st, file)', '+ reassignTask(taskId, staffId)'] },
  { name: 'AdminRoutes (api.js)', attrs: ['- taskDB : StaffTaskDB', '- userDB : UserDB', '- roomDB : RoomDB', '- notify : NotificationMongoDB', '- audit : AuditLogMongoDB', '- minio : MinIOStorage'], methods: ['+ GET /api/admin/tasks', '+ POST /api/admin/tasks', '+ PATCH /api/admin/tasks/:id/status', '+ PATCH /api/admin/tasks/:id/assign'] },
  [
    { name: 'StaffTaskDB', methods: ['+ <<static>> listAll({ assigned_to })', '+ <<static>> create(data)', '+ <<static>> findById(id)', '+ <<static>> updateStatus(id, opts)', '+ <<static>> reassign(id, assigned_to)'] },
    { name: 'UserDB', methods: ['+ <<static>> listByRole("staff")'] },
    { name: 'RoomDB', methods: ['+ <<static>> listAll({ status: "ALL" })'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile()', '+ <<static>> getMediaUrl()'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_46_UC14_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ct/nv: QuanLy', type: 'actor' },
    { label: ': MHCongViecVanHanh', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': AdminRoutes (api.js)', type: 'control' },
    { label: ': StaffTaskDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnGiaoViec_Click(payload)' },
    { from: 1, to: 3, text: '2: POST /api/admin/tasks' },
    { from: 3, to: 4, text: '3: create(taskData)' },
    { from: 4, to: 3, text: '4: task', ret: true },
    { from: 3, to: 6, text: '5: create(staffNotification)' },
    { from: 6, to: 3, text: '6: notifOk', ret: true },
    { from: 3, to: 7, text: '7: insertLog(TASK_ASSIGNED)' },
    { from: 7, to: 3, text: '8: logOk', ret: true },
    { from: 3, to: 1, text: '9: createdTask', ret: true },
    { from: 1, to: 2, text: '10: CapNhatThongBao("Giao việc thành công")' },
    { from: 0, to: 1, text: '11: changeTaskStatus(taskId, status, file?)' },
    { from: 1, to: 3, text: '12: PATCH /api/admin/tasks/:id/status' },
    { from: 3, to: 4, text: '13: findById(taskId) & check ownership' },
    { from: 4, to: 3, text: '14: task', ret: true },
    { from: 3, to: 5, text: '15: putUploadFile("private-evidence", "tasks", file)' },
    { from: 5, to: 3, text: '16: evidenceKey', ret: true },
    { from: 3, to: 4, text: '17: updateStatus(taskId, { status, evidenceKey })' },
    { from: 4, to: 3, text: '18: updatedTask', ret: true },
    { from: 3, to: 7, text: '19: insertLog(TASK_STATUS_UPDATED)' },
    { from: 7, to: 3, text: '20: logOk', ret: true },
    { from: 1, to: 2, text: '21: CapNhatThongBao("Đã cập nhật tiến độ")' },
    { from: 0, to: 1, text: '22: [Chủ trọ] reassignTask(taskId, newStaffId)' },
    { from: 1, to: 3, text: '23: PATCH /api/admin/tasks/:id/assign' },
    { from: 3, to: 4, text: '24: reassign(taskId, newStaffId)' },
    { from: 4, to: 3, text: '25: updatedTask', ret: true },
    { from: 3, to: 6, text: '26: create(newStaffNotification)' },
    { from: 6, to: 3, text: '27: notifOk', ret: true },
    { from: 3, to: 7, text: '28: insertLog(TASK_REASSIGNED)' },
    { from: 7, to: 3, text: '29: logOk', ret: true },
  ],
  [{ kind: 'opt', colStart: 3, colEnd: 5, rowStart: 14, rowEnd: 16, guard1: 'có tệp ảnh minh chứng (req.file)' }],
  1660,
  { 3: [[1, 8], [11, 19], [22, 28]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1: Chủ trọ giao công việc vận hành mới' },
    { beforeRow: 10, label: 'Giai đoạn 2: Cập nhật tiến độ (kéo-thả Kanban / drawer)' },
    { beforeRow: 21, label: 'Giai đoạn 3: Chủ trọ giao lại việc cho nhân viên khác' },
  ]
);

// --- UC15 (3.47 / 3.48) — Đầy đủ InspectionMongoDB, TicketDB, ContractDB, getMediaUrl, getTodoSummary ---
diagrams['Hinh_3_47_UC15_Class3Lop'] = class3Layer(
  { name: 'MHDashboardVaTraCuu', controls: ['dgvCanhBao48h : Card/Table', 'txtTuKhoaTimKiemMongo : Input', 'cbbLoaiDoiTuong : Select', 'btnTimKiemHopNhat : Button', 'dgvKetQuaTraCuuBody : List', 'cardAuditLog : Timeline'], methods: ['+ HienThi()', '+ btnTimKiemHopNhat_Click()', '+ App.openInspector(type, id)'] },
  { name: 'DashboardService', attrs: ['- roomDB : RoomDB', '- invoiceDB : InvoiceDB', '- contractDB : ContractDB', '- ticketDB : MaintenanceTicketDB', '- inspectDB : InspectionMongoDB', '- timelineDB : TicketTimelineMongoDB', '- auditDB : AuditLogMongoDB', '- minio : MinIOStorage'], methods: ['+ <<static>> getTodoSummary(user)', '+ <<static>> getSummary(user)', '+ <<static>> searchUnified(q, type)', '+ <<static>> inspectEntity(type, id)'] },
  [
    { name: 'RoomDB', methods: ['+ <<static>> listAll()', '+ <<static>> findById(id)', '+ <<static>> getOverduePreparing(48)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> listAll(filter)', '+ <<static>> findById(id)'] },
    { name: 'ContractDB / TicketDB', methods: ['+ <<static>> ContractDB.findById(id)', '+ <<static>> MaintenanceTicketDB.findById(id)'] },
    { name: 'InspectionMongoDB', methods: ['+ <<static>> searchByKeyword(q, limit)', '+ <<static>> findByContractOrRoom()'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> textSearch(q)', '+ <<static>> findByTicketId(id)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> queryLogs(filter)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> getMediaUrl(key, uid, ttl)'] },
  ]
);
diagrams['Hinh_3_48_UC15_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ct: ChuTro', type: 'actor' },
    { label: ': MHDashboardVaTraCuu', type: 'boundary' },
    { label: ': DashboardService', type: 'control' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': InspectionMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: HienThi()' },
    { from: 1, to: 2, text: '2: getSummary(user) & getTodoSummary(user)' },
    { from: 2, to: 3, text: '3: listAll() & getOverduePreparing(48)' },
    { from: 3, to: 2, text: '4: rooms[], overdueRooms[]', ret: true },
    { from: 2, to: 7, text: '5: queryLogs({ limit: 15 })' },
    { from: 7, to: 2, text: '6: recentAuditLogs[]', ret: true },
    { from: 2, to: 1, text: '7: dashboardSummary (hiển thị #dgvCanhBao48h)', ret: true },
    { from: 0, to: 1, text: '8: btnTimKiemHopNhat_Click("R32", "ALL")' },
    { from: 1, to: 2, text: '9: searchUnified("R32", "ALL")' },
    { from: 2, to: 5, text: '10: textSearch("R32")' },
    { from: 5, to: 2, text: '11: matchedTimelines[]', ret: true },
    { from: 2, to: 6, text: '12: searchByKeyword("R32", 15)' },
    { from: 6, to: 2, text: '13: matchedInspections[]', ret: true },
    { from: 2, to: 1, text: '14: searchResults[]', ret: true },
    { from: 0, to: 1, text: '15: App.openInspector("invoice", id)' },
    { from: 1, to: 2, text: '16: inspectEntity("invoice", id)' },
    { from: 2, to: 4, text: '17: findById(id)' },
    { from: 4, to: 2, text: '18: invoiceRecord', ret: true },
    { from: 2, to: 7, text: '19: queryLogs({ pg_ref_type: "invoice", pg_ref_id: id, limit: 20 })' },
    { from: 7, to: 2, text: '20: auditLogs[]', ret: true },
    { from: 2, to: 8, text: '21: getMediaUrl(key, userId, 600)' },
    { from: 8, to: 2, text: '22: hmacMediaUrl', ret: true },
    { from: 2, to: 1, text: '23: { postgresql, mongodb, minio }', ret: true },
    { from: 1, to: 0, text: '24: hienThiHoSoHopNhat', ret: true },
  ],
  [],
  1700,
  { 2: [[1, 6], [8, 13], [15, 22]] },
  [
    { beforeRow: 0, label: 'Bước 1: Tổng quan, thống kê thu chi-lương & cảnh báo quá 48 giờ' },
    { beforeRow: 7, label: 'Bước 2: Tìm kiếm phi cấu trúc trên MongoDB (ticket_timelines + room_inspections)' },
    { beforeRow: 14, label: 'Bước 3: Tra cứu hồ sơ hợp nhất từ cả 3 kho dữ liệu' },
  ]
);

async function renderAll() {
  // Apply unified new-style diagrams (VP BCE, Unified Swimlane + VietQR, 2-Web Architecture, Slide graphics)
  Object.assign(diagrams, buildNewStyleDiagrams());
  // Remove duplicate legacy swimlane entries (Hinh_2_8..2_13) so all activity diagrams use ONE unified style!
  for (const k of Object.keys(diagrams)) {
    if (/^Hinh_2_(8|9|10|11|12|13)_/.test(k)) delete diagrams[k];
  }

  const launchOpts = {
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  };
  if (CHROME_PATH) launchOpts.executablePath = CHROME_PATH;
  const browser = await chromium.launch(launchOpts);
  let count = 0;
  for (const [name, svg] of Object.entries(diagrams)) {
    fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
    const mSvg = svg.match(/<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/);
    const w = Math.ceil(Number(mSvg ? mSvg[1] : 1200));
    const h = Math.ceil(Number(mSvg ? mSvg[2] : 700));
    const dpr = w >= 1900 ? 2 : 3;
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff;overflow:hidden;width:${w}px;height:${h}px;}</style></head><body>${svg}</body></html>`, { waitUntil: 'load' });
    await page.waitForTimeout(30);
    const outPng = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: outPng });
    await page.close();
    count++;
    console.log(`[${count}] Rendered ${name}.png (${w}x${h} @${dpr}x -> ${w * dpr}x${h * dpr})`);
  }
  await browser.close();

  // Keep report_assets/custom_diagrams/ synced with our newly generated Hinh_2_1 & Hinh_2_14 (do NOT overwrite!)
  const CUSTOM_DIR = path.resolve(__dirname, '../report_assets/custom_diagrams');
  if (fs.existsSync(CUSTOM_DIR)) {
    for (const file of ['Hinh_2_1_UC_Nghiep_Vu.png', 'Hinh_2_14_UC_He_Thong.png']) {
      const gen = path.join(OUT, file);
      if (fs.existsSync(gen)) fs.copyFileSync(gen, path.join(CUSTOM_DIR, file));
    }
    console.log('Synced custom_diagrams/ with updated Hinh_2_1 & Hinh_2_14.');
  }

  const h21 = path.join(OUT, 'Hinh_2_1_UC_Nghiep_Vu.png');
  if (fs.existsSync(h21)) {
    fs.copyFileSync(h21, path.join(OUT, 'fig2_1_business_uc.png'));
  }
  console.log(`Done! Rendered ${count} SVG diagrams (+ copied fig2_1_business_uc.png).`);
}

renderAll().catch((err) => { console.error(err); process.exit(1); });
