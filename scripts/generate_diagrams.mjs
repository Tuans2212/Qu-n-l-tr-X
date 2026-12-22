import fs from 'fs';
import path from 'path';
import { chromium } from '../tests/node_modules/playwright-core/index.mjs';

const OUT = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/QuanLyPhongTroX_PTTKHDT_2026/report_assets/diagrams';
const NEW_HINH_2_1 = '/Users/zitdumb/Downloads/OneDrive_1_10-18-2026/use_case_nha_tro_x.png';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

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

  // Mutually exclusive alt fragments
  frags.forEach((alt) => {
    const fx = padX + alt.colStart * colW + 8;
    const fx2 = padX + (alt.colEnd + 1) * colW - 8;
    const fy1 = rowY[alt.rowStart] - 48;
    const fyMid = alt.guard2 ? rowY[alt.rowMid] - 48 : 0;
    const endIdx = Math.min(alt.rowEnd, messages.length);
    const fy2 = (endIdx < messages.length ? rowY[endIdx] - 26 : rowY[messages.length - 1] + 22);
    s += `<rect x="${fx}" y="${fy1}" width="${fx2 - fx}" height="${fy2 - fy1}" fill="#FAF8F5" fill-opacity="0.50" stroke="#1E3A5F" stroke-width="1.65"/>`;
    s += `<polygon points="${fx},${fy1} ${fx + 48},${fy1} ${fx + 48},${fy1 + 16} ${fx + 38},${fy1 + 23} ${fx},${fy1 + 23}" fill="#EDF2F7" stroke="#1E3A5F" stroke-width="1.4"/>`;
    s += `<text x="${fx + 21}" y="${fy1 + 12.5}" text-anchor="middle" dominant-baseline="middle" font-size="12.2" font-weight="bold" fill="#1E3A5F">alt</text>`;
    const gw1 = Math.max(120, alt.guard1.length * 7.0 + 24);
    s += `<rect x="${fx + 54}" y="${fy1 + 2}" width="${gw1}" height="20" rx="3" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.9"/>`;
    s += `<text x="${fx + 63}" y="${fy1 + 12.5}" dominant-baseline="middle" font-size="11.6" font-weight="bold" fill="#991B1B">[${esc(alt.guard1)}]</text>`;
    if (alt.guard2) {
      s += `<line x1="${fx}" y1="${fyMid}" x2="${fx2}" y2="${fyMid}" stroke="#1E3A5F" stroke-width="1.35" stroke-dasharray="6,4"/>`;
      const gw2 = Math.max(120, alt.guard2.length * 7.0 + 24);
      s += `<rect x="${fx + 10}" y="${fyMid + 2}" width="${gw2}" height="20" rx="3" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.9"/>`;
      s += `<text x="${fx + 19}" y="${fyMid + 12.5}" dominant-baseline="middle" font-size="11.6" font-weight="bold" fill="#14532D">[${esc(alt.guard2)}]</text>`;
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
  const fontSizeDB = 11.2;
  const dbWidths = dbs.map((d) => Math.max(185, estTextW([d.name, ...(d.attrs || []), ...d.methods], fontSizeDB - 0.5)));
  const gap = 16;
  const sidePad = 24;
  const totalDbW = dbWidths.reduce((a, b) => a + b, 0) + (dbs.length - 1) * gap;
  const w = Math.max(1220, totalDbW + sidePad * 2);

  const padTop = 26;
  const padBot = 26;
  let s = '';

  const uiW = Math.max(460, estTextW([ui.name, ...ui.controls, ...ui.methods], 12.2) + 26);
  const bizW = Math.max(580, estTextW([biz.name, ...biz.attrs, ...biz.methods], 12.0));

  let cUI;
  let bizY;
  if (extraUI) {
    const ui2W = Math.max(330, estTextW([extraUI.name, ...(extraUI.controls || []), ...extraUI.methods], 12.0) + 24);
    const startX = Math.max(36, Math.floor((w - (uiW + 100 + ui2W)) / 2));
    cUI = classBox(startX, padTop, uiW, ui.name, ui.controls, ui.methods, '', 'boundary', 12.4);
    const cUI2 = classBox(startX + uiW + 100, padTop + 26, ui2W, extraUI.name, extraUI.controls || [], extraUI.methods, '', 'boundary', 12.4);
    bizY = Math.max(cUI.bottom, cUI2.bottom) + 52;
    s += cUI.svg + cUI2.svg;
    s += `<line x1="${cUI.right}" y1="${padTop + 56}" x2="${cUI2.x}" y2="${padTop + 56}" stroke="${MAROON}" stroke-width="1.6" stroke-dasharray="6,4" marker-end="url(#arrOpen)"/>`;
    s += labelTag((cUI.right + cUI2.x) / 2, padTop + 40, 'gọi', MAROON, '#FFFFFF', 12);
  } else {
    cUI = classBox(Math.floor((w - uiW) / 2), padTop, uiW, ui.name, ui.controls, ui.methods, '', 'boundary', 12.4);
    bizY = cUI.bottom + 52;
    s += cUI.svg;
  }

  const cBiz = classBox(Math.floor((w - bizW) / 2), bizY, bizW, biz.name, biz.attrs, biz.methods, '', '', 12.2);
  const dbY = cBiz.bottom + 58;
  let curX = Math.floor((w - totalDbW) / 2);
  const cDBs = dbs.map((d, i) => {
    const box = classBox(curX, dbY, dbWidths[i], d.name, d.attrs || [], d.methods, '', '', fontSizeDB);
    curX += dbWidths[i] + gap;
    return box;
  });
  const totalH = Math.max(...cDBs.map((c) => c.bottom)) + padBot;

  s += `<path d="M ${cUI.cx} ${cUI.bottom} L ${cUI.cx} ${bizY - 24} L ${cBiz.cx} ${bizY - 24} L ${cBiz.cx} ${bizY}" fill="none" stroke="${MAROON}" stroke-width="1.65" marker-start="url(#diamondOpen)"/>`;
  const busY = dbY - 28;
  s += `<line x1="${cBiz.cx}" y1="${cBiz.bottom}" x2="${cBiz.cx}" y2="${busY}" stroke="${MAROON}" stroke-width="1.65" marker-start="url(#diamondOpen)"/>`;
  if (cDBs.length > 1) {
    s += `<line x1="${cDBs[0].cx}" y1="${busY}" x2="${cDBs[cDBs.length - 1].cx}" y2="${busY}" stroke="${MAROON}" stroke-width="1.6"/>`;
  }
  cDBs.forEach((db) => {
    s += `<line x1="${db.cx}" y1="${busY}" x2="${db.cx}" y2="${dbY}" stroke="${MAROON}" stroke-width="1.6"/>`;
  });
  s += cBiz.svg + cDBs.map((c) => c.svg).join('');
  return wrapSvg(w, totalH, s);
}

const diagrams = {};

// ============================================================================
// HÌNH 1.1: CƠ CẤU TỔ CHỨC NHÀ TRỌ X
// ============================================================================
diagrams['Hinh_1_1_CoCauToChuc'] = wrapSvg(960, 420, `
  <rect x="24" y="20" width="912" height="380" rx="10" fill="#FAFCFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="480" y="54" text-anchor="middle" font-size="18" font-weight="bold" fill="#0F172A">CƠ CẤU TỔ CHỨC VẬN HÀNH NHÀ TRỌ X</text>
  <line x1="480" y1="186" x2="480" y2="226" stroke="${MAROON}" stroke-width="2.2"/>
  <line x1="255" y1="226" x2="705" y2="226" stroke="${MAROON}" stroke-width="2.2"/>
  <line x1="255" y1="226" x2="255" y2="254" stroke="${MAROON}" stroke-width="2.2" marker-end="url(#arrOpen)"/>
  <line x1="705" y1="226" x2="705" y2="254" stroke="${MAROON}" stroke-width="2.2" marker-end="url(#arrOpen)"/>
  <rect x="260" y="84" width="440" height="102" rx="8" fill="#FFF4B8" stroke="${MAROON}" stroke-width="2.1"/>
  <text x="480" y="114" text-anchor="middle" font-size="17" font-weight="bold" fill="${DARK_TEXT}">CHỦ TRỌ</text>
  <text x="480" y="140" text-anchor="middle" font-size="13.8" fill="#1E293B">Quản lý chung, cấu hình danh mục phòng &amp; bảng giá dịch vụ,</text>
  <text x="480" y="162" text-anchor="middle" font-size="13.8" fill="#1E293B">phân quyền nhân sự, duyệt chi phí bảo trì &amp; giám sát thu chi</text>
  <rect x="65" y="258" width="380" height="114" rx="8" fill="${CREAM}" stroke="${MAROON}" stroke-width="2"/>
  <text x="255" y="288" text-anchor="middle" font-size="16" font-weight="bold" fill="${DARK_TEXT}">NHÂN VIÊN VẬN HÀNH</text>
  <text x="255" y="314" text-anchor="middle" font-size="13.4" fill="#1E293B">Dẫn khách xem phòng, giữ chỗ, lập hợp đồng bàn giao,</text>
  <text x="255" y="335" text-anchor="middle" font-size="13.4" fill="#1E293B">thanh lý trả phòng &amp; vệ sinh, chốt điện nước, thu ngân,</text>
  <text x="255" y="356" text-anchor="middle" font-size="13.4" fill="#1E293B">tiếp nhận điều phối bảo trì &amp; thực hiện việc được giao</text>
  <rect x="515" y="258" width="380" height="114" rx="8" fill="${CREAM}" stroke="${MAROON}" stroke-width="2"/>
  <text x="705" y="288" text-anchor="middle" font-size="16" font-weight="bold" fill="${DARK_TEXT}">KỸ THUẬT VIÊN BẢO TRÌ</text>
  <text x="705" y="316" text-anchor="middle" font-size="13.4" fill="#1E293B">Nhận phân công phiếu sự cố, khảo sát thực tế tại phòng,</text>
  <text x="705" y="339" text-anchor="middle" font-size="13.4" fill="#1E293B">lập báo giá vật tư đề xuất bên chịu phí,</text>
  <text x="705" y="362" text-anchor="middle" font-size="13.4" fill="#1E293B">tiến hành sửa chữa &amp; bàn giao hình ảnh hoàn thành</text>
`);

// ============================================================================
// HÌNH 2.2 – 2.7: 6 SƠ ĐỒ HOẠT ĐỘNG THUẦN
// ============================================================================
diagrams['Hinh_2_2_Activity_DangKyThuePhong'] = wrapSvg(920, 680, `
  ${startNode(310, 36)}
  <line x1="310" y1="48" x2="310" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 102, 370, 50, 'Tiếp nhận nhu cầu & Dẫn khách xem phòng')}
  <line x1="310" y1="127" x2="310" y2="162" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(310, 186, 34, 21, 'Chọn được phòng?')}
  <line x1="344" y1="186" x2="564" y2="186" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(454, 170, '[Không chọn được]', MAROON, '#FFFFFF', 12.6)}
  ${endNode(580, 186)}
  <line x1="310" y1="207" x2="310" y2="250" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(246, 228, '[Đồng ý thuê]', '#14532D', '#FFFFFF', 12.6)}
  ${actNode(310, 276, 390, 50, 'Đặt giữ chỗ, thống nhất giá & phí dịch vụ')}
  <line x1="310" y1="301" x2="310" y2="334" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 360, 360, 50, 'Người thuê trọ đóng tiền đặt cọc giữ phòng')}
  <line x1="310" y1="385" x2="310" y2="420" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(310, 444, 34, 21, 'Đã đóng đủ cọc?')}
  <line x1="344" y1="444" x2="568" y2="444" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(456, 428, '[Chưa đủ cọc]', MAROON, '#FFFFFF', 12.6)}
  ${actNode(725, 444, 310, 52, 'Hủy phiếu giữ chỗ & mở lại phòng trống')}
  <line x1="725" y1="470" x2="725" y2="622" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${endNode(725, 638)}
  <line x1="310" y1="465" x2="310" y2="508" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(252, 486, '[Đủ cọc]', '#14532D', '#FFFFFF', 12.6)}
  ${actNode(310, 534, 390, 50, 'Lập hợp đồng thuê & biên bản bàn giao phòng')}
  <line x1="310" y1="559" x2="310" y2="584" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 608, 380, 48, 'Ký hợp đồng, bàn giao chìa khóa & nhận phòng')}
  <line x1="310" y1="632" x2="310" y2="646" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(310, 660)}
`);

diagrams['Hinh_2_3_Activity_ChotDienNuoc'] = wrapSvg(920, 620, `
  ${startNode(310, 36)}
  <line x1="310" y1="48" x2="310" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 102, 390, 50, 'Chụp ảnh & ghi chỉ số điện nước từng phòng')}
  <line x1="310" y1="127" x2="310" y2="160" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 186, 370, 50, 'Đối chiếu chỉ số mới với chỉ số kỳ trước')}
  <line x1="310" y1="211" x2="310" y2="246" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(310, 270, 34, 21, 'Chỉ số hợp lệ?')}
  <line x1="344" y1="270" x2="578" y2="270" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(460, 254, '[Sai lệch / bất thường]', MAROON, '#FFFFFF', 12.2)}
  ${actNode(735, 270, 306, 56, 'Phối hợp người thuê kiểm tra lại đồng hồ')}
  <path d="M 735 242 L 735 102 L 508 102" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(622, 86, '[Cập nhật lại]', MAROON, '#FFFFFF', 12.4)}
  <line x1="310" y1="291" x2="310" y2="334" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(252, 312, '[Hợp lệ]', '#14532D', '#FFFFFF', 12.6)}
  ${actNode(310, 360, 410, 52, 'Tính tiền phòng, điện nước, dịch vụ & phụ phí BT')}
  <line x1="310" y1="386" x2="310" y2="418" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 444, 370, 50, 'Lập hóa đơn tiền phòng hàng tháng')}
  <line x1="310" y1="469" x2="310" y2="502" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 528, 370, 50, 'Gửi hóa đơn đến người thuê trọ')}
  <line x1="310" y1="553" x2="310" y2="578" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(310, 594)}
`);

diagrams['Hinh_2_4_Activity_ThanhToan'] = wrapSvg(920, 620, `
  ${startNode(310, 36)}
  <line x1="310" y1="48" x2="310" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 102, 385, 50, 'Thực hiện Chốt điện nước & Lập hóa đơn')}
  <line x1="310" y1="127" x2="310" y2="160" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 188, 405, 54, 'Người thuê kiểm tra, chuyển khoản & gửi biên lai')}
  <line x1="310" y1="215" x2="310" y2="248" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 274, 380, 50, 'Đối chiếu giao dịch với sao kê ngân hàng')}
  <line x1="310" y1="299" x2="310" y2="334" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(310, 358, 34, 21, 'Khớp sao kê?')}
  <line x1="344" y1="358" x2="578" y2="358" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(460, 342, '[Chưa khớp / thiếu]', MAROON, '#FFFFFF', 12.2)}
  ${actNode(735, 358, 306, 56, 'Yêu cầu gửi lại biên lai / đóng bổ sung')}
  <path d="M 735 330 L 735 188 L 516 188" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  <line x1="310" y1="379" x2="310" y2="420" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(252, 400, '[Đã khớp]', '#14532D', '#FFFFFF', 12.6)}
  ${actNode(310, 446, 380, 50, 'Xác nhận thu tiền & gạch nợ hóa đơn')}
  <line x1="310" y1="471" x2="310" y2="504" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(310, 530, 380, 50, 'Gửi xác nhận hoàn tất cho người thuê trọ')}
  <line x1="310" y1="555" x2="310" y2="578" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(310, 594)}
`);

// HÌNH 2.5: Bổ sung nhánh Chủ trọ từ chối báo giá (khớp UC12 & Bảng 2.4 A2.2)
diagrams['Hinh_2_5_Activity_BaoTri'] = wrapSvg(1020, 740, `
  ${startNode(315, 36)}
  <line x1="315" y1="48" x2="315" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(315, 102, 390, 50, 'Người thuê trọ báo hỏng thiết bị kèm ảnh')}
  <line x1="315" y1="127" x2="315" y2="160" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(315, 186, 395, 50, 'Tiếp nhận & điều phối kỹ thuật viên khảo sát')}
  <line x1="315" y1="211" x2="315" y2="246" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(315, 270, 34, 21, 'Cần thay vật tư?')}

  <line x1="349" y1="270" x2="578" y2="270" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(460, 254, '[Cần vật tư]', MAROON, '#FFFFFF', 12.2)}
  ${actNode(745, 270, 330, 56, 'Lập báo giá vật tư & đề xuất bên chịu phí')}
  <line x1="745" y1="298" x2="745" y2="334" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${actNode(745, 362, 326, 52, 'Chủ trọ xem xét báo giá & bên chịu phí')}
  <line x1="745" y1="388" x2="745" y2="416" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${decNode(745, 440, 34, 21, 'Duyệt báo giá?', 12.0, 'bottom')}

  <!-- Từ chối báo giá -> quay lại khảo sát lập lại báo giá -->
  <path d="M 779 440 L 968 440 L 968 270 L 912 270" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(895, 424, '[Từ chối]', MAROON, '#FFFFFF', 11.8)}
  ${labelTag(962, 355, '[Báo giá lại]', MAROON, '#FFFFFF', 11.4)}

  <!-- Đồng ý báo giá -> hội tụ vào sửa chữa -->
  <path d="M 711 440 L 510 440" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(612, 424, '[Đồng ý]', '#14532D', '#FFFFFF', 12.0)}

  <line x1="315" y1="291" x2="315" y2="412" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(244, 348, '[Không cần]', '#14532D', '#FFFFFF', 12.2)}
  ${actNode(315, 440, 385, 50, 'Kỹ thuật viên sửa chữa & chụp ảnh hoàn thành')}
  <line x1="315" y1="465" x2="315" y2="498" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(315, 524, 385, 50, 'Người thuê kiểm tra thực tế & nghiệm thu')}
  <line x1="315" y1="549" x2="315" y2="582" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(315, 606, 34, 21, 'Bên chịu chi phí?')}

  <path d="M 281 606 L 165 606 L 165 642" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(212, 590, '[Chủ trọ chịu]', '#14532D', '#FFFFFF', 11.8)}
  ${actNode(165, 668, 280, 48, 'Chủ trọ quyết toán chi phí bảo trì', 13.2)}

  <path d="M 349 606 L 495 606 L 495 642" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(440, 590, '[Người thuê chịu]', MAROON, '#FFFFFF', 11.8)}
  ${actNode(495, 668, 290, 48, 'Cộng phụ phí vào hóa đơn kỳ sau', 13.2)}

  <path d="M 165 692 L 165 718 L 298 718" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  <path d="M 495 692 L 495 718 L 332 718" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${endNode(315, 718)}
`);

// HÌNH 2.6: Giãn khoảng cách sạch sẽ, không chồng hộp
diagrams['Hinh_2_6_Activity_TraPhong'] = wrapSvg(1020, 790, `
  ${startNode(380, 34)}
  <line x1="380" y1="46" x2="380" y2="74" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(380, 100, 420, 50, 'Người thuê thông báo gia hạn hoặc trả phòng')}
  <line x1="380" y1="125" x2="380" y2="158" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(380, 182, 34, 21, 'Loại yêu cầu?')}

  <line x1="414" y1="182" x2="658" y2="182" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(536, 166, '[Gia hạn]', '#14532D', '#FFFFFF', 12.2)}
  ${actNode(820, 182, 320, 56, 'Thỏa thuận thời hạn mới & ký phụ lục gia hạn', 13.2)}
  <path d="M 820 210 L 820 756 L 396 756" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>

  <line x1="380" y1="203" x2="380" y2="246" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(316, 226, '[Trả phòng]', MAROON, '#FFFFFF', 12.2)}
  ${actNode(380, 272, 400, 50, 'Đối chiếu thời hạn, điều khoản hợp đồng')}
  <line x1="380" y1="297" x2="380" y2="330" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(380, 358, 430, 52, 'Kiểm kê tài sản, chốt điện nước cuối & tính khấu trừ', 13.4)}
  <line x1="380" y1="384" x2="380" y2="418" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(380, 442, 34, 21, 'Tiền cọc >= Tổng chi phí?')}

  <path d="M 346 442 L 190 442 L 190 482" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(258, 426, '[Đủ cọc]', '#14532D', '#FFFFFF', 12.0)}
  ${actNode(190, 508, 310, 50, 'Khấu trừ chi phí & hoàn trả tiền cọc dư', 13.2)}

  <path d="M 414 442 L 580 442 L 580 482" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(510, 426, '[Thiếu cọc / vi phạm]', MAROON, '#FFFFFF', 11.8)}
  ${actNode(580, 508, 316, 50, 'Giữ tiền cọc & thu thêm khoản chênh lệch', 13.2)}

  <path d="M 190 533 L 190 562 L 380 562 L 380 582" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  <path d="M 580 533 L 580 562 L 380 562" fill="none" stroke="${MAROON}" stroke-width="1.7"/>

  ${actNode(380, 608, 410, 48, 'Ký biên bản thanh lý & thu hồi chìa khóa', 13.6)}
  <line x1="380" y1="632" x2="380" y2="660" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(380, 686, 430, 48, 'Kiểm tra vệ sinh đạt chuẩn, chụp ảnh & mở lại phòng', 13.2)}
  <line x1="380" y1="710" x2="380" y2="740" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(380, 756)}
`);

// HÌNH 2.7: Bổ sung nút quyết định & vòng lặp A3 "Thực hiện lại" (Bảng 2.6)
diagrams['Hinh_2_7_Activity_QuanTriVanHanh'] = wrapSvg(960, 660, `
  ${startNode(330, 34)}
  <line x1="330" y1="46" x2="330" y2="76" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 104, 460, 52, 'Cập nhật danh mục phòng, bảng giá dịch vụ & phân công nhân sự', 13.2)}
  <line x1="330" y1="130" x2="330" y2="162" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 190, 460, 52, 'Chủ trọ lập danh sách & giao việc vận hành định kỳ', 13.2)}
  <line x1="330" y1="216" x2="330" y2="248" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 276, 460, 54, 'Nhân viên vận hành thực hiện & cập nhật tiến độ kèm minh chứng', 13.0)}
  <line x1="330" y1="303" x2="330" y2="342" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${decNode(330, 366, 36, 22, 'Đạt yêu cầu?')}

  <!-- Nhánh A3: Chưa đạt -> yêu cầu làm lại -->
  <line x1="366" y1="366" x2="600" y2="366" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(482, 350, '[Chưa đạt / trễ hạn]', MAROON, '#FFFFFF', 11.8)}
  ${actNode(760, 366, 316, 56, 'Chủ trọ yêu cầu thực hiện lại & báo cáo bổ sung', 12.8)}
  <path d="M 760 338 L 760 276 L 562 276" fill="none" stroke="${MAROON}" stroke-width="1.7" marker-end="url(#arrOpen)"/>
  ${labelTag(662, 260, '[Thực hiện lại]', MAROON, '#FFFFFF', 11.8)}

  <line x1="330" y1="388" x2="330" y2="434" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${labelTag(262, 412, '[Đạt yêu cầu]', '#14532D', '#FFFFFF', 12.0)}
  ${actNode(330, 462, 480, 54, 'Chủ trọ theo dõi tình trạng phòng chờ dọn, công nợ & thu chi', 13.2)}
  <line x1="330" y1="489" x2="330" y2="526" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${actNode(330, 554, 440, 48, 'Lưu trữ báo cáo định kỳ & điều chỉnh kế hoạch vận hành', 13.2)}
  <line x1="330" y1="578" x2="330" y2="612" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrOpen)"/>
  ${endNode(330, 628)}
`);

// ============================================================================
// HÌNH 2.8 – 2.13: 6 SWIMLANE
// ============================================================================
diagrams['Hinh_2_8_Swimlane_DangKyThuePhong'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 0.92 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.56 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.88, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 108, type: 'start' },
    { id: 'a1', lane: 0, y: 176, label: 'Xem phòng trống & gửi yêu cầu giữ chỗ', h: 54 },
    { id: 'a2', lane: 1, y: 176, label: 'Kiểm tra phòng trống, thống nhất giá & lập giữ chỗ', h: 56, w: 340 },
    { id: 'd1', lane: 1, y: 266, type: 'dec', label: 'Phòng còn trống?' },
    { id: 'a3', lane: 0, y: 356, label: 'Đóng tiền đặt cọc giữ phòng', h: 52 },
    { id: 'd2', lane: 1, y: 356, type: 'dec', label: 'Đủ cọc đúng hạn?' },
    { id: 'a4', lane: 1, y: 454, label: 'Xác nhận cọc & lập hợp đồng thuê', h: 52, w: 265, dx: -150 },
    { id: 'aCancel', lane: 1, y: 454, label: 'Hủy giữ chỗ & mở phòng trống', h: 52, w: 265, dx: 150 },
    { id: 'eCancel', lane: 1, y: 548, type: 'end', dx: 150 },
    { id: 'a5', lane: 1, y: 548, label: 'Lập biên bản bàn giao & giao chìa khóa', h: 52, w: 280, dx: -150 },
    { id: 'a6', lane: 0, y: 548, label: 'Ký hợp đồng & nhận bàn giao phòng', h: 52 },
    { id: 'e', lane: 0, y: 632, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'r', ts: 'l' },
    { from: 'a2', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a1', fs: 'l', ts: 'b', mid: [[415, 'sy'], [415, 232], ['ex', 232]], label: '[Đã giữ]', lx: 334, ly: 232 },
    { from: 'd1', to: 'a3', fs: 'b', ts: 't', mid: [['sx', 302], ['ex', 302]], label: '[Còn trống]', lx: 492, ly: 302 },
    { from: 'a3', to: 'd2', fs: 'r', ts: 'l' },
    { from: 'd2', to: 'aCancel', fs: 'r', ts: 't', mid: [['ex', 'sy']], label: '[Chưa đủ cọc]', lx: 850, ly: 356 },
    { from: 'aCancel', to: 'eCancel', fs: 'b', ts: 't' },
    { from: 'd2', to: 'a4', fs: 'b', ts: 't', mid: [['sx', 402], ['ex', 402]], label: '[Đủ cọc]', lx: 632, ly: 402 },
    { from: 'a4', to: 'a5', fs: 'b', ts: 't' },
    { from: 'a5', to: 'a6', fs: 'l', ts: 'r' },
    { from: 'a6', to: 'e', fs: 'b', ts: 't' },
    { from: 'e1', to: 'a2', fs: 'l', ts: 'r', obj: true, mid: [[1020, 152], [1020, 162]] },
    { from: 'a2', to: 'e2', fs: 'r', ts: 'l', obj: true, mid: [[1006, 188], [1006, 250]] },
    { from: 'a4', to: 'e3', fs: 'b', ts: 'l', obj: true, mid: [['sx', 498], [1022, 498], [1022, 'ey']] },
    { from: 'a5', to: 'e4', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 152, label: ':Danh sách phòng' },
    { id: 'e2', y: 250, label: ':Phiếu giữ chỗ' },
    { id: 'e3', y: 408, label: ':Hợp đồng thuê phòng' },
    { id: 'e4', y: 548, label: ':Biên bản bàn giao' },
  ],
  1460, 686
);

diagrams['Hinh_2_9_Swimlane_ChotDienNuoc'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 1.05 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.25 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.95, entity: true },
  ],
  [
    { id: 's', lane: 1, y: 108, type: 'start' },
    { id: 'a1', lane: 1, y: 178, label: 'Chụp ảnh & ghi chỉ số điện nước mới', h: 52 },
    { id: 'd1', lane: 1, y: 274, type: 'dec', label: 'Chỉ số hợp lệ?' },
    { id: 'a2', lane: 0, y: 274, label: 'Phối hợp kiểm tra lại đồng hồ điện nước', h: 54 },
    { id: 'a3', lane: 1, y: 382, label: 'Tính tiền phòng, điện nước, dịch vụ & lập hóa đơn', h: 58 },
    { id: 'a4', lane: 1, y: 482, label: 'Gửi hóa đơn tháng cho người thuê', h: 50 },
    { id: 'a5', lane: 0, y: 482, label: 'Nhận hóa đơn tiền phòng hàng tháng', h: 52 },
    { id: 'e', lane: 0, y: 568, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a2', fs: 'l', ts: 'r', label: '[Sai lệch]', lx: 524, ly: 258 },
    { from: 'a2', to: 'a1', fs: 't', ts: 'l', mid: [['sx', 'ey']], label: '[Chốt lại]', lx: 380, ly: 162 },
    { from: 'd1', to: 'a3', fs: 'b', ts: 't', label: '[Hợp lệ]', lx: 760, ly: 324 },
    { from: 'a3', to: 'a4', fs: 'b', ts: 't' },
    { from: 'a4', to: 'a5', fs: 'l', ts: 'r' },
    { from: 'a5', to: 'e', fs: 'b', ts: 't' },
    { from: 'a1', to: 'e1', fs: 'r', ts: 'l', obj: true },
    { from: 'e2', to: 'a3', fs: 'l', ts: 'r', obj: true },
    { from: 'a4', to: 'e3', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 178, label: ':Sổ chỉ số điện nước' },
    { id: 'e2', y: 382, label: ':Hợp đồng thuê phòng' },
    { id: 'e3', y: 482, label: ':Hóa đơn tháng' },
  ],
  1360, 624
);

diagrams['Hinh_2_10_Swimlane_ThanhToan'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 1.05 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.25 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.95, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 108, type: 'start' },
    { id: 'a1', lane: 0, y: 184, label: 'Kiểm tra hóa đơn, chuyển khoản ngân hàng & gửi ảnh biên lai', h: 60 },
    { id: 'a2', lane: 1, y: 184, label: 'Đối chiếu giao dịch với sao kê ngân hàng', h: 56 },
    { id: 'd1', lane: 1, y: 294, type: 'dec', label: 'Khớp sao kê?' },
    { id: 'a3', lane: 0, y: 294, label: 'Gửi lại biên lai / đóng bổ sung phần thiếu', h: 56 },
    { id: 'a4', lane: 1, y: 416, label: 'Xác nhận thu tiền, gạch nợ & gửi xác nhận hoàn tất', h: 56 },
    { id: 'a5', lane: 0, y: 416, label: 'Nhận xác nhận hoàn tất thanh toán', h: 52 },
    { id: 'e', lane: 0, y: 506, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'r', ts: 'l' },
    { from: 'a2', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a3', fs: 'l', ts: 'r', label: '[Chưa khớp]', lx: 508, ly: 278 },
    { from: 'a3', to: 'a1', fs: 't', ts: 'b' },
    { from: 'd1', to: 'a4', fs: 'b', ts: 't', label: '[Đã khớp]', lx: 760, ly: 350 },
    { from: 'a4', to: 'a5', fs: 'l', ts: 'r' },
    { from: 'a5', to: 'e', fs: 'b', ts: 't' },
    { from: 'e1', to: 'a2', fs: 'l', ts: 'r', obj: true },
    { from: 'e2', to: 'a2', fs: 'l', ts: 'r', obj: true, mid: [[958, 294], [958, 198]] },
    { from: 'a4', to: 'e3', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 174, label: ':Hóa đơn tháng' },
    { id: 'e2', y: 294, label: ':Sao kê ngân hàng' },
    { id: 'e3', y: 416, label: ':Biên lai thanh toán' },
  ],
  1360, 560
);

// HÌNH 2.11: Bổ sung quyết định Chủ trọ duyệt báo giá & vòng lặp từ chối
diagrams['Hinh_2_11_Swimlane_BaoTri'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 0.94 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 0.96 },
    { title: 'ktv : Kỹ thuật viên', sub: '(Business Worker)', w: 1.02 },
    { title: 'ct : Chủ trọ', sub: '(Business Worker)', w: 0.94 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.92, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 108, type: 'start' },
    { id: 'a1', lane: 0, y: 180, label: 'Báo hỏng thiết bị kèm ảnh hiện trường', h: 56, fs: 11.8 },
    { id: 'a2', lane: 1, y: 180, label: 'Tiếp nhận & điều phối KTV xử lý', h: 56, fs: 11.8 },
    { id: 'a3', lane: 2, y: 180, label: 'Khảo sát thực tế sự cố tại phòng', h: 56, fs: 11.8 },
    { id: 'd1', lane: 2, y: 272, type: 'dec', label: 'Cần vật tư?' },
    { id: 'a4', lane: 2, y: 368, label: 'Lập báo giá vật tư & đề xuất bên chịu', h: 56, fs: 11.6 },
    { id: 'a5', lane: 3, y: 368, label: 'Xem xét báo giá & chọn bên chịu phí', h: 56, fs: 11.6 },
    { id: 'dApprove', lane: 3, y: 460, type: 'dec', label: 'Duyệt giá?', lpos: 'bottom' },
    { id: 'a6', lane: 2, y: 544, label: 'Sửa chữa & chụp ảnh hoàn thành', h: 56, fs: 11.8 },
    { id: 'a7', lane: 0, y: 544, label: 'Kiểm tra thực tế & xác nhận nghiệm thu', h: 56, fs: 11.8 },
    { id: 'a8', lane: 3, y: 636, label: 'Quyết toán chi phí / cộng hóa đơn', h: 54, fs: 11.8 },
    { id: 'e', lane: 3, y: 710, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'r', ts: 'l' },
    { from: 'a2', to: 'a3', fs: 'r', ts: 'l' },
    { from: 'a3', to: 'd1', fs: 'b', ts: 't' },
    { from: 'd1', to: 'a4', fs: 'b', ts: 't', label: '[Có]', lx: 806, ly: 318 },
    { from: 'd1', to: 'a6', fs: 'l', ts: 't', mid: [[636, 'sy'], [636, 488], ['ex', 488]], label: '[Không]', lx: 668, ly: 382 },
    { from: 'a4', to: 'a5', fs: 'r', ts: 'l' },
    { from: 'a5', to: 'dApprove', fs: 'b', ts: 't' },
    { from: 'dApprove', to: 'a4', fs: 'l', ts: 'b', mid: [['ex', 'sy']], label: '[Từ chối / báo lại]', lx: 966, ly: 444 },
    { from: 'dApprove', to: 'a6', fs: 'b', ts: 'r', mid: [['sx', 'ey']], label: '[Đồng ý]', lx: 1038, ly: 528 },
    { from: 'a6', to: 'a7', fs: 'l', ts: 'r' },
    { from: 'a7', to: 'a8', fs: 'b', ts: 'l', mid: [['sx', 'ey']] },
    { from: 'a8', to: 'e', fs: 'b', ts: 't' },
    { from: 'a2', to: 'e1', fs: 't', ts: 'l', obj: true, mid: [['sx', 124], [1268, 124], [1268, 'ey']] },
    { from: 'a5', to: 'e2', fs: 'r', ts: 'l', obj: true },
    { from: 'a8', to: 'e3', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 180, label: ':Phiếu bảo trì', fs: 12 },
    { id: 'e2', y: 368, label: ':Báo giá vật tư', fs: 12 },
    { id: 'e3', y: 636, label: ':Hóa đơn / Chi phí bảo trì', fs: 11.4 },
  ],
  1600, 760
);

// HÌNH 2.12: SỬA LỖI LOGIC — Cả hai nhánh [Đủ cọc] & [Thiếu cọc] đều qua "Ký thanh lý & trả chìa khóa"!
diagrams['Hinh_2_12_Swimlane_TraPhong'] = buildSwimlane(
  [
    { title: 'Người thuê trọ', sub: '(Business Actor)', w: 0.92 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.62 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.86, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 100, type: 'start' },
    { id: 'a1', lane: 0, y: 168, label: 'Thông báo gia hạn hoặc trả phòng', h: 52 },
    { id: 'dReq', lane: 1, y: 168, type: 'dec', label: 'Loại yêu cầu?' },
    { id: 'a2', lane: 1, y: 264, label: 'Đối chiếu thời hạn & điều khoản HĐ', h: 52, w: 268, dx: -140 },
    { id: 'aExt', lane: 1, y: 264, label: 'Thỏa thuận & ký phụ lục gia hạn HĐ', h: 52, w: 268, dx: 156 },
    { id: 'eExt', lane: 1, y: 336, type: 'end', dx: 156 },
    { id: 'a3', lane: 1, y: 358, label: 'Kiểm kê, chốt điện nước cuối & tính khấu trừ', h: 52, w: 300, dx: -140 },
    { id: 'dDep', lane: 1, y: 446, type: 'dec', label: 'Đủ cọc?', dx: -140 },
    { id: 'aRefund', lane: 1, y: 530, label: 'Khấu trừ & hoàn trả cọc dư', h: 48, w: 255, dx: -156 },
    { id: 'aExtra', lane: 1, y: 530, label: 'Giữ cọc & thu chênh lệch', h: 48, w: 245, dx: 146 },
    { id: 'a4', lane: 0, y: 616, label: 'Ký biên bản thanh lý & trả chìa khóa', h: 54 },
    { id: 'a5', lane: 1, y: 696, label: 'Kiểm tra vệ sinh, chụp ảnh & mở lại phòng trống', h: 52, w: 380, dx: -10 },
    { id: 'e', lane: 1, y: 766, type: 'end', dx: -10 },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'dReq', fs: 'r', ts: 'l' },
    { from: 'dReq', to: 'aExt', fs: 'r', ts: 't', mid: [['ex', 'sy']], label: '[Gia hạn]', lx: 862, ly: 168 },
    { from: 'aExt', to: 'eExt', fs: 'b', ts: 't' },
    { from: 'dReq', to: 'a2', fs: 'b', ts: 't', mid: [['sx', 214], ['ex', 214]], label: '[Trả phòng]', lx: 642, ly: 214 },
    { from: 'a2', to: 'a3', fs: 'b', ts: 't' },
    { from: 'a3', to: 'dDep', fs: 'b', ts: 't' },
    { from: 'dDep', to: 'aRefund', fs: 'b', ts: 't', mid: [['sx', 484], ['ex', 484]], label: '[Đủ cọc]', lx: 562, ly: 484 },
    { from: 'dDep', to: 'aExtra', fs: 'r', ts: 't', mid: [['ex', 'sy']], label: '[Thiếu cọc]', lx: 794, ly: 446 },
    // Cả hai nhánh Đủ cọc và Thiếu cọc đều hội tụ về a4 (Ký thanh lý & trả chìa khóa)
    { from: 'aRefund', to: 'a4', fs: 'b', ts: 'r', mid: [['sx', 606], ['ex', 606]] },
    { from: 'aExtra', to: 'a4', fs: 'b', ts: 'r', mid: [['sx', 626], ['ex', 626]] },
    { from: 'a4', to: 'a5', fs: 'b', ts: 'l', mid: [['sx', 'ey']] },
    { from: 'a5', to: 'e', fs: 'b', ts: 't' },
    // Object flows (routed cleanly right side)
    { from: 'e1', to: 'aExt', fs: 'l', ts: 'r', obj: true },
    { from: 'a3', to: 'e2', fs: 'r', ts: 'l', obj: true, mid: [[1080, 358], [1080, 390]] },
    { from: 'a5', to: 'e3', fs: 'r', ts: 'l', obj: true },
  ],
  [
    { id: 'e1', y: 264, label: ':Hợp đồng thuê phòng' },
    { id: 'e2', y: 390, label: ':Biên bản kiểm kê thanh lý' },
    { id: 'e3', y: 696, label: ':Danh sách phòng' },
  ],
  1480, 816
);

// HÌNH 2.13: Swimlane Quản trị vận hành — thêm nhánh A3 "Yêu cầu thực hiện lại"
diagrams['Hinh_2_13_Swimlane_QuanTriVanHanh'] = buildSwimlane(
  [
    { title: 'ct : Chủ trọ', sub: '(Business Worker)', w: 1.08 },
    { title: 'nv : Nhân viên vận hành', sub: '(Business Worker)', w: 1.24 },
    { title: 'Thực thể nghiệp vụ', sub: '(Business Entities)', w: 0.96, entity: true },
  ],
  [
    { id: 's', lane: 0, y: 106, type: 'start' },
    { id: 'a1', lane: 0, y: 176, label: 'Cập nhật danh mục phòng, bảng giá & phân quyền', h: 54 },
    { id: 'a2', lane: 0, y: 278, label: 'Lập & giao công việc vận hành định kỳ', h: 54 },
    { id: 'a3', lane: 1, y: 278, label: 'Thực hiện công việc & báo cáo tiến độ', h: 54 },
    { id: 'dOk', lane: 0, y: 380, type: 'dec', label: 'Đạt yêu cầu?' },
    { id: 'aRework', lane: 1, y: 380, label: 'Nhận yêu cầu làm lại & bổ sung minh chứng', h: 54 },
    { id: 'a4', lane: 0, y: 492, label: 'Theo dõi tình trạng phòng chờ dọn & tổng hợp thu chi', h: 58 },
    { id: 'e', lane: 0, y: 582, type: 'end' },
  ],
  [
    { from: 's', to: 'a1', fs: 'b', ts: 't' },
    { from: 'a1', to: 'a2', fs: 'b', ts: 't' },
    { from: 'a2', to: 'a3', fs: 'r', ts: 'l' },
    { from: 'a3', to: 'dOk', fs: 'b', ts: 't', mid: [['sx', 330], ['ex', 330]] },
    { from: 'dOk', to: 'aRework', fs: 'r', ts: 'l', label: '[Chưa đạt]', lx: 500, ly: 364 },
    { from: 'aRework', to: 'a3', fs: 'r', ts: 'r', mid: [[944, 'sy'], [944, 'ey']] },
    { from: 'dOk', to: 'a4', fs: 'b', ts: 't', label: '[Đạt]', lx: 210, ly: 432 },
    { from: 'a4', to: 'e', fs: 'b', ts: 't' },
    { from: 'a1', to: 'e1', fs: 'r', ts: 'l', obj: true },
    { from: 'a3', to: 'e2', fs: 'r', ts: 'l', obj: true },
    { from: 'e3', to: 'a4', fs: 'l', ts: 'r', obj: true },
  ],
  [
    { id: 'e1', y: 176, label: ':Danh mục phòng & Bảng giá' },
    { id: 'e2', y: 278, label: ':Phiếu giao việc' },
    { id: 'e3', y: 492, label: ':Báo cáo thu chi & Công nợ' },
  ],
  1420, 640
);

// ============================================================================
// HÌNH 2.14: SƠ ĐỒ USE-CASE HỆ THỐNG (3 cột gọn gàng, không bus rối, không extend thừa)
// ============================================================================
diagrams['Hinh_2_14_UC_He_Thong'] = wrapSvg(1680, 936, `
  <rect x="236" y="28" width="1208" height="880" rx="8" fill="#FCFDFF" stroke="${MAROON}" stroke-width="2.1"/>
  <rect x="236" y="28" width="1208" height="38" rx="8" fill="#FDF6E3" stroke="${MAROON}" stroke-width="2.1"/>
  <rect x="236" y="52" width="1208" height="14" fill="#FDF6E3"/>
  <line x1="236" y1="66" x2="1444" y2="66" stroke="${MAROON}" stroke-width="1.4"/>
  <text x="840" y="48" text-anchor="middle" dominant-baseline="middle" font-size="17" font-weight="bold" fill="${MAROON}">Hệ thống Phần mềm Quản lý Phòng trọ X</text>

  <!-- 4 ACTORS -->
  ${sysActor(110, 290, 'Người thuê trọ')}
  ${sysActor(110, 650, 'Nhân viên vận hành')}
  ${sysActor(1570, 250, 'Kỹ thuật viên')}
  ${sysActor(1570, 590, 'Chủ trọ')}

  <!-- Lines: Người thuê trọ -> UC02, UC01, UC04, UC07, UC09 -->
  <path d="M 140 258 L 194 258 L 194 118 L 692 118" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <line x1="140" y1="274" x2="292" y2="210" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="286" x2="292" y2="294" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="298" x2="292" y2="378" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="312" x2="292" y2="462" stroke="${MAROON}" stroke-width="1.5"/>

  <!-- Lines: Nhân viên vận hành -> UC02, UC03, UC05, UC06, UC08, UC10, UC14, UC15 -->
  <path d="M 140 618 L 208 618 L 208 134 L 692 134" fill="none" stroke="${MAROON}" stroke-width="1.25" stroke-dasharray="4,3"/>
  <line x1="140" y1="630" x2="292" y2="562" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="642" x2="292" y2="646" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="654" x2="292" y2="730" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="140" y1="666" x2="292" y2="812" stroke="${MAROON}" stroke-width="1.5"/>
  <!-- Direct clean fan lines from Nhân viên -> center shared UCs (UC10, UC14, UC15) -->
  <path d="M 140 626 L 642 420 L 680 420" fill="none" stroke="#1E3A5F" stroke-width="1.35"/>
  <path d="M 140 650 L 642 600 L 680 600" fill="none" stroke="#1E3A5F" stroke-width="1.35"/>
  <path d="M 140 676 L 642 742 L 680 742" fill="none" stroke="#1E3A5F" stroke-width="1.35"/>

  <!-- Lines: Kỹ thuật viên -> UC02, UC11 -->
  <path d="M 1540 226 L 1476 226 L 1476 118 L 988 118" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <line x1="1540" y1="252" x2="1388" y2="278" stroke="${MAROON}" stroke-width="1.6"/>

  <!-- Lines: Chủ trọ -> UC02, UC12, UC13, UC10, UC14, UC15 -->
  <path d="M 1540 554 L 1492 554 L 1492 134 L 988 134" fill="none" stroke="${MAROON}" stroke-width="1.25" stroke-dasharray="4,3"/>
  <line x1="1540" y1="572" x2="1388" y2="462" stroke="${MAROON}" stroke-width="1.5"/>
  <line x1="1540" y1="588" x2="1388" y2="626" stroke="${MAROON}" stroke-width="1.5"/>
  <path d="M 1540 564 L 1038 420 L 1000 420" fill="none" stroke="#0F766E" stroke-width="1.35"/>
  <path d="M 1540 602 L 1038 600 L 1000 600" fill="none" stroke="#0F766E" stroke-width="1.35"/>
  <path d="M 1540 618 L 1038 742 L 1000 742" fill="none" stroke="#0F766E" stroke-width="1.35"/>

  <!-- Center column: UC02 + shared UC10, UC14, UC15 -->
  ${suc(840, 126, 148, 34, 'UC02', 'Đăng nhập & Xác thực', 12.6)}
  ${suc(840, 420, 160, 34, 'UC10', 'Tiếp nhận & Điều phối BT', 12.4)}
  ${suc(840, 600, 160, 34, 'UC14', 'Giao việc & Tiến độ VH', 12.4)}
  ${suc(840, 742, 162, 34, 'UC15', 'Dashboard, 48h & Tra cứu', 12.2)}

  <!-- Left column: Tenant (4) + Staff (4) -->
  ${suc(456, 210, 164, 33, 'UC01', 'Tìm phòng & Đặt giữ chỗ', 12.4)}
  ${suc(456, 294, 164, 33, 'UC04', 'Xem HĐ & YC gia hạn/trả', 12.4)}
  ${suc(456, 378, 164, 33, 'UC07', 'Xem hóa đơn & Nộp biên lai', 12.2)}
  ${suc(456, 462, 164, 33, 'UC09', 'Tạo phiếu & Nghiệm thu BT', 12.2)}
  ${suc(456, 562, 164, 33, 'UC03', 'Duyệt/Hủy giữ chỗ & Check-in', 12.0)}
  ${suc(456, 646, 164, 33, 'UC05', 'Gia hạn, Thanh lý & Sẵn sàng', 12.0)}
  ${suc(456, 730, 164, 33, 'UC06', 'Chốt điện nước & Hóa đơn', 12.2)}
  ${suc(456, 812, 164, 33, 'UC08', 'Đối soát & Quản lý công nợ', 12.2)}

  <!-- Right column: KTV (1) + Landlord (2) -->
  ${suc(1224, 278, 164, 34, 'UC11', 'Khảo sát, Báo giá & Sửa chữa', 12.0)}
  ${suc(1224, 462, 164, 34, 'UC12', 'Phê duyệt chi phí bảo trì', 12.4)}
  ${suc(1224, 626, 164, 34, 'UC13', 'Quản lý phòng, giá & quyền', 12.2)}

  <text x="840" y="886" text-anchor="middle" font-size="12.2" font-style="italic" fill="${MUTED}">Ghi chú: UC03–UC15 yêu cầu xác thực đăng nhập (UC02). Tại UC15, Nhân viên vận hành bị giới hạn quyền xem chỉ số lợi nhuận ròng và tổng chi phí bảo trì.</text>
`);

// ============================================================================
// HÌNH 2.15: SƠ ĐỒ LỚP MỨC PHÂN TÍCH (Cỡ chữ lớn, ĐỦ tên quan hệ & bản số 2 đầu, bỏ khung nét đứt thừa)
// ============================================================================
const ac = [
  classBox(32,   48,  256, 'NguoiDung', ['+ maNguoiDung', '+ hoTen', '+ soDienThoai', '+ email'], ['+ dangNhap()', '+ capNhatHoSo()'], '', '', 13.0),
  classBox(366,  48,  258, 'NguoiThueTro', ['+ soCCCD', '+ ngaySinh'], ['+ datGiuCho()', '+ nopBienLai()', '+ baoHongVaNghiemThu()'], '', '', 12.8),
  classBox(698,  48,  270, 'NhanVienVanHanh', ['+ maNhanVien'], ['+ duyetHuyGiuCho()', '+ lapHopDongCheckIn()', '+ chotDienNuoc()', '+ doiSoatThanhToan()'], '', '', 12.6),
  classBox(1042, 48,  258, 'KyThuatVien', ['+ chuyenMon'], ['+ khaoSatSuCo()', '+ lapBaoGiaVatTu()', '+ hoanThanhSuaChua()'], '', '', 12.6),
  classBox(1376, 48,  274, 'ChuTro', ['+ soTaiKhoan', '+ nganHang'], ['+ duyetChiPhiBaoTri()', '+ quanTriBangGia()', '+ giaoViecVanHanh()', '+ xemBaoCaoDoanhThu()'], '', '', 12.6),

  classBox(32,   392, 260, 'PhongTro', ['+ maPhong', '+ tenPhong', '+ tang', '+ dienTich', '+ giaThueCoBan', '+ trangThai'], ['+ capNhatTrangThai()'], '', '', 12.8),
  classBox(390,  392, 250, 'PhieuGiuCho', ['+ maPhieu', '+ tenKhach', '+ soDienThoai', '+ ngayHenXem', '+ trangThai'], ['+ duyet()', '+ tuChoi()'], '', '', 12.8),
  classBox(740,  392, 264, 'HopDongThue', ['+ maHopDong', '+ ngayBatDau', '+ ngayKetThuc', '+ tienCoc', '+ trangThai'], ['+ giaHan()', '+ thanhLy()'], '', '', 12.8),
  classBox(1106, 392, 256, 'BienBanKiemKe', ['+ loaiKiemKe', '+ danhSachNoiThat', '+ ghiChu', '+ anhMinhChung'], ['+ luuKiemKe()'], '', '', 12.8),
  classBox(1460, 392, 256, 'CongViecVanHanh', ['+ maCongViec', '+ tieuDe', '+ hanHoanThanh', '+ trangThai'], ['+ giaoViec()', '+ capNhatTienDo()'], '', '', 12.6),

  classBox(32,   748, 240, 'ChiSoDienNuoc', ['+ kyHoaDon', '+ dienCu, dienMoi', '+ nuocCu, nuocMoi', '+ anhDongHo'], ['+ tinhTieuThu()'], '', '', 12.4),
  classBox(362,  748, 236, 'HoaDon', ['+ maHoaDon', '+ kyHoaDon', '+ hanThanhToan', '+ tongTien', '+ trangThai'], ['+ phatHanh()'], '', '', 12.6),
  classBox(688,  748, 236, 'ChiTietHoaDon', ['+ loaiKhoanThu', '+ soLuong', '+ donGia', '+ thanhTien'], ['+ tinhThanhTien()'], '', '', 12.6),
  classBox(1012, 748, 236, 'BangGiaDichVu', ['+ maDichVu', '+ tenDichVu', '+ donViTinh', '+ donGia', '+ dangApDung'], ['+ capNhatDonGia()'], '', '', 12.4),
  classBox(1336, 748, 224, 'ThanhToan', ['+ maGiaoDich', '+ soTien', '+ anhBienLai', '+ trangThai'], ['+ xacNhanDoiSoat()'], '', '', 12.4),
  classBox(1640, 748, 248, 'PhieuBaoTri', ['+ maPhieu', '+ tieuDe', '+ moTaSuCo', '+ chiPhiDuToan', '+ benChiuPhi', '+ trangThai'], ['+ phanCong()', '+ baoGia()', '+ duyetChiPhi()', '+ nghiemThu()'], '', '', 12.0),
];

diagrams['Hinh_2_15_SoDoLop_PhanTich'] = wrapSvg(1920, 1110, `
  <!-- Inheritance hierarchy -->
  <line x1="${ac[1].cx}" y1="278" x2="${ac[4].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[1].cx}" y1="${ac[1].bottom}" x2="${ac[1].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[2].cx}" y1="${ac[2].bottom}" x2="${ac[2].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[3].cx}" y1="${ac[3].bottom}" x2="${ac[3].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <line x1="${ac[4].cx}" y1="${ac[4].bottom}" x2="${ac[4].cx}" y2="278" stroke="${MAROON}" stroke-width="1.8"/>
  <path d="M ${ac[1].cx} 278 L 328 278 L 328 ${ac[0].cy} L ${ac[0].right + 2} ${ac[0].cy}" fill="none" stroke="${MAROON}" stroke-width="1.8" marker-end="url(#arrInherit)"/>

  <!-- NguoiThueTro (1) -- ký -- (0..*) HopDongThue -->
  <path d="M ${ac[1].cx - 35} ${ac[1].bottom} L ${ac[1].cx - 35} 314 L ${ac[7].cx - 35} 314 L ${ac[7].cx - 35} ${ac[7].y}" fill="none" stroke="#1E3A5F" stroke-width="1.6"/>
  <text x="${ac[1].cx - 26}" y="${ac[1].bottom + 18}" font-size="12.5" font-weight="bold" fill="#1E3A5F">1</text>
  <text x="${ac[7].cx - 26}" y="${ac[7].y - 10}" font-size="12.5" font-weight="bold" fill="#1E3A5F">0..*</text>
  ${labelTag(640, 314, 'ký kết', '#1E3A5F', '#FFFFFF', 12.2, '', true)}

  <!-- ChuTro (1) -- giao -- (0..*) CongViecVanHanh -->
  <line x1="${ac[4].cx + 28}" y1="${ac[4].bottom}" x2="${ac[4].cx + 28}" y2="${ac[9].y}" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[4].cx + 36}" y="${ac[4].bottom + 20}" font-size="12.5" font-weight="bold" fill="${MAROON}">1</text>
  <text x="${ac[4].cx + 36}" y="${ac[9].y - 12}" font-size="12.5" font-weight="bold" fill="${MAROON}">0..*</text>
  ${labelTag(ac[4].cx + 76, 336, 'giao việc', MAROON, '#FFFFFF', 12.0, '', true)}

  <!-- NhanVienVanHanh (1) -- nhận -- (0..*) CongViecVanHanh -->
  <path d="M ${ac[2].cx + 40} ${ac[2].bottom} L ${ac[2].cx + 40} 336 L ${ac[9].cx - 58} 336 L ${ac[9].cx - 58} ${ac[9].y}" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <text x="${ac[2].cx + 48}" y="${ac[2].bottom + 18}" font-size="12.5" font-weight="bold" fill="#0F766E">1</text>
  <text x="${ac[9].cx - 88}" y="${ac[9].y - 10}" font-size="12.5" font-weight="bold" fill="#0F766E">0..*</text>
  ${labelTag(1150, 336, 'thực hiện', '#0F766E', '#FFFFFF', 12.0, '', true)}

  <!-- KyThuatVien (0..1) -- xử lý -- (0..*) PhieuBaoTri -->
  <path d="M ${ac[3].cx + 30} ${ac[3].bottom} L ${ac[3].cx + 30} 360 L 1786 360 L 1786 ${ac[15].y}" fill="none" stroke="#475569" stroke-width="1.5"/>
  <text x="${ac[3].cx + 38}" y="${ac[3].bottom + 18}" font-size="12.5" font-weight="bold" fill="#475569">0..1</text>
  <text x="1794" y="${ac[15].y - 12}" font-size="12.5" font-weight="bold" fill="#475569">0..*</text>
  ${labelTag(1340, 360, 'xử lý kỹ thuật', '#475569', '#FFFFFF', 12.0, '', true)}

  <!-- Row 2 associations -->
  <line x1="${ac[5].right}" y1="494" x2="${ac[6].x}" y2="494" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[5].right + 8}" y="484" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[6].x - 28}" y="484" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(341, 514, 'được đặt', MAROON, '#FFFFFF', 11.8, '', true)}

  <line x1="${ac[6].right}" y1="494" x2="${ac[7].x}" y2="494" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[6].right + 6}" y="484" font-size="12.5" font-weight="bold">0..1</text>
  <text x="${ac[7].x - 16}" y="484" font-size="12.5" font-weight="bold">1</text>
  ${labelTag(690, 514, 'chuyển thành', MAROON, '#FFFFFF', 11.4, '', true)}

  <line x1="${ac[7].right}" y1="494" x2="${ac[8].x}" y2="494" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[7].right + 8}" y="484" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[8].x - 28}" y="484" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(1055, 514, 'kèm theo', MAROON, '#FFFFFF', 11.6, '', true)}

  <!-- PhongTro (1) -- cho thuê -- (0..*) HopDongThue -->
  <path d="M ${ac[5].cx} ${ac[5].y} L ${ac[5].cx} 366 L ${ac[7].cx + 30} 366 L ${ac[7].cx + 30} ${ac[7].y}" fill="none" stroke="${MAROON}" stroke-width="1.55"/>
  <text x="${ac[5].cx + 8}" y="${ac[5].y - 10}" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[7].cx + 38}" y="${ac[7].y - 10}" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(510, 366, 'cho thuê theo', MAROON, '#FFFFFF', 12.0, '', true)}

  <!-- PhongTro -> ChiSoDienNuoc -->
  <line x1="${ac[10].cx}" y1="${ac[5].bottom}" x2="${ac[10].cx}" y2="${ac[10].y}" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[10].cx + 10}" y="${ac[5].bottom + 20}" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[10].cx + 10}" y="${ac[10].y - 12}" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(ac[10].cx + 50, 686, 'ghi nhận', MAROON, '#FFFFFF', 12.0, '', true)}

  <!-- HopDongThue -> HoaDon -->
  <path d="M ${ac[7].cx} ${ac[7].bottom} L ${ac[7].cx} 680 L ${ac[11].cx} 680 L ${ac[11].cx} ${ac[11].y}" fill="none" stroke="${MAROON}" stroke-width="1.6"/>
  <text x="${ac[7].cx + 8}" y="${ac[7].bottom + 20}" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[11].cx + 8}" y="${ac[11].y - 12}" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(670, 680, 'phát sinh hóa đơn', MAROON, '#FFFFFF', 12.0, '', true)}

  <!-- PhongTro -> PhieuBaoTri -->
  <path d="M ${ac[5].right - 34} ${ac[5].bottom} L ${ac[5].right - 34} 714 L ${ac[15].cx - 35} 714 L ${ac[15].cx - 35} ${ac[15].y}" fill="none" stroke="${MAROON}" stroke-width="1.5"/>
  <text x="${ac[5].right - 26}" y="${ac[5].bottom + 20}" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[15].cx - 26}" y="${ac[15].y - 12}" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(1150, 714, 'phát sinh sự cố bảo trì', MAROON, '#FFFFFF', 12.0, '', true)}

  <!-- Row 3 associations -->
  <line x1="${ac[10].right}" y1="846" x2="${ac[11].x}" y2="846" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[10].right + 8}" y="836" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[11].x - 16}" y="836" font-size="12.5" font-weight="bold">1</text>
  ${labelTag(317, 868, 'lập', MAROON, '#FFFFFF', 11.6, '', true)}

  <line x1="${ac[11].right}" y1="846" x2="${ac[12].x}" y2="846" stroke="${MAROON}" stroke-width="1.75" marker-start="url(#diamondSolid)"/>
  <text x="${ac[11].right + 14}" y="836" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[12].x - 28}" y="836" font-size="12.5" font-weight="bold">1..*</text>
  ${labelTag(643, 868, 'bao gồm', MAROON, '#FFFFFF', 11.6, '', true)}

  <line x1="${ac[13].x}" y1="846" x2="${ac[12].right}" y2="846" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[12].right + 8}" y="836" font-size="12.5" font-weight="bold">0..*</text>
  <text x="${ac[13].x - 16}" y="836" font-size="12.5" font-weight="bold">1</text>
  ${labelTag(968, 868, 'áp giá', MAROON, '#FFFFFF', 11.6, '', true)}

  <!-- HoaDon (1) -- thanh toán -- (0..*) ThanhToan (bottom rail y=1042) -->
  <path d="M ${ac[11].cx} ${ac[11].bottom} L ${ac[11].cx} 1042 L ${ac[14].cx - 18} 1042 L ${ac[14].cx - 18} ${ac[14].bottom}" fill="none" stroke="${MAROON}" stroke-width="1.65"/>
  <text x="${ac[11].cx + 8}" y="${ac[11].bottom + 20}" font-size="12.5" font-weight="bold">1</text>
  <text x="${ac[14].cx - 10}" y="${ac[14].bottom + 20}" font-size="12.5" font-weight="bold">0..*</text>
  ${labelTag(960, 1042, 'được thanh toán bởi', MAROON, '#FFFFFF', 12.2, '', true)}

  <!-- NguoiThueTro (1) -- thực hiện -- (0..*) ThanhToan (outer top/left/bottom rail) -->
  <path d="M ${ac[1].cx - 60} ${ac[1].y} L ${ac[1].cx - 60} 18 L 12 18 L 12 1082 L ${ac[14].cx + 24} 1082 L ${ac[14].cx + 24} ${ac[14].bottom}" fill="none" stroke="#0F766E" stroke-width="1.5"/>
  <text x="${ac[1].cx - 50}" y="36" font-size="12.2" font-weight="bold" fill="#0F766E">1</text>
  <text x="${ac[14].cx + 34}" y="${ac[14].bottom + 20}" font-size="12.2" font-weight="bold" fill="#0F766E">0..*</text>
  ${labelTag(960, 1082, 'nộp biên lai thanh toán', '#0F766E', '#FFFFFF', 12.2, '', true)}

  <!-- ChuTro (1) -- cấu hình -- (0..*) BangGiaDichVu (outer right rail) -->
  <path d="M ${ac[4].right} 144 L 1898 144 L 1898 1012 L ${ac[13].cx} 1012 L ${ac[13].cx} ${ac[13].bottom}" fill="none" stroke="#475569" stroke-width="1.45"/>
  <text x="${ac[4].right + 8}" y="136" font-size="12.2" font-weight="bold" fill="#475569">1</text>
  <text x="${ac[13].cx + 10}" y="${ac[13].bottom + 20}" font-size="12.2" font-weight="bold" fill="#475569">0..*</text>
  ${labelTag(1510, 1012, 'cấu hình đơn giá', '#475569', '#FFFFFF', 12.0, '', true)}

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

// HÌNH 3.1: Phần 1 — Lưu trú, Phòng & Quản trị (6 bảng)
const p1Users = dbTablePG(48, 74, 490, 'users', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'username', 'VARCHAR(60)', false], ['', 'password_hash', 'TEXT', false],
  ['', 'full_name', 'VARCHAR(120)', false], ['', 'phone', 'VARCHAR(20)', true], ['', 'email', 'VARCHAR(120)', true],
  ['', 'cccd', 'VARCHAR(20)', true], ['', 'role', 'VARCHAR(20)', false], ['', 'is_active', 'BOOLEAN', false],
  ['', 'created_at', 'TIMESTAMPTZ', false],
]);
const p1Rooms = dbTablePG(620, 74, 520, 'rooms', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'room_code', 'VARCHAR(20)', false], ['', 'room_name', 'VARCHAR(100)', false],
  ['', 'floor', 'INTEGER', false], ['', 'area_m2', 'NUMERIC(6,2)', false], ['', 'base_rent', 'NUMERIC(12,0)', false],
  ['', 'status', 'VARCHAR(20)', false], ['', 'preparing_since', 'TIMESTAMPTZ', true], ['', 'public_image_key', 'TEXT', true],
  ['', 'cleaning_evidence_key', 'TEXT', true], ['', 'description', 'TEXT', true], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);
const p1Bookings = dbTablePG(1224, 74, 490, 'bookings', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'room_id', 'INTEGER', false], ['', 'guest_name', 'VARCHAR(120)', false],
  ['', 'guest_phone', 'VARCHAR(20)', false], ['', 'guest_email', 'VARCHAR(120)', true], ['', 'visit_date', 'DATE', false],
  ['', 'note', 'TEXT', true], ['', 'status', 'VARCHAR(20)', false], ['FK', 'processed_by', 'INTEGER', true],
  ['', 'created_at', 'TIMESTAMPTZ', false],
]);
const p1Contracts = dbTablePG(48, 490, 540, 'contracts', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'contract_code', 'VARCHAR(30)', false], ['FK', 'room_id', 'INTEGER', false],
  ['FK', 'tenant_id', 'INTEGER', false], ['FK', 'staff_id', 'INTEGER', false], ['FK', 'booking_id', 'INTEGER', true],
  ['', 'start_date', 'DATE', false], ['', 'end_date', 'DATE', false], ['', 'monthly_rent', 'NUMERIC(12,0)', false],
  ['', 'deposit_amount', 'NUMERIC(12,0)', false], ['', 'status', 'VARCHAR(25)', false], ['', 'requested_date', 'DATE', true],
  ['', 'request_reason', 'TEXT', true], ['', 'checkin_evidence_key', 'TEXT', true], ['', 'checkout_evidence_key', 'TEXT', true],
  ['', 'damage_fee', 'NUMERIC(12,0)', false], ['', 'external_cleaning_fee', 'NUMERIC(12,0)', false],
  ['', 'deposit_refund', 'NUMERIC(12,0)', true], ['', 'terminated_at', 'TIMESTAMPTZ', true], ['', 'created_at', 'TIMESTAMPTZ', false],
]);
const p1Prices = dbTablePG(656, 520, 480, 'service_prices', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'service_code', 'VARCHAR(30)', false], ['', 'service_name', 'VARCHAR(100)', false],
  ['', 'unit', 'VARCHAR(30)', false], ['', 'unit_price', 'NUMERIC(12,0)', false], ['', 'is_active', 'BOOLEAN', false],
  ['FK', 'updated_by', 'INTEGER', true], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);
const p1Tasks = dbTablePG(1224, 490, 490, 'staff_tasks', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'task_code', 'VARCHAR(30)', false], ['', 'title', 'VARCHAR(160)', false],
  ['', 'description', 'TEXT', true], ['FK', 'room_id', 'INTEGER', true], ['FK', 'assigned_to', 'INTEGER', false],
  ['FK', 'created_by', 'INTEGER', false], ['', 'due_date', 'DATE', false], ['', 'status', 'VARCHAR(20)', false],
  ['', 'evidence_key', 'TEXT', true], ['', 'created_at', 'TIMESTAMPTZ', false], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);

diagrams['Hinh_3_1_MoHinhDuLieuQuanHe_Phan1'] = wrapSvg(1760, 1140, `
  <!-- Distinct FK lines (NO merged ambiguous bus!) -->
  <path d="M 290 74 L 290 26 L 1460 26 L 1460 74" fill="none" stroke="#334155" stroke-width="1.6" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(875, 26, 'users.id → bookings.processed_by (1 – 0..*)', '#334155', '#FFFFFF', 12.2)}
  <line x1="250" y1="${p1Users.bottom}" x2="250" y2="490" stroke="#334155" stroke-width="1.7" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(162, 444, 'tenant_id / staff_id', '#334155', '#FFFFFF', 11.4)}
  <path d="M 410 ${p1Users.bottom} L 410 468 L 896 468 L 896 520" fill="none" stroke="#0F766E" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(660, 468, 'updated_by', '#0F766E', '#FFFFFF', 11.2)}
  <path d="M 520 ${p1Users.bottom} L 520 434 L 1380 434 L 1380 490" fill="none" stroke="#1E40AF" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(960, 434, 'assigned_to / created_by', '#1E40AF', '#FFFFFF', 11.2)}
  <line x1="${p1Rooms.right}" y1="220" x2="${p1Bookings.x}" y2="220" stroke="#334155" stroke-width="1.7" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 760 ${p1Rooms.bottom} L 760 452 L 500 452 L 500 490" fill="none" stroke="#334155" stroke-width="1.6" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 1020 ${p1Rooms.bottom} L 1020 452 L 1280 452 L 1280 490" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 1468 ${p1Bookings.bottom} L 1468 412 L 560 412 L 560 490" fill="none" stroke="#8B1E24" stroke-width="1.5" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1020, 412, 'booking_id (0..1 – 1)', '#8B1E24', '#FFFFFF', 11.2)}

  ${[p1Users, p1Rooms, p1Bookings, p1Contracts, p1Prices, p1Tasks].map((t) => t.svg).join('')}

  <rect x="656" y="886" width="1058" height="202" rx="8" fill="#F8FAFC" stroke="#334155" stroke-width="1.6"/>
  <text x="688" y="928" font-family="Arial, sans-serif" font-size="16.5" font-weight="bold" fill="#0F172A">CHÚ THÍCH LƯỢC ĐỒ QUAN HỆ (POSTGRESQL 16 – PHẦN 1/2: 6 BẢNG LƯU TRÚ &amp; QUẢN TRỊ)</text>
  <text x="688" y="968" font-family="Arial, sans-serif" font-size="14.5" fill="#1E293B">• Chìa khóa vàng (PK, in đậm): Khóa chính tự tăng SERIAL.</text>
  <text x="688" y="1002" font-family="Arial, sans-serif" font-size="14.5" fill="#1E293B">• FK (in nghiêng): Khóa ngoại tham chiếu  |  UQ: Ràng buộc duy nhất (UNIQUE).</text>
  <text x="688" y="1036" font-family="Arial, sans-serif" font-size="14.5" fill="#1E293B">• Nulls: ☐ = NOT NULL (bắt buộc)  |  ☑ = NULL (cho phép trống). Đường chân chim: 1 – 0..*.</text>
`);

// HÌNH 3.2: Phần 2 — Điện nước, Thanh toán & Bảo trì (5 bảng + 3 stub tham chiếu)
const p2StubUsers = dbStub(48, 34, 300, 'users');
const p2StubRooms = dbStub(660, 34, 300, 'rooms');
const p2StubContracts = dbStub(1280, 34, 320, 'contracts');

const p2Readings = dbTablePG(48, 168, 490, 'utility_readings', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'room_id', 'INTEGER', false], ['FK', 'contract_id', 'INTEGER', false],
  ['', 'billing_month', 'VARCHAR(7)', false], ['', 'old_electric', 'INTEGER', false], ['', 'new_electric', 'INTEGER', false],
  ['', 'old_water', 'INTEGER', false], ['', 'new_water', 'INTEGER', false], ['', 'meter_photo_key', 'TEXT', false],
  ['FK', 'recorded_by', 'INTEGER', false], ['', 'recorded_at', 'TIMESTAMPTZ', false],
]);
const p2Invoices = dbTablePG(608, 168, 490, 'invoices', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'invoice_code', 'VARCHAR(30)', false], ['FK', 'contract_id', 'INTEGER', false],
  ['FK', 'room_id', 'INTEGER', false], ['FK', 'tenant_id', 'INTEGER', false], ['FK', 'utility_reading_id', 'INTEGER', true],
  ['', 'billing_month', 'VARCHAR(7)', false], ['', 'due_date', 'DATE', false], ['', 'total_amount', 'NUMERIC(12,0)', false],
  ['', 'status', 'VARCHAR(20)', false], ['FK', 'issued_by', 'INTEGER', false], ['', 'created_at', 'TIMESTAMPTZ', false],
  ['', 'paid_at', 'TIMESTAMPTZ', true],
]);
const p2InvItems = dbTablePG(1176, 168, 480, 'invoice_items', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'invoice_id', 'INTEGER', false], ['', 'item_type', 'VARCHAR(25)', false],
  ['', 'description', 'VARCHAR(255)', false], ['', 'quantity', 'NUMERIC(10,2)', false],
  ['', 'unit_price', 'NUMERIC(12,0)', false], ['', 'amount', 'NUMERIC(12,0)', false],
]);
const p2Payments = dbTablePG(48, 608, 500, 'payments', [
  ['PK', 'id', 'SERIAL', false], ['FK', 'invoice_id', 'INTEGER', false], ['FK', 'tenant_id', 'INTEGER', false],
  ['', 'amount', 'NUMERIC(12,0)', false], ['', 'transaction_ref', 'VARCHAR(100)', false], ['', 'receipt_image_key', 'TEXT', false],
  ['', 'status', 'VARCHAR(20)', false], ['FK', 'reconciled_by', 'INTEGER', true], ['', 'reconcile_note', 'TEXT', true],
  ['', 'submitted_at', 'TIMESTAMPTZ', false], ['', 'reconciled_at', 'TIMESTAMPTZ', true],
]);
const p2Tickets = dbTablePG(1090, 560, 566, 'maintenance_tickets', [
  ['PK', 'id', 'SERIAL', false], ['UQ', 'ticket_code', 'VARCHAR(30)', false], ['FK', 'room_id', 'INTEGER', false],
  ['FK', 'contract_id', 'INTEGER', true], ['FK', 'tenant_id', 'INTEGER', false], ['FK', 'assigned_staff_id', 'INTEGER', true],
  ['FK', 'technician_id', 'INTEGER', true], ['', 'title', 'VARCHAR(160)', false], ['', 'description', 'TEXT', false],
  ['', 'priority', 'VARCHAR(20)', false], ['', 'status', 'VARCHAR(25)', false], ['', 'estimated_cost', 'NUMERIC(12,0)', false],
  ['', 'approved_cost', 'NUMERIC(12,0)', false], ['', 'cost_bearer', 'VARCHAR(20)', true], ['FK', 'billed_invoice_id', 'INTEGER', true],
  ['', 'issue_photo_key', 'TEXT', true], ['', 'completion_photo_key', 'TEXT', true], ['', 'completed_at', 'TIMESTAMPTZ', true],
  ['', 'confirmed_at', 'TIMESTAMPTZ', true], ['', 'created_at', 'TIMESTAMPTZ', false], ['', 'updated_at', 'TIMESTAMPTZ', false],
]);

diagrams['Hinh_3_2_MoHinhDuLieuQuanHe_Phan2'] = wrapSvg(1706, 1210, `
  <!-- Stub FK connections -->
  <line x1="198" y1="${p2StubUsers.bottom}" x2="198" y2="168" stroke="#0F766E" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(198, 134, 'recorded_by', '#0F766E', '#FFFFFF', 11.2)}
  <path d="M 300 ${p2StubUsers.bottom} L 300 120 L 680 120 L 680 168" fill="none" stroke="#0F766E" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(510, 120, 'tenant_id / issued_by', '#0F766E', '#FFFFFF', 11.2)}
  <line x1="810" y1="${p2StubRooms.bottom}" x2="810" y2="168" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(810, 134, 'room_id', '#334155', '#FFFFFF', 11.2)}
  <path d="M 730 ${p2StubRooms.bottom} L 730 144 L 400 144 L 400 168" fill="none" stroke="#334155" stroke-width="1.4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  <path d="M 1340 ${p2StubContracts.bottom} L 1340 132 L 980 132 L 980 168" fill="none" stroke="#1E40AF" stroke-width="1.5" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1150, 132, 'contract_id', '#1E40AF', '#FFFFFF', 11.2)}
  <path d="M 1590 ${p2StubContracts.bottom} L 1590 120 L 1684 120 L 1684 610 L 1656 610" fill="none" stroke="#1E40AF" stroke-width="1.4" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>

  <!-- Core entity FK lines -->
  <line x1="${p2Readings.right}" y1="340" x2="${p2Invoices.x}" y2="340" stroke="#334155" stroke-width="1.75" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(573, 318, '1–0..1', '#334155', '#FFFFFF', 11.0)}
  <line x1="${p2Invoices.right}" y1="290" x2="${p2InvItems.x}" y2="290" stroke="#334155" stroke-width="1.75" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1137, 268, '1–1..*', '#334155', '#FFFFFF', 11.0)}
  <path d="M 740 ${p2Invoices.bottom} L 740 676 L 548 676" fill="none" stroke="#8B1E24" stroke-width="1.75" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(644, 654, 'invoice_id (1–0..*)', '#8B1E24', '#FFFFFF', 11.2)}
  <path d="M 960 ${p2Invoices.bottom} L 960 676 L 1090 676" fill="none" stroke="#475569" stroke-width="1.65" stroke-dasharray="6,4" marker-start="url(#crowOne)" marker-end="url(#crowMany)"/>
  ${labelTag(1025, 702, 'billed_invoice_id', '#475569', '#FFFFFF', 10.6)}

  ${[p2StubUsers, p2StubRooms, p2StubContracts, p2Readings, p2Invoices, p2InvItems, p2Payments, p2Tickets].map((t) => t.svg).join('')}

  <rect x="48" y="998" width="966" height="170" rx="8" fill="#F8FAFC" stroke="#334155" stroke-width="1.6"/>
  <text x="78" y="1038" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">CHÚ THÍCH LƯỢC ĐỒ QUAN HỆ (POSTGRESQL 16 – PHẦN 2/2: 5 BẢNG TÀI CHÍNH &amp; BẢO TRÌ)</text>
  <text x="78" y="1076" font-family="Arial, sans-serif" font-size="14.2" fill="#1E293B">• Các hộp nét đứt ở trên cùng là bảng tham chiếu khóa chính đã mô tả chi tiết ở Hình 3.1.</text>
  <text x="78" y="1108" font-family="Arial, sans-serif" font-size="14.2" fill="#1E293B">• Ba bảng invoices, payments và utility_readings được gắn Trigger chặn xóa vật lý (RB4).</text>
  <text x="78" y="1140" font-family="Arial, sans-serif" font-size="14.2" fill="#1E293B">• Các cột kết thúc bằng *_key lưu mã định danh đối tượng tệp hình ảnh (mô tả tại Chương 4).</text>
`);

// ============================================================================
// HÌNH 4.1: KIẾN TRÚC TỔNG THỂ HỆ THỐNG (chuyển từ 3.2 sang Chương 4!)
// ============================================================================
diagrams['Hinh_4_1_KienTruc_HeThong'] = wrapSvg(1240, 476, `
  <rect x="28" y="28" width="250" height="420" rx="10" fill="#EDF2F7" stroke="#1E3A5F" stroke-width="2"/>
  <text x="153" y="64" text-anchor="middle" font-size="16" font-weight="bold" fill="#1E3A5F">Tầng Trình diễn (Web)</text>
  <text x="153" y="88" text-anchor="middle" font-size="12.6" fill="#475569">HTML5 / CSS3 / JavaScript</text>
  <rect x="48" y="114" width="210" height="50" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="153" y="144" text-anchor="middle" font-size="13.4" font-weight="bold">15 Màn hình giao diện</text>
  <rect x="48" y="182" width="210" height="50" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="153" y="212" text-anchor="middle" font-size="13.4" font-weight="bold">Phân quyền động 4 vai trò</text>
  <rect x="48" y="250" width="210" height="50" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="153" y="280" text-anchor="middle" font-size="13.4" font-weight="bold">Tra cứu hồ sơ hợp nhất</text>
  <rect x="48" y="318" width="210" height="50" rx="6" fill="#FFFFFF" stroke="#1E3A5F" stroke-width="1.3"/><text x="153" y="348" text-anchor="middle" font-size="12.8" font-weight="bold">Cảnh báo phòng chờ quá 48h</text>
  <text x="153" y="414" text-anchor="middle" font-size="12.6" fill="#1E3A5F" font-weight="bold">Giao thức HTTP (JWT Bearer)</text>

  <rect x="348" y="28" width="420" height="420" rx="10" fill="#F8FAFC" stroke="#334155" stroke-width="2"/>
  <text x="558" y="64" text-anchor="middle" font-size="16" font-weight="bold" fill="#0F172A">Backend API (Node.js 20 / Express)</text>
  <rect x="372" y="88" width="372" height="82" rx="6" fill="#FDF6E3" stroke="#92400E" stroke-width="1.5"/>
  <text x="558" y="114" text-anchor="middle" font-size="14" font-weight="bold" fill="#92400E">Xác thực &amp; Kiểm soát quyền (Middleware)</text>
  <text x="558" y="137" text-anchor="middle" font-size="12.4" fill="#78350F">Lớp 1: requireAuth (JWT + bcrypt) &amp; requireRole</text>
  <text x="558" y="157" text-anchor="middle" font-size="12.4" fill="#78350F">Lớp 2: Kiểm tra quyền sở hữu (Phòng / Phiếu / Ảnh)</text>
  <rect x="372" y="188" width="372" height="114" rx="6" fill="#FFFFFF" stroke="#475569" stroke-width="1.3"/>
  <text x="558" y="216" text-anchor="middle" font-size="14" font-weight="bold">Tầng Nghiệp vụ (Services)</text>
  <text x="558" y="241" text-anchor="middle" font-size="12.4">AuthService • BookingService • ContractService</text>
  <text x="558" y="263" text-anchor="middle" font-size="12.2">BillingService • MaintenanceService • AdminService • DashboardService</text>
  <text x="558" y="287" text-anchor="middle" font-size="12" fill="#8B1E24" font-weight="bold">Lỗi giao dịch PG → ROLLBACK + MinIO removeObject()</text>
  <rect x="372" y="320" width="372" height="106" rx="6" fill="#EDF2F7" stroke="#1E3A5F" stroke-width="1.3"/>
  <text x="558" y="346" text-anchor="middle" font-size="14" font-weight="bold" fill="#1E3A5F">Tầng Truy cập Dữ liệu (Repositories)</text>
  <text x="558" y="370" text-anchor="middle" font-size="12">UserDB • RoomDB • BookingDB • ContractDB • InvoiceDB</text>
  <text x="558" y="390" text-anchor="middle" font-size="12">AuditLogMongoDB • TicketTimelineMongoDB • MinIOStorage</text>
  <text x="558" y="412" text-anchor="middle" font-size="11.6" fill="#334155">Kiểm tra MIME &amp; ≤5MB • Presigned URL 10 phút</text>

  <rect x="840" y="28" width="372" height="126" rx="10" fill="#EDF2F7" stroke="#1E40AF" stroke-width="2"/>
  <text x="1026" y="60" text-anchor="middle" font-size="15.5" font-weight="bold" fill="#1E3A8A">PostgreSQL 16 (Cổng 5433)</text>
  <text x="1026" y="86" text-anchor="middle" font-size="12.6" fill="#0F172A">11 bảng ACID • CHECK • Partial Unique Index</text>
  <text x="1026" y="109" text-anchor="middle" font-size="12.6" fill="#0F172A">Triggers chặn DELETE lịch sử tài chính</text>
  <text x="1026" y="133" text-anchor="middle" font-size="12" fill="#1E40AF" font-weight="bold">Chỉ lưu object_key (không lưu URL cứng)</text>

  <rect x="840" y="175" width="372" height="126" rx="10" fill="#EEF6F0" stroke="#0F766E" stroke-width="2"/>
  <text x="1026" y="207" text-anchor="middle" font-size="15.5" font-weight="bold" fill="#065F46">MongoDB 7 (Cổng 27018)</text>
  <text x="1026" y="233" text-anchor="middle" font-size="12.6" fill="#0F172A">audit_logs (chỉ insertOne – bất biến)</text>
  <text x="1026" y="256" text-anchor="middle" font-size="12.6" fill="#0F172A">ticket_timelines (Text Index vật tư động)</text>
  <text x="1026" y="279" text-anchor="middle" font-size="12.6" fill="#0F172A">room_inspections • notifications</text>

  <rect x="840" y="322" width="372" height="126" rx="10" fill="#FDF2F2" stroke="${MAROON}" stroke-width="2"/>
  <text x="1026" y="354" text-anchor="middle" font-size="15.5" font-weight="bold" fill="${MAROON}">MinIO S3 (Cổng 9000 / 9001)</text>
  <text x="1026" y="380" text-anchor="middle" font-size="12.6" fill="#0F172A">Bucket public-rooms (công khai đọc)</text>
  <text x="1026" y="403" text-anchor="middle" font-size="12.6" fill="#0F172A">Bucket private-evidence (riêng tư)</text>
  <text x="1026" y="427" text-anchor="middle" font-size="12" fill="${MAROON}" font-weight="bold">Presigned GET URL ngắn hạn (600 giây)</text>

  <line x1="278" y1="238" x2="348" y2="238" stroke="#1E40AF" stroke-width="2.2" marker-end="url(#arrSolidBlue)"/>
  <line x1="768" y1="138" x2="840" y2="92" stroke="#1E40AF" stroke-width="2.2" marker-end="url(#arrSolidBlue)"/>
  <line x1="768" y1="238" x2="840" y2="238" stroke="#0F766E" stroke-width="2.2" marker-end="url(#arrSolidGreen)"/>
  <line x1="768" y1="340" x2="840" y2="385" stroke="${MAROON}" stroke-width="2.2" marker-end="url(#arrSolidRed)"/>
`);

// ============================================================================
// HÌNH 3.18: SƠ ĐỒ LỚP MỨC THIẾT KẾ (Giãn rộng, KHÔNG đường cắt qua lớp!)
// ============================================================================
const dc = [
  // Row 1 (y=36)
  classBox(36,   36,  240, 'User', ['- id : int', '- username : String', '- passwordHash : String', '- fullName : String', '- role : RoleEnum', '- isActive : boolean'], ['+ checkPassword() : boolean', '+ hasRole(roles) : boolean'], '', '', 11.4),
  classBox(332,  36,  256, 'Room', ['- id : int', '- roomCode : String', '- floor : int', '- areaM2 : Decimal', '- baseRent : Decimal', '- status : RoomStatus', '- preparingSince : DateTime', '- publicImageKey : String', '- cleaningEvidenceKey : String'], ['+ isOverdue48h() : boolean', '+ changeStatus(st) : void'], '', '', 11.0),
  classBox(644,  36,  234, 'Booking', ['- id : int', '- room : Room', '- guestName : String', '- guestPhone : String', '- visitDate : Date', '- status : String'], ['+ approve(staffId) : void', '+ reject(staffId) : void'], '', '', 11.4),
  classBox(934,  36,  270, 'Contract', ['- id : int', '- contractCode : String', '- room : Room', '- tenant : User', '- startDate : Date', '- endDate : Date', '- monthlyRent : Decimal', '- depositAmount : Decimal', '- checkinEvidenceKey : String', '- checkoutEvidenceKey : String', '- status : String'], ['+ requestAction(t) : void', '+ approveExtension(d) : void', '+ terminate(fees) : Decimal'], '', '', 10.8),
  classBox(1260, 36,  246, 'UtilityReading', ['- id : int', '- contract : Contract', '- billingMonth : String', '- oldElectric : int', '- newElectric : int', '- oldWater : int', '- newWater : int', '- meterPhotoKey : String'], ['+ getElectricUsage() : int', '+ getWaterUsage() : int'], '', '', 11.0),
  classBox(1560, 36,  232, 'ServicePrice', ['- id : int', '- serviceCode : String', '- serviceName : String', '- unit : String', '- unitPrice : Decimal', '- isActive : boolean'], ['+ updatePrice(val) : void'], '', '', 11.2),

  // Row 2 (y=462)
  classBox(36,   462, 260, 'Invoice', ['- id : int', '- invoiceCode : String', '- contract : Contract', '- items : List<InvoiceItem>', '- dueDate : Date', '- totalAmount : Decimal', '- status : InvoiceStatus'], ['+ addItem(item) : void', '+ markPaid() : void', '+ markOverdue() : void'], '', '', 11.2),
  classBox(358,  462, 248, 'InvoiceItem', ['- id : int', '- invoice : Invoice', '- servicePrice : ServicePrice', '- quantity : Decimal', '- unitPrice : Decimal', '- amount : Decimal'], ['+ calcAmount() : Decimal'], '', '', 11.2),
  classBox(668,  462, 250, 'Payment', ['- id : int', '- invoice : Invoice', '- tenant : User', '- amount : Decimal', '- transactionRef : String', '- receiptImageKey : String', '- status : String'], ['+ reconcile(ok) : void'], '', '', 11.2),
  classBox(980,  462, 294, 'MaintenanceTicket', ['- id : int', '- ticketCode : String', '- room : Room', '- tenant : User', '- technician : User', '- priority : String', '- estimatedCost : Decimal', '- approvedCost : Decimal', '- costBearer : String', '- issuePhotoKey : String', '- completionPhotoKey : String', '- status : String'], ['+ assign(techId) : void', '+ startWork() : void', '+ quote(items) : void', '+ approve(ok, bearer) : void'], '', '', 10.6),
  classBox(1338, 462, 260, 'StaffTask', ['- id : int', '- taskCode : String', '- assignee : User', '- room : Room', '- evidenceKey : String', '- dueDate : Date', '- status : TaskStatus'], ['+ updateStatus(st) : void'], '', '', 11.2),

  // Row 3: 5 Repository / Storage classes (y=882)
  classBox(36,   882, 314, 'AuditLogMongoDB', ['- collection : String'], ['+ <<static>> insertLog(doc)', '+ <<static>> queryLogs(filter)'], 'Repository', '', 11.4),
  classBox(386,  882, 326, 'TicketTimelineMongoDB', ['- collection : String'], ['+ <<static>> insertEvent(doc)', '+ <<static>> textSearch(q)'], 'Repository', '', 11.4),
  classBox(748,  882, 326, 'InspectionMongoDB', ['- collection : String'], ['+ <<static>> insertInspection(doc)', '+ <<static>> findByContractOrRoom()'], 'Repository', '', 11.2),
  classBox(1110, 882, 322, 'NotificationMongoDB', ['- collection : String'], ['+ <<static>> create(doc)', '+ <<static>> listForUser(user)'], 'Repository', '', 11.4),
  classBox(1468, 882, 324, 'MinIOStorage', ['- publicBucket : String', '- privateBucket : String', '- expiresSec : int'], ['+ <<static>> putUploadFile()', '+ <<static>> removeObject()', '+ <<static>> getPresignedUrl()'], 'Storage', '', 11.2),
];

diagrams['Hinh_3_18_SoDoLop_ThietKe'] = wrapSvg(1836, 1084, `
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

  <!-- Clean corridor 1 (y=360..438) between Row 1 and Row 2 -->
  <path d="M ${dc[1].cx} ${dc[1].bottom} L ${dc[1].cx} 364 L ${dc[3].cx - 60} 364 L ${dc[3].cx - 60} ${dc[3].bottom}" fill="none" stroke="${MAROON}" stroke-width="1.4"/>
  <path d="M ${dc[1].cx + 46} ${dc[1].bottom} L ${dc[1].cx + 46} 382 L ${dc[9].cx} 382 L ${dc[9].cx} ${dc[9].y}" fill="none" stroke="#1E3A5F" stroke-width="1.3"/>
  <path d="M ${dc[9].cx} 382 L ${dc[10].cx} 382 L ${dc[10].cx} ${dc[10].y}" fill="none" stroke="#1E3A5F" stroke-width="1.3"/>
  <path d="M ${dc[3].cx} ${dc[3].bottom} L ${dc[3].cx} 404 L ${dc[6].cx - 30} 404 L ${dc[6].cx - 30} ${dc[6].y}" fill="none" stroke="${MAROON}" stroke-width="1.4" marker-end="url(#arrOpen)"/>
  <path d="M ${dc[4].cx} ${dc[4].bottom} L ${dc[4].cx} 422 L ${dc[6].cx + 30} 422 L ${dc[6].cx + 30} ${dc[6].y}" fill="none" stroke="${MAROON}" stroke-width="1.4" marker-end="url(#arrOpen)"/>
  <path d="M ${dc[5].cx} ${dc[5].bottom} L ${dc[5].cx} 440 L ${dc[7].cx} 440 L ${dc[7].cx} ${dc[7].y}" fill="none" stroke="${MAROON}" stroke-width="1.35" stroke-dasharray="5,3" marker-end="url(#arrOpen)"/>

  <!-- Row 2 horizontal -->
  <line x1="${dc[6].right}" y1="560" x2="${dc[7].x}" y2="560" stroke="${MAROON}" stroke-width="1.6" marker-start="url(#diamondSolid)"/>
  <text x="${dc[6].right + 14}" y="552" font-size="11">1</text><text x="${dc[7].x - 26}" y="552" font-size="11">1..*</text>

  <!-- Clean corridor 2 (y=772..858) between Row 2 and Row 3 (ZERO crossings through boxes!) -->
  <path d="M ${dc[6].cx} ${dc[6].bottom} L ${dc[6].cx} 776 L ${dc[8].cx} 776 L ${dc[8].cx} ${dc[8].bottom}" fill="none" stroke="${MAROON}" stroke-width="1.5" marker-end="url(#arrOpen)"/>
  <path d="M ${dc[9].cx - 80} ${dc[9].bottom} L ${dc[9].cx - 80} 796 L ${dc[6].cx + 50} 796 L ${dc[6].cx + 50} ${dc[6].bottom}" fill="none" stroke="#475569" stroke-width="1.3" stroke-dasharray="5,3"/>

  <path d="M ${dc[6].cx - 40} ${dc[6].bottom} L ${dc[6].cx - 40} 820 L ${dc[11].cx} 820 L ${dc[11].cx} ${dc[11].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[9].cx - 30} ${dc[9].bottom} L ${dc[9].cx - 30} 834 L ${dc[12].cx} 834 L ${dc[12].cx} ${dc[12].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[8].cx + 50} ${dc[8].bottom} L ${dc[8].cx + 50} 848 L ${dc[13].cx} 848 L ${dc[13].cx} ${dc[13].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[9].cx + 50} ${dc[9].bottom} L ${dc[9].cx + 50} 820 L ${dc[14].cx} 820 L ${dc[14].cx} ${dc[14].y}" fill="none" stroke="#475569" stroke-width="1.35" stroke-dasharray="5,4" marker-end="url(#arrOpenGray)"/>
  <path d="M ${dc[10].cx} ${dc[10].bottom} L ${dc[10].cx} 858 L ${dc[15].cx} 858 L ${dc[15].cx} ${dc[15].y}" fill="none" stroke="${MAROON}" stroke-width="1.4" stroke-dasharray="5,4" marker-end="url(#arrOpen)"/>
  ${labelTag(1620, 858, '<<uses>> MinIO *_key', MAROON, '#FFFFFF', 10.8)}

  <!-- Outer side rails for User->StaffTask & Room->MinIO (outside boxes!) -->
  <path d="M ${dc[0].x} 130 L 14 130 L 14 756 L ${dc[10].cx + 40} 756 L ${dc[10].cx + 40} ${dc[10].bottom}" fill="none" stroke="#0F766E" stroke-width="1.25" stroke-dasharray="5,4"/>
  <path d="M ${dc[1].cx} ${dc[1].y} L ${dc[1].cx} 22 L 1816 22 L 1816 960 L ${dc[15].right} 960" fill="none" stroke="${MAROON}" stroke-width="1.25" stroke-dasharray="5,4" marker-end="url(#arrOpen)"/>

  ${dc.map((c) => c.svg).join('')}
`);

// ============================================================================
// MỤC 3.5: ĐỦ 15 CẶP SƠ ĐỒ LỚP 3 LỚP & TUẦN TỰ (HÌNH 3.19 – 3.48)
// Đồng bộ tuyệt đối tên hàm/tham số; mọi UC có MHThongBao; phaseDividers thay alt sai;
// không gộp 2 hàm trên 1 mũi tên; không mã HTTP hay SLA trong sơ đồ tuần tự!
// ============================================================================

// --- UC01 (3.19 / 3.20) ---
diagrams['Hinh_3_19_UC01_Class3Lop'] = class3Layer(
  { name: 'MHDatGiuCho', controls: ['cbbTrangThaiLoc : Select', 'txtGiaToiDa : Number', 'btnLocPhong : Button', 'dgvPhongTrong : Table', 'cbbPhongChon : Select', 'dtpNgayXemPhong : Date', 'txtHoTenKhach : Input', 'txtSoDienThoai : Input', 'btnGuiYeuCauGiuCho : Button'], methods: ['+ HienThi()', '+ btnLocPhong_Click()', '+ btnGuiYeuCauGiuCho_Click()'] },
  { name: 'BookingService', attrs: ['- roomDB : RoomDB', '- bookingDB : BookingDB', '- minio : MinIOStorage', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> listPublicRooms(status, maxPrice)', '+ <<static>> createBooking(payload)'] },
  [
    { name: 'RoomDB', methods: ['+ <<static>> listAll(filter)', '+ <<static>> findById(id, client)', '+ <<static>> updateStatus(id, st, opts, client)'] },
    { name: 'BookingDB', methods: ['+ <<static>> create(data, client)'] },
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
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': BookingDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnLocPhong_Click(status, maxPrice)' },
    { from: 1, to: 3, text: '2: listPublicRooms(status, maxPrice)' },
    { from: 3, to: 4, text: '3: listAll({ status, maxPrice })' },
    { from: 4, to: 3, text: '4: rooms[]', ret: true },
    { from: 3, to: 5, text: '5: getPublicUrl(publicImageKey)' },
    { from: 5, to: 3, text: '6: publicImageUrl', ret: true },
    { from: 3, to: 1, text: '7: danhSachPhongTrong[]', ret: true },
    { from: 1, to: 0, text: '8: hienThiDanhSachPhong', ret: true },
    { from: 0, to: 1, text: '9: btnGuiYeuCauGiuCho_Click(payload)' },
    { from: 1, to: 3, text: '10: createBooking(payload)' },
    { from: 3, to: 4, text: '11: findById(roomId, txClient)' },
    { from: 4, to: 3, text: '12: room', ret: true },
    { from: 3, to: 1, text: '13: baoLoi("Phòng không còn trống")', ret: true },
    { from: 1, to: 2, text: '14: CapNhatThongBao("Phòng đã được giữ")' },
    { from: 3, to: 6, text: '15: create(bookingData, txClient)' },
    { from: 6, to: 3, text: '16: booking', ret: true },
    { from: 3, to: 4, text: '17: updateStatus(roomId, "DANG_GIU_CHO", {}, txClient)' },
    { from: 4, to: 3, text: '18: updatedRoom', ret: true },
    { from: 3, to: 7, text: '19: insertLog(BOOKING_CREATED)' },
    { from: 7, to: 3, text: '20: logOk', ret: true },
    { from: 3, to: 8, text: '21: create(staffNotification)' },
    { from: 8, to: 3, text: '22: notifOk', ret: true },
    { from: 3, to: 1, text: '23: bookingCreated', ret: true },
    { from: 1, to: 2, text: '24: CapNhatThongBao("Đặt giữ chỗ thành công")' },
    { from: 1, to: 0, text: '25: hienThiKetQuaGiuCho', ret: true },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 12, rowMid: 14, rowEnd: 24, guard1: 'Phòng không còn TRONG', guard2: 'Phòng TRONG (đặt thành công)' }],
  1620,
  { 3: [[1, 6], [9, 22]] }
);

// --- UC02 (3.21 / 3.22) — MỚI ---
diagrams['Hinh_3_21_UC02_Class3Lop'] = class3Layer(
  { name: 'MHDangNhap', controls: ['txtTenDangNhap : Input', 'txtMatKhau : Password', 'btnDangNhap : Button', 'btnVaoCheDoKhach : Button'], methods: ['+ HienThi()', '+ btnDangNhap_Click()', '+ btnVaoCheDoKhach_Click()'] },
  { name: 'AuthService', attrs: ['- userDB : UserDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> login(username, password)'] },
  [
    { name: 'UserDB', methods: ['+ <<static>> findByUsername(username)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_22_UC02_Sequence'] = buildSequenceDiagram(
  [
    { label: 'u: NguoiDung', type: 'actor' },
    { label: ': MHDangNhap', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': AuthService', type: 'control' },
    { label: ': UserDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnDangNhap_Click(username, password)' },
    { from: 1, to: 3, text: '2: login(username, password)' },
    { from: 3, to: 4, text: '3: findByUsername(username)' },
    { from: 4, to: 3, text: '4: user / null', ret: true },
    { from: 3, to: 3, text: '5: verifyPassword & checkActive' },
    { from: 3, to: 1, text: '6: baoLoi("Sai thông tin hoặc bị khóa")', ret: true },
    { from: 1, to: 2, text: '7: CapNhatThongBao("Đăng nhập thất bại")' },
    { from: 1, to: 0, text: '8: hienThiYeuCauNhapLai', ret: true },
    { from: 3, to: 5, text: '9: insertLog(LOGIN)' },
    { from: 5, to: 3, text: '10: logOk', ret: true },
    { from: 3, to: 1, text: '11: { token, user }', ret: true },
    { from: 1, to: 2, text: '12: CapNhatThongBao("Đăng nhập thành công")' },
    { from: 1, to: 0, text: '13: dieuHuongTheoVaiTro', ret: true },
  ],
  [{ colStart: 0, colEnd: 5, rowStart: 5, rowMid: 8, rowEnd: 13, guard1: 'Sai mật khẩu / tài khoản bị khóa', guard2: 'Xác thực hợp lệ' }],
  1480,
  { 3: [[1, 10]] }
);

// --- UC03 (3.23 / 3.24) ---
diagrams['Hinh_3_23_UC03_Class3Lop'] = class3Layer(
  { name: 'MHLapHopDong', controls: ['dgvGiuCho : Table', 'cbbGiuCho : Select', 'txtHoTenKhach : Input', 'txtCCCD : Input', 'txtTienCoc : Number', 'dtpNgayBatDau : Date', 'dtpNgayKetThuc : Date', 'fileAnhBanGiao : FileInput', 'btnLapHopDong : Button', 'btnTuChoiGiuCho : Button'], methods: ['+ HienThi()', '+ btnLapHopDong_Click()', '+ btnTuChoiGiuCho_Click(bookingId)'] },
  { name: 'ContractService', attrs: ['- bookingDB : BookingDB', '- contractDB : ContractDB', '- roomDB : RoomDB', '- minio : MinIOStorage', '- inspect : InspectionMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> checkIn(nv, payload, file)', '+ <<static>> rejectBooking(nv, bookingId, note)'] },
  [
    { name: 'BookingDB', methods: ['+ <<static>> findById(id)', '+ <<static>> updateStatus(id, st, staffId)'] },
    { name: 'ContractDB', methods: ['+ <<static>> create(data, client)'] },
    { name: 'RoomDB', methods: ['+ <<static>> updateStatus(id, st, opts, client)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
    { name: 'InspectionMongoDB', methods: ['+ <<static>> insertInspection(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_24_UC03_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv: NhanVienVanHanh', type: 'actor' },
    { label: ': MHLapHopDong', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': ContractService', type: 'control' },
    { label: ': BookingDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': ContractDB', type: 'entity' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': InspectionMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnLapHopDong_Click(payload, file)' },
    { from: 1, to: 3, text: '2: checkIn(nv, payload, file)' },
    { from: 3, to: 5, text: '3: putUploadFile("private-evidence", "checkin", file)' },
    { from: 5, to: 3, text: '4: uploadedKey', ret: true },
    { from: 3, to: 6, text: '5: create(contractData, txClient)' },
    { from: 6, to: 3, text: '6: contract', ret: true },
    { from: 3, to: 4, text: '7: updateStatus(bookingId, "DA_DUYET", nv.id)' },
    { from: 4, to: 3, text: '8: updatedBooking', ret: true },
    { from: 3, to: 7, text: '9: updateStatus(roomId, "DANG_THUE", {}, txClient)' },
    { from: 7, to: 3, text: '10: updatedRoom', ret: true },
    { from: 3, to: 8, text: '11: insertInspection(CHECK_IN, mediaKeys)' },
    { from: 8, to: 3, text: '12: inspectionDoc', ret: true },
    { from: 3, to: 9, text: '13: insertLog(CONTRACT_CHECKIN)' },
    { from: 9, to: 3, text: '14: logOk', ret: true },
    { from: 3, to: 1, text: '15: ketQuaLapHopDong', ret: true },
    { from: 1, to: 2, text: '16: CapNhatThongBao("Lập HĐ thành công")' },
    { from: 1, to: 0, text: '17: capNhatDanhSachHopDong', ret: true },
    { from: 0, to: 1, text: '18: btnTuChoiGiuCho_Click(bookingId)' },
    { from: 1, to: 3, text: '19: rejectBooking(nv, bookingId, note)' },
    { from: 3, to: 4, text: '20: findById(bookingId)' },
    { from: 4, to: 3, text: '21: booking', ret: true },
    { from: 3, to: 4, text: '22: updateStatus(bookingId, "TU_CHOI", nv.id)' },
    { from: 4, to: 3, text: '23: rejectedBooking', ret: true },
    { from: 3, to: 7, text: '24: updateStatus(roomId, "TRONG", {}, txClient)' },
    { from: 7, to: 3, text: '25: readyRoom', ret: true },
    { from: 3, to: 9, text: '26: insertLog(BOOKING_REJECTED)' },
    { from: 9, to: 3, text: '27: logOk', ret: true },
    { from: 3, to: 1, text: '28: daMoLaiPhongTrong', ret: true },
    { from: 1, to: 2, text: '29: CapNhatThongBao("Đã hủy phiếu giữ chỗ")' },
    { from: 1, to: 0, text: '30: hienThiPhongTrong', ret: true },
  ],
  [{ colStart: 0, colEnd: 9, rowStart: 0, rowMid: 17, rowEnd: 30, guard1: 'Duyệt giữ chỗ & Lập hợp đồng Check-in', guard2: 'Từ chối / Hủy phiếu giữ chỗ' }],
  1680,
  { 3: [[1, 14], [18, 27]] }
);

// --- UC04 (3.25 / 3.26) — MỚI ---
diagrams['Hinh_3_25_UC04_Class3Lop'] = class3Layer(
  { name: 'MHHopDongCuaToi', controls: ['dgvHopDongCuaToi : Table', 'cbbHopDongYC : Select', 'cbbLoaiYeuCau : Select', 'dtpNgayMongMuon : Date', 'txtLyDoYeuCau : Input', 'btnGuiYeuCauHopDong : Button'], methods: ['+ HienThi()', '+ btnGuiYeuCauHopDong_Click()'] },
  { name: 'ContractService', attrs: ['- contractDB : ContractDB', '- minio : MinIOStorage', '- inspect : InspectionMongoDB', '- notify : NotificationMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> listMyContracts(user)', '+ <<static>> tenantRequestAction(user, id, type, date, reason)'] },
  [
    { name: 'ContractDB', methods: ['+ <<static>> listByTenant(uid)', '+ <<static>> findById(id)', '+ <<static>> updateRequest(id, st, date, reason)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> getPresignedUrl(key)'] },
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
    { from: 1, to: 3, text: '2: listMyContracts(user)' },
    { from: 3, to: 4, text: '3: listByTenant(user.id)' },
    { from: 4, to: 3, text: '4: contracts[]', ret: true },
    { from: 3, to: 5, text: '5: getPresignedUrl(checkinKey)' },
    { from: 5, to: 3, text: '6: checkinUrl', ret: true },
    { from: 3, to: 1, text: '7: danhSachHopDong[]', ret: true },
    { from: 1, to: 0, text: '8: hienThiHopDongCuaToi', ret: true },
    { from: 0, to: 1, text: '9: btnGuiYeuCauHopDong_Click()' },
    { from: 1, to: 3, text: '10: tenantRequestAction(user, id, type, date, reason)' },
    { from: 3, to: 4, text: '11: findById(id)' },
    { from: 4, to: 3, text: '12: contract', ret: true },
    { from: 3, to: 1, text: '13: baoLoi("Hợp đồng đã thanh lý")', ret: true },
    { from: 1, to: 2, text: '14: CapNhatThongBao("Không thể gửi yêu cầu")' },
    { from: 3, to: 4, text: '15: updateRequest(id, nextStatus, date, reason)' },
    { from: 4, to: 3, text: '16: updatedContract', ret: true },
    { from: 3, to: 6, text: '17: insertInspection(TENANT_REQUEST)' },
    { from: 6, to: 3, text: '18: inspectOk', ret: true },
    { from: 3, to: 7, text: '19: create(staffNotification)' },
    { from: 7, to: 3, text: '20: notifOk', ret: true },
    { from: 3, to: 8, text: '21: insertLog(TENANT_REQUEST)' },
    { from: 8, to: 3, text: '22: logOk', ret: true },
    { from: 3, to: 1, text: '23: updatedContract', ret: true },
    { from: 1, to: 2, text: '24: CapNhatThongBao("Đã gửi yêu cầu")' },
    { from: 1, to: 0, text: '25: capNhatTrangThaiHopDong', ret: true },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 12, rowMid: 14, rowEnd: 24, guard1: 'Hợp đồng đã thanh lý / không hợp lệ', guard2: 'Hợp đồng đang hiệu lực' }],
  1660,
  { 3: [[1, 6], [9, 22]] }
);

// --- UC05 (3.27 / 3.28) — Gồm cả Gia hạn hợp đồng + Check-out + Sẵn sàng! ---
diagrams['Hinh_3_27_UC05_Class3Lop'] = class3Layer(
  { name: 'MHThanhLyTraPhong', controls: ['dgvGiaHanChoDuyet : Table', 'btnDuyetGiaHan : Button', 'cbbHopDongDangThue : Select', 'txtPhiHuHai : Number', 'txtPhiVeSinhNgoai : Number', 'fileAnhCheckOut : FileInput', 'btnThanhLyCheckOut : Button', 'cbbPhongDangChuanBi : Select', 'fileAnhVeSinhDatChuan : FileInput', 'btnXacNhanPhongSanSang : Button'], methods: ['+ btnDuyetGiaHan_Click(id, ok)', '+ btnThanhLyCheckOut_Click()', '+ btnXacNhanPhongSanSang_Click()'] },
  { name: 'ContractService', attrs: ['- contractDB : ContractDB', '- roomDB : RoomDB', '- minio : MinIOStorage', '- inspect : InspectionMongoDB', '- notify : NotificationMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> approveExtension(nv, id, newEndDate, ok, note)', '+ <<static>> checkOut(nv, id, fees, file)', '+ <<static>> confirmRoomReady(nv, roomId, note, file)'] },
  [
    { name: 'ContractDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> extendContract(id, opts, client)', '+ <<static>> terminate(id, fees, client)'] },
    { name: 'RoomDB', methods: ['+ <<static>> findById(id, client)', '+ <<static>> updateStatus(id, st, opts, client)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
    { name: 'InspectionMongoDB', methods: ['+ <<static>> insertInspection(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_28_UC05_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv: NhanVienVanHanh', type: 'actor' },
    { label: ': MHThanhLyTraPhong', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': ContractService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': ContractDB', type: 'entity' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': InspectionMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    // Giai đoạn 1: Gia hạn hợp đồng
    { from: 0, to: 1, text: '1: btnDuyetGiaHan_Click(id, true)' },
    { from: 1, to: 3, text: '2: approveExtension(nv, id, newEndDate, true, note)' },
    { from: 3, to: 5, text: '3: extendContract(id, { newEndDate, true }, tx)' },
    { from: 5, to: 3, text: '4: extendedContract', ret: true },
    { from: 3, to: 8, text: '5: create(tenantNotification)' },
    { from: 8, to: 3, text: '6: notifOk', ret: true },
    { from: 3, to: 9, text: '7: insertLog(CONTRACT_EXTENDED)' },
    { from: 9, to: 3, text: '8: logOk', ret: true },
    { from: 3, to: 1, text: '9: ketQuaGiaHan', ret: true },
    { from: 1, to: 2, text: '10: CapNhatThongBao("Đã duyệt gia hạn HĐ")' },
    { from: 1, to: 0, text: '11: capNhatDanhSachHD', ret: true },
    // Giai đoạn 2: Thanh lý Check-out (có alt lỗi thiếu ảnh / phí âm)
    { from: 0, to: 1, text: '12: btnThanhLyCheckOut_Click(id, fees, file)' },
    { from: 1, to: 3, text: '13: checkOut(nv, id, fees, file)' },
    { from: 3, to: 1, text: '14: baoLoi("Thiếu ảnh hoặc chi phí âm")', ret: true },
    { from: 1, to: 2, text: '15: CapNhatThongBao("Vui lòng kiểm tra lại")' },
    { from: 3, to: 4, text: '16: putUploadFile("private-evidence", "checkout", file)' },
    { from: 4, to: 3, text: '17: checkoutKey', ret: true },
    { from: 3, to: 5, text: '18: terminate(id, fees, tx)' },
    { from: 5, to: 3, text: '19: terminatedContract', ret: true },
    { from: 3, to: 6, text: '20: updateStatus(roomId, "DANG_CHUAN_BI", {}, tx)' },
    { from: 6, to: 3, text: '21: updatedRoom', ret: true },
    { from: 3, to: 7, text: '22: insertInspection(CHECK_OUT)' },
    { from: 7, to: 3, text: '23: inspectOk', ret: true },
    { from: 3, to: 9, text: '24: insertLog(CONTRACT_CHECKOUT)' },
    { from: 9, to: 3, text: '25: logOk', ret: true },
    { from: 3, to: 1, text: '26: ketQuaThanhLy', ret: true },
    { from: 1, to: 2, text: '27: CapNhatThongBao("Đã thanh lý, chờ dọn phòng")' },
    { from: 1, to: 0, text: '28: hienThiPhongDangChuanBi', ret: true },
    // Giai đoạn 3: Xác nhận phòng vệ sinh đạt chuẩn
    { from: 0, to: 1, text: '29: btnXacNhanPhongSanSang_Click(roomId, cleanFile)' },
    { from: 1, to: 3, text: '30: confirmRoomReady(nv, roomId, note, cleanFile)' },
    { from: 3, to: 4, text: '31: putUploadFile("private-evidence", "cleaning", cleanFile)' },
    { from: 4, to: 3, text: '32: cleaningKey', ret: true },
    { from: 3, to: 6, text: '33: updateStatus(roomId, "TRONG", opts, tx)' },
    { from: 6, to: 3, text: '34: readyRoom', ret: true },
    { from: 3, to: 7, text: '35: insertInspection(CLEANING_READY)' },
    { from: 7, to: 3, text: '36: inspectOk', ret: true },
    { from: 3, to: 9, text: '37: insertLog(ROOM_CONFIRMED_READY)' },
    { from: 9, to: 3, text: '38: logOk', ret: true },
    { from: 3, to: 1, text: '39: phongSanSang', ret: true },
    { from: 1, to: 2, text: '40: CapNhatThongBao("Đã mở lại phòng Trống")' },
    { from: 1, to: 0, text: '41: capNhatDanhSachPhong', ret: true },
  ],
  [{ colStart: 1, colEnd: 9, rowStart: 13, rowMid: 15, rowEnd: 27, guard1: 'Thiếu ảnh / khấu trừ âm', guard2: 'Dữ liệu hợp lệ' }],
  1680,
  { 3: [[1, 8], [12, 25], [29, 38]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1: Duyệt / Từ chối gia hạn hợp đồng' },
    { beforeRow: 11, label: 'Giai đoạn 2: Thanh lý Check-out & quyết toán cọc' },
    { beforeRow: 28, label: 'Giai đoạn 3 (sau dọn vệ sinh): Xác nhận phòng sẵn sàng' },
  ]
);

// --- UC06 (3.29 / 3.30) — Khớp Đoạn mã 4.2 (removeObject khi lỗi cả Reading lẫn Invoice!) ---
diagrams['Hinh_3_29_UC06_Class3Lop'] = class3Layer(
  { name: 'MHChotDienNuoc', controls: ['cbbPhongDangThue : Select', 'txtKyHoaDon : Input', 'txtChiSoDienCu : Number', 'txtChiSoDienMoi : Number', 'txtChiSoNuocCu : Number', 'txtChiSoNuocMoi : Number', 'fileAnhDongHo : FileInput', 'btnChotVaPhatHanh : Button'], methods: ['+ HienThi()', '+ btnChotVaPhatHanh_Click()'] },
  { name: 'BillingService', attrs: ['- minio : MinIOStorage', '- readingDB : UtilityReadingDB', '- invoiceDB : InvoiceDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> recordReadingAndIssueInvoice(payload, file)'] },
  [
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
    { name: 'UtilityReadingDB', methods: ['+ <<static>> create(data, client)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> create(data, client)', '+ <<static>> addItem(invId, item, client)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_30_UC06_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv: NhanVienVanHanh', type: 'actor' },
    { label: ': MHChotDienNuoc', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': BillingService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': UtilityReadingDB', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnChotVaPhatHanh_Click(payload, file)' },
    { from: 1, to: 3, text: '2: recordReadingAndIssueInvoice(payload, file)' },
    { from: 3, to: 4, text: '3: putUploadFile("private-evidence", "readings", file)' },
    { from: 4, to: 3, text: '4: uploadedKey', ret: true },
    { from: 3, to: 5, text: '5: create(readingData, txClient)' },
    { from: 5, to: 3, text: '6: reading / lỗi CHECK', ret: true },
    { from: 3, to: 6, text: '7: create(invoicePayload, txClient)' },
    { from: 6, to: 3, text: '8: invoice / lỗi giao dịch', ret: true },
    { from: 3, to: 6, text: '9: addItem(invoice.id, item, txClient)' },
    { from: 6, to: 3, text: '10: itemSaved', ret: true },
    { from: 3, to: 4, text: '11: removeObject(uploadedKey)' },
    { from: 4, to: 3, text: '12: removed', ret: true },
    { from: 3, to: 1, text: '13: baoLoi("Vi phạm ràng buộc / trùng kỳ")', ret: true },
    { from: 1, to: 2, text: '14: CapNhatThongBao("Đã hủy thao tác & xóa ảnh")' },
    { from: 3, to: 7, text: '15: insertLog(UTILITY_AND_INVOICE_ISSUED)' },
    { from: 7, to: 3, text: '16: logOk', ret: true },
    { from: 3, to: 1, text: '17: { reading, invoice }', ret: true },
    { from: 1, to: 2, text: '18: CapNhatThongBao("Phát hành hóa đơn thành công")' },
    { from: 1, to: 0, text: '19: capNhatLichSuChot', ret: true },
  ],
  [{ colStart: 1, colEnd: 7, rowStart: 10, rowMid: 14, rowEnd: 18, guard1: 'Lỗi PG ở UtilityReadingDB.create hoặc InvoiceDB.create (xóa tệp MinIO)', guard2: 'Giao dịch PG thành công' }],
  1620,
  { 3: [[1, 16]] }
);

// --- UC07 (3.31 / 3.32) ---
diagrams['Hinh_3_31_UC07_Class3Lop'] = class3Layer(
  { name: 'MHHoaDonCuaToi', controls: ['dgvHoaDonCuaToi : Table', 'cbbHoaDonNop : Select', 'txtMaGiaoDich : Input', 'txtSoTienChuyen : Number', 'fileAnhBienLai : FileInput', 'btnNopMinhChung : Button'], methods: ['+ HienThi()', '+ btnNopMinhChung_Click()'] },
  { name: 'BillingService', attrs: ['- minio : MinIOStorage', '- invoiceDB : InvoiceDB', '- paymentDB : PaymentDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> listMyInvoices(user)', '+ <<static>> submitPaymentProof(user, invId, payload, file)'] },
  [
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)', '+ <<static>> getPresignedUrl(key, ttl)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> listByTenant(uid)', '+ <<static>> findById(id, client)', '+ <<static>> updateStatus(id, st, opts, client)'] },
    { name: 'PaymentDB', methods: ['+ <<static>> create(data, client)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_32_UC07_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nt: NguoiThueTro', type: 'actor' },
    { label: ': MHHoaDonCuaToi', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': BillingService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': PaymentDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: HienThi()' },
    { from: 1, to: 3, text: '2: listMyInvoices(user)' },
    { from: 3, to: 5, text: '3: listByTenant(user.id)' },
    { from: 5, to: 3, text: '4: invoices[]', ret: true },
    { from: 3, to: 4, text: '5: getPresignedUrl(meterPhotoKey, 600)' },
    { from: 4, to: 3, text: '6: presignedUrl', ret: true },
    { from: 3, to: 1, text: '7: danhSachHoaDon[]', ret: true },
    { from: 1, to: 0, text: '8: hienThiChiTietHoaDon', ret: true },
    { from: 0, to: 1, text: '9: btnNopMinhChung_Click(payload, file)' },
    { from: 1, to: 3, text: '10: submitPaymentProof(user, invId, payload, file)' },
    { from: 3, to: 4, text: '11: putUploadFile("private-evidence", "receipts", file)' },
    { from: 4, to: 3, text: '12: uploadedKey', ret: true },
    { from: 3, to: 5, text: '13: findById(invId, txClient)' },
    { from: 5, to: 3, text: '14: invoice', ret: true },
    { from: 3, to: 4, text: '15: removeObject(uploadedKey)' },
    { from: 4, to: 3, text: '16: removed', ret: true },
    { from: 3, to: 1, text: '17: baoLoi("Không hợp lệ / đã thanh toán")', ret: true },
    { from: 1, to: 2, text: '18: CapNhatThongBao("Không thể nộp biên lai")' },
    { from: 3, to: 6, text: '19: create(paymentData, txClient)' },
    { from: 6, to: 3, text: '20: payment', ret: true },
    { from: 3, to: 5, text: '21: updateStatus(invId, "CHO_DOI_SOAT", {}, txClient)' },
    { from: 5, to: 3, text: '22: updatedInvoice', ret: true },
    { from: 3, to: 7, text: '23: create(staffNotification)' },
    { from: 7, to: 3, text: '24: notifOk', ret: true },
    { from: 3, to: 1, text: '25: paymentSubmitted', ret: true },
    { from: 1, to: 2, text: '26: CapNhatThongBao("Đã gửi biên lai chờ đối soát")' },
    { from: 1, to: 0, text: '27: capNhatTrangThaiHoaDon', ret: true },
  ],
  [{ colStart: 1, colEnd: 7, rowStart: 14, rowMid: 18, rowEnd: 26, guard1: 'Sai quyền / đã thanh toán (xóa ảnh MinIO)', guard2: 'Hợp lệ' }],
  1620,
  { 3: [[1, 6], [9, 24]] }
);

// --- UC08 (3.33 / 3.34) — Bổ sung markOverdue() + gửi xác nhận hoàn tất cho khách + MHThongBao ---
diagrams['Hinh_3_33_UC08_Class3Lop'] = class3Layer(
  { name: 'MHDoiSoatThuNgan', controls: ['cbbTrangThaiHoaDon : Select', 'dgvHoaDonChoDoiSoat : Table', 'txtGhiChuDoiSoat : Input', 'btnXacNhanThuTien : Button', 'btnTuChoiMinhChung : Button', 'btnCapNhatQuaHan : Button'], methods: ['+ HienThi()', '+ btnXacNhanThuTien_Click()', '+ btnTuChoiMinhChung_Click()', '+ btnCapNhatQuaHan_Click()'] },
  { name: 'BillingService', attrs: ['- paymentDB : PaymentDB', '- invoiceDB : InvoiceDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB', '- minio : MinIOStorage'], methods: ['+ <<static>> getReceiptUrls()', '+ <<static>> reconcilePayment(nv, payId, ok, note)', '+ <<static>> markOverdueInvoices()'] },
  [
    { name: 'MinIOStorage', methods: ['+ <<static>> getPresignedUrl(key, ttl)'] },
    { name: 'PaymentDB', methods: ['+ <<static>> reconcile(id, data, client)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> updateStatus(id, st, opts, client)', '+ <<static>> markOverdue()'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_34_UC08_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv: NhanVienVanHanh', type: 'actor' },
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
    { from: 1, to: 3, text: '2: getReceiptUrls()' },
    { from: 3, to: 4, text: '3: getPresignedUrl(receiptKey, 600)' },
    { from: 4, to: 3, text: '4: presignedUrl', ret: true },
    { from: 3, to: 1, text: '5: danhSachAnhBienLai[]', ret: true },
    { from: 1, to: 0, text: '6: hienThiBangDoiSoat', ret: true },
    { from: 0, to: 1, text: '7: btnXacNhanThuTien_Click(payId, note)' },
    { from: 1, to: 3, text: '8: reconcilePayment(nv, payId, true, note)' },
    { from: 3, to: 5, text: '9: reconcile(payId, { status: "DA_XAC_NHAN" }, tx)' },
    { from: 5, to: 3, text: '10: reconciledPayment', ret: true },
    { from: 3, to: 6, text: '11: updateStatus(invId, "DA_THANH_TOAN", opts, tx)' },
    { from: 6, to: 3, text: '12: updatedInvoice', ret: true },
    { from: 3, to: 7, text: '13: insertLog(PAYMENT_RECONCILED_APPROVED)' },
    { from: 7, to: 3, text: '14: logOk', ret: true },
    { from: 3, to: 8, text: '15: create(tenantConfirmNotification)' },
    { from: 8, to: 3, text: '16: notifOk', ret: true },
    { from: 3, to: 1, text: '17: daDongBoDoanhThu', ret: true },
    { from: 1, to: 2, text: '18: CapNhatThongBao("Đã xác nhận thu tiền")' },
    { from: 0, to: 1, text: '19: btnTuChoiMinhChung_Click(payId, note)' },
    { from: 1, to: 3, text: '20: reconcilePayment(nv, payId, false, note)' },
    { from: 3, to: 5, text: '21: reconcile(payId, { status: "TU_CHOI" }, tx)' },
    { from: 5, to: 3, text: '22: rejectedPayment', ret: true },
    { from: 3, to: 6, text: '23: updateStatus(invId, "CHO_THANH_TOAN", {}, tx)' },
    { from: 6, to: 3, text: '24: updatedInvoice', ret: true },
    { from: 3, to: 8, text: '25: create(tenantRejectNotification)' },
    { from: 8, to: 3, text: '26: notifOk', ret: true },
    { from: 3, to: 1, text: '27: yeuCauNopLaiBienLai', ret: true },
    { from: 1, to: 2, text: '28: CapNhatThongBao("Đã từ chối biên lai")' },
    { from: 0, to: 1, text: '29: btnCapNhatQuaHan_Click()' },
    { from: 1, to: 3, text: '30: markOverdueInvoices()' },
    { from: 3, to: 6, text: '31: markOverdue()' },
    { from: 6, to: 3, text: '32: overdueRows[]', ret: true },
    { from: 3, to: 1, text: '33: ketQuaQuetQuaHan', ret: true },
    { from: 1, to: 2, text: '34: CapNhatThongBao("Đã cập nhật HĐ quá hạn")' },
  ],
  [{ colStart: 0, colEnd: 8, rowStart: 6, rowMid: 18, rowEnd: 28, guard1: 'Xác nhận thu tiền (khớp sao kê)', guard2: 'Từ chối biên lai chưa khớp' }],
  1660,
  { 3: [[1, 4], [7, 16], [19, 26], [29, 32]] },
  [{ beforeRow: 28, label: 'Chức năng quét hóa đơn quá hạn thanh toán' }]
);

// --- UC09 (3.35 / 3.36) — phaseDividers thay alt, tách findById & confirm, thêm MHThongBao ---
diagrams['Hinh_3_35_UC09_Class3Lop'] = class3Layer(
  { name: 'MHBaoTriKhachThue', controls: ['txtTieuDeSuCo : Input', 'cbbMucDoUuTien : Select', 'txtMoTaSuCo : TextArea', 'fileAnhSuCo : FileInput', 'btnGuiPhieuBaoTri : Button', 'dgvPhieuBaoTriCuaToi : Table', 'btnXacNhanNghiemThu : Button'], methods: ['+ HienThi()', '+ btnGuiPhieuBaoTri_Click()', '+ btnXacNhanNghiemThu_Click(id)'] },
  { name: 'MaintenanceService', attrs: ['- ticketDB : MaintenanceTicketDB', '- minio : MinIOStorage', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> createTicket(user, payload, file)', '+ <<static>> tenantConfirm(user, ticketId, note)'] },
  [
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> create(data, client)', '+ <<static>> findById(id)', '+ <<static>> confirm(id)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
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
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnGuiPhieuBaoTri_Click(payload, file)' },
    { from: 1, to: 3, text: '2: createTicket(user, payload, file)' },
    { from: 3, to: 4, text: '3: putUploadFile("private-evidence", "issues", file)' },
    { from: 4, to: 3, text: '4: uploadedKey', ret: true },
    { from: 3, to: 5, text: '5: create(ticketData, txClient)' },
    { from: 5, to: 3, text: '6: ticket', ret: true },
    { from: 3, to: 6, text: '7: insertEvent(CREATED, mediaKeys)' },
    { from: 6, to: 3, text: '8: eventOk', ret: true },
    { from: 3, to: 7, text: '9: insertLog(TICKET_CREATED)' },
    { from: 7, to: 3, text: '10: logOk', ret: true },
    { from: 3, to: 8, text: '11: create(staffNotification)' },
    { from: 8, to: 3, text: '12: notifOk', ret: true },
    { from: 3, to: 1, text: '13: ticketCreated', ret: true },
    { from: 1, to: 2, text: '14: CapNhatThongBao("Đã gửi phiếu bảo trì")' },
    { from: 1, to: 0, text: '15: capNhatDanhSachPhieu', ret: true },
    { from: 0, to: 1, text: '16: btnXacNhanNghiemThu_Click(ticketId)' },
    { from: 1, to: 3, text: '17: tenantConfirm(user, ticketId, note)' },
    { from: 3, to: 5, text: '18: findById(ticketId)' },
    { from: 5, to: 3, text: '19: ticket', ret: true },
    { from: 3, to: 5, text: '20: confirm(ticketId)' },
    { from: 5, to: 3, text: '21: updatedTicket ("HOAN_THANH")', ret: true },
    { from: 3, to: 6, text: '22: insertEvent(TENANT_CONFIRMED)' },
    { from: 6, to: 3, text: '23: eventOk', ret: true },
    { from: 3, to: 7, text: '24: insertLog(TICKET_CONFIRMED)' },
    { from: 7, to: 3, text: '25: logOk', ret: true },
    { from: 3, to: 1, text: '26: daDongPhieuBaoTri', ret: true },
    { from: 1, to: 2, text: '27: CapNhatThongBao("Đã xác nhận nghiệm thu")' },
    { from: 1, to: 0, text: '28: hienThiTrangThaiHoanThanh', ret: true },
  ],
  [],
  1660,
  { 3: [[1, 12], [16, 25]] },
  [
    { beforeRow: 0, label: 'Phiên 1: Người thuê tạo phiếu sự cố kèm ảnh' },
    { beforeRow: 15, label: 'Phiên 2 (sau sửa chữa): Người thuê xác nhận nghiệm thu' },
  ]
);

// --- UC10 (3.37 / 3.38) — MỚI ---
diagrams['Hinh_3_37_UC10_Class3Lop'] = class3Layer(
  { name: 'MHDieuPhoiBaoTri', controls: ['cbbTrangThaiBaoTri : Select', 'cbbKyThuatVien : Select', 'txtGhiChuDieuPhoi : Input', 'dgvPhieuBaoTri : Table', 'btnGanKTV : Button'], methods: ['+ HienThi()', '+ btnGanKTV_Click(ticketId)'] },
  { name: 'MaintenanceService', attrs: ['- userDB : UserDB', '- ticketDB : MaintenanceTicketDB', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB', '- notify : NotificationMongoDB'], methods: ['+ <<static>> assignTicket(actor, ticketId, techId, note)'] },
  [
    { name: 'UserDB', methods: ['+ <<static>> findById(id)'] },
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> findById(id)', '+ <<static>> assign(id, data)'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> insertEvent(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'NotificationMongoDB', methods: ['+ <<static>> create(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_38_UC10_Sequence'] = buildSequenceDiagram(
  [
    { label: 'nv/ct: DieuPhoi', type: 'actor' },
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
    { from: 1, to: 3, text: '2: assignTicket(actor, ticketId, techId, note)' },
    { from: 3, to: 4, text: '3: findById(techId)' },
    { from: 4, to: 3, text: '4: techUser', ret: true },
    { from: 3, to: 1, text: '5: baoLoi("Không phải tài khoản KTV")', ret: true },
    { from: 1, to: 2, text: '6: CapNhatThongBao("Chọn lại kỹ thuật viên")' },
    { from: 3, to: 5, text: '7: findById(ticketId)' },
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
    { from: 1, to: 2, text: '18: CapNhatThongBao("Đã phân công kỹ thuật viên")' },
    { from: 1, to: 0, text: '19: capNhatBangDieuPhoi', ret: true },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 4, rowMid: 6, rowEnd: 18, guard1: 'Tài khoản không phải KTV', guard2: 'KTV hợp lệ' }],
  1660,
  { 3: [[1, 16]] }
);

// --- UC11 (3.39 / 3.40) — Thêm technicianStart(0đ vật tư), phaseDividers, MHThongBao ---
diagrams['Hinh_3_39_UC11_Class3Lop'] = class3Layer(
  { name: 'MHXuLyKyThuat', controls: ['dgvPhieuDuocGan : Table', 'cbbPhieuKTV : Select', 'txtMoTaKhaoSat : TextArea', 'dgvVatTuDong : Table', 'cbbBenChiuPhiDeXuat : Select', 'btnBatDauXuLy : Button', 'btnGuiBaoGia : Button', 'fileAnhNghiemThu : FileInput', 'btnHoanThanhSuaChua : Button'], methods: ['+ HienThi()', '+ btnBatDauXuLy_Click()', '+ btnGuiBaoGia_Click()', '+ btnHoanThanhSuaChua_Click()'] },
  { name: 'MaintenanceService', attrs: ['- ticketDB : MaintenanceTicketDB', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB', '- minio : MinIOStorage'], methods: ['+ <<static>> technicianStart(ktv, id, note)', '+ <<static>> technicianQuote(ktv, id, items, bearer)', '+ <<static>> technicianComplete(ktv, id, file)'] },
  [
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> startWork(id)', '+ <<static>> submitQuote(id, data)', '+ <<static>> complete(id, key)'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> insertEvent(doc)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)'] },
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
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnBatDauXuLy_Click(ticketId, note)' },
    { from: 1, to: 3, text: '2: technicianStart(ktv, ticketId, note)' },
    { from: 3, to: 4, text: '3: startWork(ticketId)' },
    { from: 4, to: 3, text: '4: updatedTicket ("DANG_XU_LY")', ret: true },
    { from: 3, to: 5, text: '5: insertEvent(STARTED_NO_MATERIALS)' },
    { from: 5, to: 3, text: '6: eventOk', ret: true },
    { from: 3, to: 1, text: '7: daBatDauSuaChua', ret: true },
    { from: 1, to: 2, text: '8: CapNhatThongBao("Đang xử lý sự cố")' },
    { from: 1, to: 0, text: '9: capNhatTrangThaiPhieu', ret: true },
    { from: 0, to: 1, text: '10: btnGuiBaoGia_Click(items, bearer)' },
    { from: 1, to: 3, text: '11: technicianQuote(ktv, ticketId, items, bearer)' },
    { from: 3, to: 4, text: '12: submitQuote(ticketId, { cost, bearer })' },
    { from: 4, to: 3, text: '13: quotedTicket', ret: true },
    { from: 3, to: 5, text: '14: insertEvent(QUOTE_SUBMITTED, items[])' },
    { from: 5, to: 3, text: '15: eventOk', ret: true },
    { from: 3, to: 6, text: '16: insertLog(TICKET_QUOTE_SUBMITTED)' },
    { from: 6, to: 3, text: '17: logOk', ret: true },
    { from: 3, to: 1, text: '18: daGuiBaoGia', ret: true },
    { from: 1, to: 2, text: '19: CapNhatThongBao("Chờ Chủ trọ duyệt giá")' },
    { from: 1, to: 0, text: '20: capNhatBangBaoGia', ret: true },
    { from: 0, to: 1, text: '21: btnHoanThanhSuaChua_Click(file)' },
    { from: 1, to: 3, text: '22: technicianComplete(ktv, ticketId, file)' },
    { from: 3, to: 7, text: '23: putUploadFile("private-evidence", "done", file)' },
    { from: 7, to: 3, text: '24: completionKey', ret: true },
    { from: 3, to: 4, text: '25: complete(ticketId, completionKey)' },
    { from: 4, to: 3, text: '26: completedTicket', ret: true },
    { from: 3, to: 5, text: '27: insertEvent(COMPLETED_WAITING_CONFIRM)' },
    { from: 5, to: 3, text: '28: eventOk', ret: true },
    { from: 3, to: 1, text: '29: choKhachNghiemThu', ret: true },
    { from: 1, to: 2, text: '30: CapNhatThongBao("Đã gửi ảnh nghiệm thu")' },
    { from: 1, to: 0, text: '31: hienThiHoanThanh', ret: true },
  ],
  [],
  1660,
  { 3: [[1, 6], [10, 17], [21, 28]] },
  [
    { beforeRow: 0, label: 'Tùy chọn A: Bắt đầu sửa chữa ngay (không tốn vật tư)' },
    { beforeRow: 9, label: 'Tùy chọn B: Khảo sát & gửi báo giá vật tư chờ duyệt' },
    { beforeRow: 20, label: 'Giai đoạn hoàn tất: Tải ảnh nghiệm thu sau sửa chữa' },
  ]
);

// --- UC12 (3.41 / 3.42) — Đồng bộ trạng thái "TU_CHOI" khớp DB, thêm MHThongBao ---
diagrams['Hinh_3_41_UC12_Class3Lop'] = class3Layer(
  { name: 'MHDuyetChiPhiBaoTri', controls: ['dgvPhieuChoDuyet : Table', 'cbbBenChiuPhiChot : Select', 'txtGhiChuPheDuyet : Input', 'btnPheDuyetChiPhi : Button', 'btnTuChoiBaoGia : Button'], methods: ['+ HienThi()', '+ btnPheDuyetChiPhi_Click()', '+ btnTuChoiBaoGia_Click()'] },
  { name: 'MaintenanceService', attrs: ['- ticketDB : MaintenanceTicketDB', '- timelineDB : TicketTimelineMongoDB', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> landlordApprove(ct, id, ok, bearer, note)'] },
  [
    { name: 'MaintenanceTicketDB', methods: ['+ <<static>> approveCost(id, opts)'] },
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
    { from: 0, to: 1, text: '1: btnPheDuyetChiPhi_Click(ticketId, bearer, note)' },
    { from: 1, to: 3, text: '2: landlordApprove(ct, ticketId, true, bearer, note)' },
    { from: 3, to: 4, text: '3: approveCost(ticketId, { approved: true, bearer })' },
    { from: 4, to: 3, text: '4: updatedTicket ("DANG_XU_LY")', ret: true },
    { from: 3, to: 5, text: '5: insertEvent(COST_APPROVED)' },
    { from: 5, to: 3, text: '6: eventOk', ret: true },
    { from: 3, to: 6, text: '7: insertLog(TICKET_COST_APPROVED)' },
    { from: 6, to: 3, text: '8: logOk', ret: true },
    { from: 3, to: 1, text: '9: ketQuaPheDuyet', ret: true },
    { from: 1, to: 2, text: '10: CapNhatThongBao("Đã phê duyệt chi phí")' },
    { from: 1, to: 0, text: '11: capNhatDanhSachDuyet', ret: true },
    { from: 0, to: 1, text: '12: btnTuChoiBaoGia_Click(ticketId, bearer, note)' },
    { from: 1, to: 3, text: '13: landlordApprove(ct, ticketId, false, bearer, note)' },
    { from: 3, to: 4, text: '14: approveCost(ticketId, { approved: false, bearer })' },
    { from: 4, to: 3, text: '15: rejectedTicket ("TU_CHOI")', ret: true },
    { from: 3, to: 5, text: '16: insertEvent(COST_REJECTED)' },
    { from: 5, to: 3, text: '17: eventOk', ret: true },
    { from: 3, to: 6, text: '18: insertLog(TICKET_COST_REJECTED)' },
    { from: 6, to: 3, text: '19: logOk', ret: true },
    { from: 3, to: 1, text: '20: yeuCauKhaoSatLaiGia', ret: true },
    { from: 1, to: 2, text: '21: CapNhatThongBao("Đã từ chối báo giá")' },
    { from: 1, to: 0, text: '22: capNhatDanhSachDuyet', ret: true },
  ],
  [{ colStart: 0, colEnd: 6, rowStart: 0, rowMid: 11, rowEnd: 22, guard1: 'Phê duyệt chi phí & chốt bên chịu', guard2: 'Từ chối báo giá (yêu cầu khảo sát lại)' }],
  1600,
  { 3: [[1, 8], [12, 19]] }
);

// --- UC13 (3.43 / 3.44) — MỚI ---
diagrams['Hinh_3_43_UC13_Class3Lop'] = class3Layer(
  { name: 'MHQuanTriHeThong', controls: ['dgvDanhMucPhong : Table', 'txtMaPhong : Input', 'fileAnhPhongCongKhai : FileInput', 'btnLuuPhong : Button', 'dgvBangGiaDichVu : Table', 'dgvNhanSu : Table'], methods: ['+ HienThi()', '+ btnLuuPhong_Click()', '+ btnLuuBangGia_Click(id, price)', '+ cbbVaiTro_Change(uid, role)'] },
  { name: 'AdminService', attrs: ['- roomDB : RoomDB', '- priceDB : ServicePriceDB', '- userDB : UserDB', '- minio : MinIOStorage', '- audit : AuditLogMongoDB'], methods: ['+ <<static>> createRoom(ct, data, file)', '+ <<static>> updateServicePrice(ct, id, price)', '+ <<static>> updateUserRole(id, role)'] },
  [
    { name: 'RoomDB', methods: ['+ <<static>> create(data)'] },
    { name: 'ServicePriceDB', methods: ['+ <<static>> update(id, data)'] },
    { name: 'UserDB', methods: ['+ <<static>> update(id, data)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)', '+ <<static>> removeObject(key)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> insertLog(doc)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_44_UC13_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ct: ChuTro', type: 'actor' },
    { label: ': MHQuanTriHeThong', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': AdminService', type: 'control' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': ServicePriceDB', type: 'entity' },
    { label: ': UserDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnLuuPhong_Click(roomData, file)' },
    { from: 1, to: 3, text: '2: createRoom(ct, roomData, file)' },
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
    { from: 1, to: 0, text: '15: capNhatDanhMucPhong', ret: true },
    { from: 0, to: 1, text: '16: btnLuuBangGia_Click(priceId, unitPrice)' },
    { from: 1, to: 3, text: '17: updateServicePrice(ct, priceId, unitPrice)' },
    { from: 3, to: 6, text: '18: update(priceId, { unitPrice, updatedBy })' },
    { from: 6, to: 3, text: '19: updatedPrice', ret: true },
    { from: 3, to: 8, text: '20: insertLog(SERVICE_PRICE_UPDATED)' },
    { from: 8, to: 3, text: '21: logOk', ret: true },
    { from: 3, to: 1, text: '22: updatedPrice', ret: true },
    { from: 1, to: 2, text: '23: CapNhatThongBao("Đã cập nhật bảng giá")' },
    { from: 0, to: 1, text: '24: cbbVaiTro_Change(userId, role)' },
    { from: 1, to: 3, text: '25: updateUserRole(userId, role)' },
    { from: 3, to: 7, text: '26: update(userId, { role })' },
    { from: 7, to: 3, text: '27: updatedUser', ret: true },
    { from: 3, to: 1, text: '28: updatedUser', ret: true },
    { from: 1, to: 2, text: '29: CapNhatThongBao("Đã cập nhật phân quyền")' },
  ],
  [{ colStart: 1, colEnd: 8, rowStart: 6, rowMid: 10, rowEnd: 14, guard1: 'Trùng mã phòng (xóa ảnh MinIO)', guard2: 'Hợp lệ' }],
  1660,
  { 3: [[1, 12], [16, 21], [24, 27]] },
  [
    { beforeRow: 0, label: 'Thao tác 1: Thêm phòng trọ mới kèm ảnh công khai' },
    { beforeRow: 15, label: 'Thao tác 2: Điều chỉnh bảng giá dịch vụ gốc' },
    { beforeRow: 23, label: 'Thao tác 3: Cập nhật phân quyền tài khoản' },
  ]
);

// --- UC14 (3.45 / 3.46) — MỚI ---
diagrams['Hinh_3_45_UC14_Class3Lop'] = class3Layer(
  { name: 'MHCongViecVanHanh', controls: ['txtTieuDeCongViec : Input', 'cbbNhanVienThucHien : Select', 'dtpHanHoanThanh : Date', 'btnGiaoViec : Button', 'dgvCongViec : Table', 'cbbTrangThaiCongViec : Select', 'btnLuuTienDo : Button'], methods: ['+ HienThi()', '+ btnGiaoViec_Click()', '+ btnLuuTienDo_Click(taskId, st)'] },
  { name: 'AdminService', attrs: ['- taskDB : StaffTaskDB', '- notify : NotificationMongoDB', '- audit : AuditLogMongoDB', '- minio : MinIOStorage'], methods: ['+ <<static>> assignTask(ct, payload)', '+ <<static>> updateTaskStatus(actor, taskId, st, file)'] },
  [
    { name: 'StaffTaskDB', methods: ['+ <<static>> create(data)', '+ <<static>> findById(id)', '+ <<static>> updateStatus(id, opts)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> putUploadFile(bucket, dir, file)'] },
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
    { label: ': AdminService', type: 'control' },
    { label: ': StaffTaskDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
    { label: ': NotificationMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: btnGiaoViec_Click(payload)' },
    { from: 1, to: 3, text: '2: assignTask(ct, payload)' },
    { from: 3, to: 4, text: '3: create(taskData)' },
    { from: 4, to: 3, text: '4: task', ret: true },
    { from: 3, to: 6, text: '5: create(staffNotification)' },
    { from: 6, to: 3, text: '6: notifOk', ret: true },
    { from: 3, to: 7, text: '7: insertLog(TASK_ASSIGNED)' },
    { from: 7, to: 3, text: '8: logOk', ret: true },
    { from: 3, to: 1, text: '9: createdTask', ret: true },
    { from: 1, to: 2, text: '10: CapNhatThongBao("Giao việc thành công")' },
    { from: 1, to: 0, text: '11: capNhatDanhSachCongViec', ret: true },
    { from: 0, to: 1, text: '12: btnLuuTienDo_Click(taskId, status, file)' },
    { from: 1, to: 3, text: '13: updateTaskStatus(actor, taskId, status, file)' },
    { from: 3, to: 4, text: '14: findById(taskId)' },
    { from: 4, to: 3, text: '15: task', ret: true },
    { from: 3, to: 5, text: '16: putUploadFile("private-evidence", "tasks", file)' },
    { from: 5, to: 3, text: '17: evidenceKey', ret: true },
    { from: 3, to: 4, text: '18: updateStatus(taskId, { status, evidenceKey })' },
    { from: 4, to: 3, text: '19: updatedTask', ret: true },
    { from: 3, to: 7, text: '20: insertLog(TASK_STATUS_UPDATED)' },
    { from: 7, to: 3, text: '21: logOk', ret: true },
    { from: 3, to: 1, text: '22: updatedTask', ret: true },
    { from: 1, to: 2, text: '23: CapNhatThongBao("Đã cập nhật tiến độ")' },
    { from: 1, to: 0, text: '24: hienThiTrangThaiMoi', ret: true },
  ],
  [],
  1620,
  { 3: [[1, 8], [12, 21]] },
  [
    { beforeRow: 0, label: 'Giai đoạn 1: Chủ trọ giao công việc vận hành mới' },
    { beforeRow: 11, label: 'Giai đoạn 2: Cập nhật tiến độ / Yêu cầu làm lại' },
  ]
);

// --- UC15 (3.47 / 3.48) — Bỏ "SLA 48h", thêm MHThongBao ---
diagrams['Hinh_3_47_UC15_Class3Lop'] = class3Layer(
  { name: 'MHDashboardVaTraCuu', controls: ['dgvCanhBao48h : Table', 'txtTuKhoaTimKiemMongo : Input', 'cbbLoaiDoiTuong : Select', 'btnTimKiemHopNhat : Button', 'dgvKetQuaTraCuu : Table', 'btnMoUnifiedInspector : Button'], methods: ['+ HienThi()', '+ btnTimKiemHopNhat_Click()', '+ openInspector(type, id)'] },
  { name: 'DashboardService', attrs: ['- roomDB : RoomDB', '- invoiceDB : InvoiceDB', '- timelineDB : TicketTimelineMongoDB', '- auditDB : AuditLogMongoDB', '- minio : MinIOStorage'], methods: ['+ <<static>> getSummary(user)', '+ <<static>> searchUnified(q, type)', '+ <<static>> inspectEntity(type, id)'] },
  [
    { name: 'RoomDB', methods: ['+ <<static>> getOverduePreparing(hours)'] },
    { name: 'InvoiceDB', methods: ['+ <<static>> findById(id)'] },
    { name: 'TicketTimelineMongoDB', methods: ['+ <<static>> textSearch(q)'] },
    { name: 'AuditLogMongoDB', methods: ['+ <<static>> queryLogs(filter)'] },
    { name: 'MinIOStorage', methods: ['+ <<static>> getPresignedUrl(key, ttl)'] },
  ],
  { name: 'MHThongBao', controls: ['lblThongBao : Label'], methods: ['+ CapNhatThongBao(msg : String)'] }
);
diagrams['Hinh_3_48_UC15_Sequence'] = buildSequenceDiagram(
  [
    { label: 'ct: ChuTro', type: 'actor' },
    { label: ': MHDashboardVaTraCuu', type: 'boundary' },
    { label: ': MHThongBao', type: 'boundary' },
    { label: ': DashboardService', type: 'control' },
    { label: ': RoomDB', type: 'entity' },
    { label: ': InvoiceDB', type: 'entity' },
    { label: ': TicketTimelineMongoDB', type: 'entity' },
    { label: ': AuditLogMongoDB', type: 'entity' },
    { label: ': MinIOStorage', type: 'entity' },
  ],
  [
    { from: 0, to: 1, text: '1: HienThi()' },
    { from: 1, to: 3, text: '2: getSummary(user)' },
    { from: 3, to: 4, text: '3: getOverduePreparing(48)' },
    { from: 4, to: 3, text: '4: overdueRooms[] (P203)', ret: true },
    { from: 3, to: 1, text: '5: dashboardSummary', ret: true },
    { from: 1, to: 2, text: '6: CapNhatThongBao("Có phòng chờ quá 48 giờ")' },
    { from: 1, to: 0, text: '7: hienThiTongQuanCanhBao', ret: true },
    { from: 0, to: 1, text: '8: btnTimKiemHopNhat_Click("R32", "ALL")' },
    { from: 1, to: 3, text: '9: searchUnified("R32", "ALL")' },
    { from: 3, to: 6, text: '10: textSearch("R32")' },
    { from: 6, to: 3, text: '11: matchedTimelines[]', ret: true },
    { from: 3, to: 1, text: '12: searchResults[]', ret: true },
    { from: 1, to: 0, text: '13: hienThiKetQuaTimKiem', ret: true },
    { from: 0, to: 1, text: '14: openInspector("invoice", id)' },
    { from: 1, to: 3, text: '15: inspectEntity("invoice", id)' },
    { from: 3, to: 5, text: '16: findById(id)' },
    { from: 5, to: 3, text: '17: invoiceRecord', ret: true },
    { from: 3, to: 7, text: '18: queryLogs({ pgRefType: "invoice", id })' },
    { from: 7, to: 3, text: '19: auditLogs[]', ret: true },
    { from: 3, to: 8, text: '20: getPresignedUrl(key, 600)' },
    { from: 8, to: 3, text: '21: presignedUrl', ret: true },
    { from: 3, to: 1, text: '22: { postgresql, mongodb, minio }', ret: true },
    { from: 1, to: 0, text: '23: hienThiHoSoHopNhat', ret: true },
  ],
  [],
  1660,
  { 3: [[1, 4], [8, 11], [14, 21]] },
  [
    { beforeRow: 0, label: 'Bước 1: Tổng quan & kiểm tra phòng chờ quá 48 giờ' },
    { beforeRow: 7, label: 'Bước 2: Tìm kiếm lịch sử vật tư / sự cố' },
    { beforeRow: 13, label: 'Bước 3: Tra cứu hồ sơ hợp nhất từ các kho dữ liệu' },
  ]
);

async function renderAll() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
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

  // Copy user's NEW Business Use Case diagram as Hinh_2_1_UC_Nghiep_Vu.png
  if (!fs.existsSync(NEW_HINH_2_1)) {
    throw new Error(`Missing new Hinh 2.1 image at ${NEW_HINH_2_1}`);
  }
  fs.copyFileSync(NEW_HINH_2_1, path.join(OUT, 'Hinh_2_1_UC_Nghiep_Vu.png'));
  fs.copyFileSync(NEW_HINH_2_1, path.join(OUT, 'fig2_1_business_uc.png'));
  console.log(`Copied NEW user image -> Hinh_2_1_UC_Nghiep_Vu.png & fig2_1_business_uc.png`);
  console.log(`Done! Rendered ${count} SVG diagrams + 1 new Hinh 2.1.`);
}

renderAll().catch((err) => { console.error(err); process.exit(1); });
