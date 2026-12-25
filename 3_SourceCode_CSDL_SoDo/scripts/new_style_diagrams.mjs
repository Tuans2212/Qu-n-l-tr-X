// ============================================================================
// NEW STYLE DIAGRAMS MODULE — Synced to 2-Website, 26-Room, 13-Table System
// Matches the 6 user-uploaded reference graphic styles:
//   1. Deployment Architecture (Slide_KienTrucTrienKhai) — Image 1 style
//   2. Requirements pill cards — rendered natively in PPTX (Images 2 & 3)
//   3. Problem 3-column mini-diagrams (Slide_BaiToan_Col1..3) — Image 4 style
//   4. Visual Paradigm BCE Sequence Diagrams (buildSequenceDiagramVP) — Image 5
//   5. Unified Swimlane Activity Diagrams (buildUnifiedActivityDiagram) — Image 6
//   6. Widescreen 13-Table ERD Overview (Slide_ERD_Overview) — Req 3a
// ============================================================================

const NAVY = '#0B436E';
const NAVY_DARK = '#0F172A';
const EMERALD = '#0F7C60';
const CRIMSON = '#B91C1C';
const VP_BLUE = '#78D0F5';
const VP_BLUE_SOFT = '#A8E2FA';
const ACT_FILL = '#DCE8FF';
const ACT_STROKE = '#2563EB';
const LANE_HDR_BG = '#EDF4FC';
const ENT_FILL = '#FEF3C7';
const ENT_STROKE = '#B45309';
const ENT_DASH = '#C2641D';
const ENT_TEXT = '#9A3412';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function wrapSvgClean(w, h, body, bg = '#FFFFFF') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="'Segoe UI', Arial, Helvetica, sans-serif">
<defs>
  <marker id="vpSolidArrow" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="10" markerHeight="8.5" orient="auto">
    <path d="M 0 0.8 L 11.2 5 L 0 9.2 Z" fill="#1E293B"/>
  </marker>
  <marker id="vpOpenArrow" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="10" markerHeight="8.5" orient="auto">
    <path d="M 1 1 L 10.5 5 L 1 9" fill="none" stroke="#1E293B" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  <marker id="actArrow" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="9.5" markerHeight="8" orient="auto">
    <path d="M 0.5 1 L 10.8 5 L 0.5 9 Z" fill="#1E293B"/>
  </marker>
  <marker id="entArrow" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="8.5" markerHeight="7.5" orient="auto">
    <path d="M 1 1.2 L 10.5 5 L 1 8.8" fill="none" stroke="${ENT_DASH}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  <marker id="archNavy" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="9" markerHeight="7.5" orient="auto-start-reverse">
    <path d="M 0 0.8 L 11 5 L 0 9.2 Z" fill="${NAVY}"/>
  </marker>
  <marker id="archRed" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="9" markerHeight="7.5" orient="auto-start-reverse">
    <path d="M 0 0.8 L 11 5 L 0 9.2 Z" fill="#C81E1E"/>
  </marker>
  <marker id="archGreen" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="9" markerHeight="7.5" orient="auto-start-reverse">
    <path d="M 0 0.8 L 11 5 L 0 9.2 Z" fill="${EMERALD}"/>
  </marker>
  <marker id="crowManyN" viewBox="0 0 16 14" refX="15" refY="7" markerWidth="12" markerHeight="11" orient="auto">
    <path d="M 1 7 L 15 1.8 M 1 7 L 15 7 M 1 7 L 15 12.2" fill="none" stroke="#334155" stroke-width="1.65" stroke-linecap="round"/>
  </marker>
  <marker id="crowOneN" viewBox="0 0 12 14" refX="2" refY="7" markerWidth="9" markerHeight="11" orient="auto">
    <line x1="6" y1="1.8" x2="6" y2="12.2" stroke="#334155" stroke-width="1.7"/>
  </marker>
  <marker id="inheritArrow" viewBox="0 0 16 14" refX="14.5" refY="7" markerWidth="13" markerHeight="11" orient="auto">
    <path d="M 1 1 L 14.5 7 L 1 13 Z" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.6"/>
  </marker>
</defs>
<rect width="${w}" height="${h}" fill="${bg}"/>
${body}
</svg>`;
}

// ============================================================================
// 1. VISUAL PARADIGM BCE SEQUENCE DIAGRAM (Reference Image 5 Style)
// ============================================================================
function vpParticipantIcon(type, cx, cy) {
  if (type === 'actor') {
    return `<g>
      <circle cx="${cx}" cy="${cy - 18}" r="7.5" fill="${VP_BLUE}" stroke="#1E293B" stroke-width="1.35"/>
      <line x1="${cx}" y1="${cy - 10.5}" x2="${cx}" y2="${cy + 6}" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="${cx - 11}" y1="${cy - 4}" x2="${cx + 11}" y2="${cy - 4}" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="${cx}" y1="${cy + 6}" x2="${cx - 9}" y2="${cy + 19}" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="${cx}" y1="${cy + 6}" x2="${cx + 9}" y2="${cy + 19}" stroke="#1E293B" stroke-width="1.4"/>
    </g>`;
  }
  if (type === 'boundary') {
    return `<g>
      <line x1="${cx - 24}" y1="${cy - 14}" x2="${cx - 24}" y2="${cy + 16}" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="${cx - 24}" y1="${cy + 1}" x2="${cx - 9}" y2="${cy + 1}" stroke="#1E293B" stroke-width="1.4"/>
      <circle cx="${cx + 7}" cy="${cy + 1}" r="16" fill="${VP_BLUE}" stroke="#1E293B" stroke-width="1.35"/>
    </g>`;
  }
  if (type === 'control') {
    return `<g>
      <circle cx="${cx}" cy="${cy + 2}" r="16" fill="${VP_BLUE}" stroke="#1E293B" stroke-width="1.35"/>
      <path d="M ${cx - 1} ${cy - 14} L ${cx + 6} ${cy - 19} M ${cx - 1} ${cy - 14} L ${cx + 6} ${cy - 10}" fill="none" stroke="#1E293B" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
  }
  // entity
  return `<g>
    <circle cx="${cx}" cy="${cy}" r="16" fill="${VP_BLUE}" stroke="#1E293B" stroke-width="1.35"/>
    <line x1="${cx - 22}" y1="${cy + 17.5}" x2="${cx + 22}" y2="${cy + 17.5}" stroke="#1E293B" stroke-width="1.5"/>
  </g>`;
}

export function buildSequenceDiagramVP(columns, messages, altFragments = [], width = 1600, continuousCols = null, phaseDividers = []) {
  const outerPad = 10;
  const padX = 56;
  const topY = 50;
  const labelY = 89;
  const lifeStartY = 102;
  const stepH = 44;
  const padBot = 46;

  // Ensure enough width for crisp non-overlapping labels
  const minW = Math.max(width, columns.length * 185 + padX * 2);
  const W = minW;
  const colW = (W - padX * 2) / columns.length;
  const frags = Array.isArray(altFragments) ? altFragments : (altFragments ? [altFragments] : []);
  const phases = Array.isArray(phaseDividers) ? phaseDividers : [];

  const rowY = [];
  let curY = lifeStartY + 34;
  for (let i = 0; i < messages.length; i++) {
    let extra = 0;
    frags.forEach((alt) => {
      if (alt.rowStart === i) extra += 34;
      if (alt.guard2 && alt.rowMid === i) extra += 32;
    });
    phases.forEach((ph) => {
      if (ph.beforeRow === i && i > 0) extra += 26;
    });
    if (i > 0) curY += stepH;
    curY += extra;
    rowY.push(curY);
  }
  const lifeEndY = (rowY.length ? rowY[rowY.length - 1] : lifeStartY + 80) + 46;
  const H = lifeEndY + padBot;

  let s = '';
  // Outer rounded white card (Image 5 signature frame)
  s += `<rect x="${outerPad}" y="${outerPad}" width="${W - outerPad * 2}" height="${H - outerPad * 2}" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>`;

  const centers = [];
  columns.forEach((col, i) => {
    const cx = padX + i * colW + colW / 2;
    centers.push(cx);
    s += vpParticipantIcon(col.type, cx, topY);
    const lbl = col.label.length > 26 ? col.label.slice(0, 25) + '…' : col.label;
    s += `<text x="${cx}" y="${labelY}" text-anchor="middle" dominant-baseline="middle" font-size="12.2" font-weight="700" fill="#0F172A">${esc(lbl)}</text>`;
    s += `<line x1="${cx}" y1="${lifeStartY}" x2="${cx}" y2="${lifeEndY}" stroke="#475569" stroke-width="1.35" stroke-dasharray="7 5"/>`;
  });

  // Subtle horizontal phase markers (light italic label, no heavy yellow/maroon band)
  phases.forEach((ph) => {
    if (ph.beforeRow === 0) return;
    const py = rowY[ph.beforeRow] - 31;
    s += `<line x1="${outerPad + 20}" y1="${py}" x2="${W - outerPad - 20}" y2="${py}" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="4 4"/>`;
    const lw = Math.min(W - 80, ph.label.length * 6.0 + 18);
    s += `<rect x="${W - outerPad - 22 - lw}" y="${py - 9}" width="${lw}" height="18" rx="3" fill="#FFFFFF"/>`;
    s += `<text x="${W - outerPad - 26}" y="${py + 0.5}" text-anchor="end" dominant-baseline="middle" font-size="10.8" font-style="italic" fill="#64748B">${esc(ph.label)}</text>`;
  });

  // Compute activation boxes (sky-blue #78D0F5 matching Image 5)
  const bars = {};
  const addBar = (col, y1, y2) => {
    if (col < 0 || col >= columns.length) return;
    if (!bars[col]) bars[col] = [];
    bars[col].push([y1, y2]);
  };
  // Actor bar spans whole interaction only for primary actor (index 0) like Image 5
  columns.forEach((col, ci) => {
    if (col.type === 'actor' && ci === 0 && rowY.length) {
      addBar(ci, lifeStartY + 4, lifeEndY - 8);
    }
  });
  if (continuousCols) {
    Object.entries(continuousCols).forEach(([col, spans]) => {
      spans.forEach(([r1, r2]) => {
        if (rowY[r1] !== undefined && rowY[r2] !== undefined) {
          addBar(Number(col), rowY[r1] - 6, rowY[r2] + 10);
        }
      });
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
    const ensureShort = (ci, y1, y2) => {
      if (columns[ci].type === 'actor') return;
      if (columns[ci].type === 'control') return;
      if (continuousCols && continuousCols[ci]) return;
      if (!bars[ci]) bars[ci] = [];
      const arr = bars[ci];
      const prev = arr[arr.length - 1];
      if (prev && y1 <= prev[1] + 8) prev[1] = Math.max(prev[1], y2);
      else if (prev && m.ret && y1 - prev[1] <= stepH + 10) prev[1] = Math.max(prev[1], y2);
      else arr.push([y1, y2]);
    };
    if (m.from === m.to) ensureShort(m.from, y - 5, y + 18);
    else { ensureShort(m.from, y - 5, y + 10); ensureShort(m.to, y - 5, y + 12); }
  });

  Object.entries(bars).forEach(([ci, list]) => {
    const cx = centers[Number(ci)];
    list.forEach(([y1, y2]) => {
      s += `<rect x="${cx - 6}" y="${y1}" width="12" height="${Math.max(18, y2 - y1)}" fill="${VP_BLUE}" stroke="#1E293B" stroke-width="1.15"/>`;
    });
  });

  // Combined fragments (sharp black VP alt / opt frames)
  frags.forEach((alt) => {
    const isOpt = alt.kind === 'opt' || !alt.guard2;
    const fx = Math.max(outerPad + 16, centers[Math.max(0, alt.colStart)] - colW * 0.42);
    const fx2 = Math.min(W - outerPad - 16, centers[Math.min(columns.length - 1, alt.colEnd)] + colW * 0.42);
    const fy1 = (rowY[alt.rowStart] ?? lifeStartY + 40) - 42;
    const fyMid = (!isOpt && alt.guard2 && rowY[alt.rowMid] !== undefined) ? rowY[alt.rowMid] - 34 : 0;
    const endIdx = Math.min(alt.rowEnd, messages.length);
    const fy2 = endIdx < messages.length ? rowY[endIdx] - 20 : rowY[messages.length - 1] + 24;
    s += `<rect x="${fx}" y="${fy1}" width="${fx2 - fx}" height="${Math.max(54, fy2 - fy1)}" fill="none" stroke="#1E293B" stroke-width="1.35"/>`;
    s += `<polygon points="${fx},${fy1} ${fx + 44},${fy1} ${fx + 44},${fy1 + 14} ${fx + 35},${fy1 + 21} ${fx},${fy1 + 21}" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.35"/>`;
    s += `<text x="${fx + 19}" y="${fy1 + 11.5}" text-anchor="middle" dominant-baseline="middle" font-size="11.5" font-weight="700" fill="#0F172A">${isOpt ? 'opt' : 'alt'}</text>`;
    const gw1 = Math.max(96, alt.guard1.length * 6.4 + 14);
    s += `<rect x="${fx + 8}" y="${fy1 + 23}" width="${gw1}" height="17" fill="#FFFFFF" opacity="0.92"/>`;
    s += `<text x="${fx + 12}" y="${fy1 + 31.5}" dominant-baseline="middle" font-size="11.2" font-weight="600" fill="#0F172A">[${esc(alt.guard1)}]</text>`;
    if (!isOpt && alt.guard2 && fyMid > fy1) {
      s += `<line x1="${fx}" y1="${fyMid}" x2="${fx2}" y2="${fyMid}" stroke="#1E293B" stroke-width="1.2" stroke-dasharray="6 4"/>`;
      const gw2 = Math.max(96, alt.guard2.length * 6.4 + 14);
      s += `<rect x="${fx + 8}" y="${fyMid + 4}" width="${gw2}" height="17" fill="#FFFFFF" opacity="0.92"/>`;
      s += `<text x="${fx + 12}" y="${fyMid + 12.5}" dominant-baseline="middle" font-size="11.2" font-weight="600" fill="#0F172A">[${esc(alt.guard2)}]</text>`;
    }
  });

  // Messages (solid black filled arrow for calls, dashed open-V for returns)
  messages.forEach((m, idx) => {
    const y = rowY[idx];
    const x1 = centers[m.from];
    const x2 = centers[m.to];
    const dash = m.ret ? 'stroke-dasharray="6 4"' : '';
    const marker = m.ret ? 'marker-end="url(#vpOpenArrow)"' : 'marker-end="url(#vpSolidArrow)"';
    if (m.from === m.to) {
      s += `<path d="M ${x1 + 6} ${y - 6} L ${x1 + 50} ${y - 6} L ${x1 + 50} ${y + 13} L ${x1 + 7} ${y + 13}" fill="none" stroke="#1E293B" stroke-width="1.35" ${marker}/>`;
      s += `<rect x="${x1 + 54}" y="${y - 5}" width="${Math.max(90, m.text.length * 6.3 + 10)}" height="17" rx="2" fill="#FFFFFF" opacity="0.94"/>`;
      s += `<text x="${x1 + 57}" y="${y + 4}" dominant-baseline="middle" font-size="11.4" fill="#0F172A">${esc(m.text)}</text>`;
    } else {
      const startX = x2 > x1 ? x1 + 6 : x1 - 6;
      const endX = x2 > x1 ? x2 - 7 : x2 + 7;
      s += `<line x1="${startX}" y1="${y}" x2="${endX}" y2="${y}" stroke="#1E293B" stroke-width="1.35" ${dash} ${marker}/>`;
      const tx = (x1 + x2) / 2;
      const lw = Math.min(Math.max(82, m.text.length * 6.2 + 12), W - 80);
      s += `<rect x="${tx - lw / 2}" y="${y - 19}" width="${lw}" height="16" rx="2" fill="#FFFFFF" opacity="0.96"/>`;
      s += `<text x="${tx}" y="${y - 10.5}" text-anchor="middle" dominant-baseline="middle" font-size="11.4" fill="#0F172A">${esc(m.text)}</text>`;
    }
  });

  // Subtle caption tag bottom-right
  s += `<text x="${W - 26}" y="${H - 22}" text-anchor="end" font-size="10.2" fill="#94A3B8">UML 2.5 Sequence Diagram · BCE Notation</text>`;

  return wrapSvgClean(W, H, s);
}

// ============================================================================
// 2. UNIFIED SWIMLANE ACTIVITY DIAGRAM (Reference Image 6 Style)
// ============================================================================
function actStart(cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="11.5" fill="#0F172A"/>`;
}
function actEnd(cx, cy) {
  return `<g>
    <circle cx="${cx}" cy="${cy}" r="13.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.1"/>
    <circle cx="${cx}" cy="${cy}" r="7.5" fill="#0F172A"/>
  </g>`;
}
function actBox(cx, cy, w, h, lines, fontSize = 12.6) {
  const arr = Array.isArray(lines) ? lines : String(lines).split('\n');
  const lineH = fontSize + 4.5;
  const startY = cy - ((arr.length - 1) * lineH) / 2 + 1;
  return `<g>
    <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="10" fill="${ACT_FILL}" stroke="${ACT_STROKE}" stroke-width="1.65"/>
    ${arr.map((ln, i) => `<text x="${cx}" y="${startY + i * lineH}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize}" font-weight="700" fill="#0F172A">${esc(ln)}</text>`).join('')}
  </g>`;
}
function actDiamond(cx, cy, rx = 28, ry = 22, qLines = [], qPos = 'top', qOffset = 0) {
  const arr = Array.isArray(qLines) ? qLines : (qLines ? String(qLines).split('\n') : []);
  let qSvg = '';
  if (arr.length) {
    const lh = 15;
    if (qPos === 'top') {
      const sy = cy - ry - 10 - (arr.length - 1) * lh;
      qSvg = arr.map((ln, i) => `<text x="${cx + qOffset}" y="${sy + i * lh}" text-anchor="middle" font-size="11.8" font-weight="700" fill="#0F172A">${esc(ln)}</text>`).join('');
    } else if (qPos === 'right') {
      const sy = cy - ((arr.length - 1) * lh) / 2;
      qSvg = arr.map((ln, i) => `<text x="${cx + rx + 10}" y="${sy + i * lh}" text-anchor="start" dominant-baseline="middle" font-size="11.8" font-weight="700" fill="#0F172A">${esc(ln)}</text>`).join('');
    } else if (qPos === 'left') {
      const sy = cy - ((arr.length - 1) * lh) / 2;
      qSvg = arr.map((ln, i) => `<text x="${cx - rx - 10}" y="${sy + i * lh}" text-anchor="end" dominant-baseline="middle" font-size="11.8" font-weight="700" fill="#0F172A">${esc(ln)}</text>`).join('');
    }
  }
  return `<g>
    <polygon points="${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.65"/>
    ${qSvg}
  </g>`;
}
function actEntity(cx, cy, labelLines) {
  const arr = Array.isArray(labelLines) ? labelLines : String(labelLines).split('\n');
  return `<g>
    <circle cx="${cx}" cy="${cy - 4}" r="18" fill="${ENT_FILL}" stroke="${ENT_STROKE}" stroke-width="1.85"/>
    <line x1="${cx - 21}" y1="${cy + 16}" x2="${cx + 21}" y2="${cy + 16}" stroke="${ENT_STROKE}" stroke-width="2.2"/>
    ${arr.map((ln, i) => `<text x="${cx}" y="${cy + 31 + i * 14}" text-anchor="middle" font-size="11.4" font-weight="700" fill="${ENT_TEXT}">${esc(ln)}</text>`).join('')}
  </g>`;
}
function actGuard(x, y, text, anchor = 'middle') {
  const w = Math.max(36, text.length * 6.8 + 8);
  const bx = anchor === 'middle' ? x - w / 2 : (anchor === 'start' ? x - 3 : x - w + 3);
  return `<g>
    <rect x="${bx}" y="${y - 9}" width="${w}" height="18" rx="3" fill="#FFFFFF" opacity="0.92"/>
    <text x="${x}" y="${y + 1}" text-anchor="${anchor}" dominant-baseline="middle" font-size="11.8" font-weight="700" fill="${CRIMSON}">${esc(text)}</text>
  </g>`;
}
function orthoArrow(pts) {
  const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  return `<path d="${d}" fill="none" stroke="#1E293B" stroke-width="1.65" stroke-linejoin="round" marker-end="url(#actArrow)"/>`;
}
function entityLink(x1, y1, x2, y2) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ENT_DASH}" stroke-width="1.65" stroke-dasharray="5 3.5" marker-end="url(#entArrow)"/>`;
}

function buildUnifiedActivityShell(lanes, height, inner) {
  const hdrH = 54;
  const totalW = lanes.reduce((s, l) => s + l.w, 0);
  let x = 0;
  let chrome = '';
  lanes.forEach((l, i) => {
    chrome += `<rect x="${x}" y="0" width="${l.w}" height="${hdrH}" fill="${LANE_HDR_BG}"/>`;
    chrome += `<text x="${x + l.w / 2}" y="${hdrH / 2 + 1}" text-anchor="middle" dominant-baseline="middle" font-size="15.2" font-weight="700" fill="${NAVY}">${esc(l.title)}</text>`;
    if (i > 0) {
      chrome += `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${NAVY}" stroke-width="1.65"/>`;
    }
    x += l.w;
  });
  chrome += `<line x1="0" y1="${hdrH}" x2="${totalW}" y2="${hdrH}" stroke="${NAVY}" stroke-width="1.8"/>`;
  chrome += `<rect x="1" y="1" width="${totalW - 2}" height="${height - 2}" fill="none" stroke="${NAVY}" stroke-width="2.1"/>`;
  return wrapSvgClean(totalW, height, chrome + inner);
}

// ============================================================================
// BUILD ALL 6 UNIFIED ACTIVITY DIAGRAMS (Hinh_2_2 .. Hinh_2_7)
// ============================================================================
export function buildNewStyleDiagrams() {
  const D = {};

  // --- HÌNH 1.1: CƠ CẤU TỔ CHỨC (2 Website · 4 tầng · 26 phòng) ---
  D['Hinh_1_1_CoCauToChuc'] = wrapSvgClean(1180, 520, `
    <rect x="18" y="18" width="1144" height="484" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.6"/>
    <text x="590" y="54" text-anchor="middle" font-size="19" font-weight="700" fill="${NAVY}">CƠ CẤU TỔ CHỨC VẬN HÀNH NHÀ TRỌ X (2 WEBSITE · 26 PHÒNG)</text>
    <text x="590" y="76" text-anchor="middle" font-size="12.5" fill="#475569">Tầng 1: P101–P106 (6p)  •  Tầng 2: P201–P207 (7p)  •  Tầng 3: P301–P307 (7p)  •  Tầng 4: P401–P406 (6p)</text>

    <line x1="590" y1="238" x2="590" y2="274" stroke="${NAVY}" stroke-width="2.2"/>
    <line x1="304" y1="274" x2="876" y2="274" stroke="${NAVY}" stroke-width="2.2"/>
    <line x1="304" y1="274" x2="304" y2="304" stroke="${NAVY}" stroke-width="2.2" marker-end="url(#archNavy)"/>
    <line x1="876" y1="274" x2="876" y2="304" stroke="${NAVY}" stroke-width="2.2" marker-end="url(#archNavy)"/>

    <rect x="230" y="96" width="720" height="142" rx="12" fill="#EDF4FC" stroke="${NAVY}" stroke-width="2.1"/>
    <rect x="230" y="96" width="720" height="36" rx="10" fill="${NAVY}"/>
    <rect x="230" y="118" width="720" height="14" fill="${NAVY}"/>
    <text x="590" y="115" text-anchor="middle" dominant-baseline="middle" font-size="15.5" font-weight="700" fill="#FFFFFF">CHỦ TRỌ (ADMIN — WEB 2 :8081)</text>
    <text x="590" y="154" text-anchor="middle" font-size="13.2" fill="#0F172A">• Ký &amp; đóng dấu hợp đồng sau khi Quản lý chuyển hồ sơ chốt phòng</text>
    <text x="590" y="177" text-anchor="middle" font-size="13.2" fill="#0F172A">• Quản lý hồ sơ HĐ đã ký &amp; theo dõi số ngày còn lại đến khi hết hạn</text>
    <text x="590" y="200" text-anchor="middle" font-size="13.2" fill="#0F172A">• Thống kê tiền bạc (Thu hóa đơn + Thu khác − Chi − Bảo trì − Lương = Lãi ròng)</text>
    <text x="590" y="223" text-anchor="middle" font-size="13.2" fill="#0F172A">• Quản lý tài khoản, cấp quyền chi tiết nhân viên &amp; duyệt chi phí bảo trì</text>

    <rect x="52" y="308" width="504" height="162" rx="12" fill="#F0FDF9" stroke="${EMERALD}" stroke-width="2"/>
    <rect x="52" y="308" width="504" height="34" rx="10" fill="${EMERALD}"/>
    <rect x="52" y="328" width="504" height="14" fill="${EMERALD}"/>
    <text x="304" y="326" text-anchor="middle" dominant-baseline="middle" font-size="14.8" font-weight="700" fill="#FFFFFF">QUẢN LÝ (4 NHÂN SỰ THEO TẦNG — WEB 2 :8081)</text>
    <text x="304" y="366" text-anchor="middle" font-size="13.0" fill="#0F172A">• Tiếp khách xem phòng; nếu khách chốt → chuyển HĐ cho Chủ trọ ký</text>
    <text x="304" y="390" text-anchor="middle" font-size="13.0" fill="#0F172A">• Quản lý sổ Thu–Chi nội bộ (cashflow_entries) &amp; chốt điện nước</text>
    <text x="304" y="414" text-anchor="middle" font-size="13.0" fill="#0F172A">• Đối soát thanh toán VietQR / Tiền mặt &amp; gửi nhắc nợ trực tiếp</text>
    <text x="304" y="438" text-anchor="middle" font-size="13.0" fill="#0F172A">• Sắp xếp, tạo phiếu &amp; điều phối Kỹ thuật viên thay Chủ trọ</text>

    <rect x="624" y="308" width="504" height="162" rx="12" fill="#FFFBEB" stroke="#B45309" stroke-width="2"/>
    <rect x="624" y="308" width="504" height="34" rx="10" fill="#B45309"/>
    <rect x="624" y="328" width="504" height="14" fill="#B45309"/>
    <text x="876" y="326" text-anchor="middle" dominant-baseline="middle" font-size="14.8" font-weight="700" fill="#FFFFFF">KỸ THUẬT VIÊN (2 NHÂN SỰ — WEB 2 :8081)</text>
    <text x="876" y="370" text-anchor="middle" font-size="13.0" fill="#0F172A">• Nhận phiếu bảo trì được Quản lý phân công theo lịch</text>
    <text x="876" y="396" text-anchor="middle" font-size="13.0" fill="#0F172A">• Khảo sát sự cố thực tế tại phòng &amp; lập báo giá vật tư</text>
    <text x="876" y="422" text-anchor="middle" font-size="13.0" fill="#0F172A">• Sửa chữa &amp; tải ảnh hoàn thành chờ Quản lý duyệt nghiệm thu</text>
  `);

  // --- HÌNH 2.1: SƠ ĐỒ USE-CASE NGHIỆP VỤ (Visual Paradigm Sky-blue + VietQR Actor) ---
  function vpBizActor(x, y, label, sub = '(Business Actor)') {
    return `<g>
      <circle cx="${x}" cy="${y - 34}" r="13" fill="${VP_BLUE_SOFT}" stroke="#1E293B" stroke-width="1.55"/>
      <line x1="${x}" y1="${y - 21}" x2="${x}" y2="${y + 6}" stroke="#1E293B" stroke-width="1.6"/>
      <line x1="${x - 18}" y1="${y - 11}" x2="${x + 18}" y2="${y - 11}" stroke="#1E293B" stroke-width="1.6"/>
      <line x1="${x}" y1="${y + 6}" x2="${x - 14}" y2="${y + 27}" stroke="#1E293B" stroke-width="1.6"/>
      <line x1="${x}" y1="${y + 6}" x2="${x + 14}" y2="${y + 27}" stroke="#1E293B" stroke-width="1.6"/>
      <text x="${x}" y="${y + 46}" text-anchor="middle" font-size="13.0" font-weight="700" fill="#0F172A">${esc(label)}</text>
      <text x="${x}" y="${y + 62}" text-anchor="middle" font-size="11.2" fill="#475569">${esc(sub)}</text>
    </g>`;
  }
  function vpBizWorker(x, y, label) {
    return `<g>
      <circle cx="${x}" cy="${y - 24}" r="26" fill="${VP_BLUE_SOFT}" stroke="#1E293B" stroke-width="1.5"/>
      <path d="M ${x - 7} ${y - 50} L ${x + 3} ${y - 46} L ${x - 5} ${y - 40}" fill="none" stroke="#1E293B" stroke-width="1.35"/>
      <circle cx="${x}" cy="${y - 32}" r="7" fill="${VP_BLUE_SOFT}" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="${x}" y1="${y - 25}" x2="${x}" y2="${y - 11}" stroke="#1E293B" stroke-width="1.45"/>
      <line x1="${x - 10}" y1="${y - 19}" x2="${x + 10}" y2="${y - 19}" stroke="#1E293B" stroke-width="1.45"/>
      <line x1="${x}" y1="${y - 11}" x2="${x - 7}" y2="${y - 3}" stroke="#1E293B" stroke-width="1.45"/>
      <line x1="${x}" y1="${y - 11}" x2="${x + 7}" y2="${y - 3}" stroke="#1E293B" stroke-width="1.45"/>
      <text x="${x}" y="${y + 18}" text-anchor="middle" font-size="11.0" font-style="italic" fill="#475569">&lt;&lt;business worker&gt;&gt;</text>
      <text x="${x}" y="${y + 35}" text-anchor="middle" font-size="13.2" font-weight="700" fill="#0F172A">${esc(label)}</text>
    </g>`;
  }
  function vpBizUC(cx, cy, rx, ry, l1, l2 = '') {
    const sx = cx + rx * 0.62;
    return `<g>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#B8E9FB" stroke="#1E293B" stroke-width="1.6"/>
      <line x1="${sx}" y1="${cy - ry * 0.78}" x2="${cx + rx * 0.96}" y2="${cy}" stroke="#1E293B" stroke-width="1.35"/>
      <line x1="${cx + rx * 0.96}" y1="${cy}" x2="${sx}" y2="${cy + ry * 0.78}" stroke="#1E293B" stroke-width="1.35"/>
      ${l2
        ? `<text x="${cx - 6}" y="${cy - 8}" text-anchor="middle" dominant-baseline="middle" font-size="12.6" font-weight="700" fill="#0F172A">${esc(l1)}</text>
           <text x="${cx - 6}" y="${cy + 11}" text-anchor="middle" dominant-baseline="middle" font-size="12.6" font-weight="700" fill="#0F172A">${esc(l2)}</text>`
        : `<text x="${cx - 6}" y="${cy + 1}" text-anchor="middle" dominant-baseline="middle" font-size="12.6" font-weight="700" fill="#0F172A">${esc(l1)}</text>`}
    </g>`;
  }

  D['Hinh_2_1_UC_Nghiep_Vu'] = wrapSvgClean(1580, 880, `
    <rect x="230" y="28" width="1100" height="820" rx="8" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.8" stroke-dasharray="8 5"/>
    <text x="780" y="62" text-anchor="middle" font-size="20" font-weight="700" fill="${NAVY}">Tổ chức: Nhà trọ X (26 phòng · 4 tầng)</text>

    ${vpBizActor(108, 300, 'Khách hàng / Thuê', '(Web 1 · có CCCD)')}
    ${vpBizActor(108, 560, 'VietQR / Ngân hàng', '(Hệ thống ngoài)')}
    ${vpBizWorker(1450, 185, 'Quản lý')}
    ${vpBizWorker(1450, 445, 'Kỹ thuật viên')}
    ${vpBizWorker(1450, 700, 'Chủ trọ (Admin)')}

    <!-- Khách hàng links -->
    <line x1="138" y1="274" x2="346" y2="152" stroke="#334155" stroke-width="1.5"/>
    <line x1="138" y1="292" x2="346" y2="322" stroke="#334155" stroke-width="1.5"/>
    <line x1="138" y1="308" x2="346" y2="496" stroke="#334155" stroke-width="1.5"/>
    <line x1="138" y1="322" x2="346" y2="668" stroke="#334155" stroke-width="1.5"/>

    <!-- VietQR actor link -->
    <line x1="138" y1="538" x2="348" y2="344" stroke="${EMERALD}" stroke-width="1.8"/>

    <!-- Quản lý links -->
    <line x1="1420" y1="158" x2="616" y2="148" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="1420" y1="165" x2="616" y2="314" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="1420" y1="170" x2="1014" y2="316" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="1420" y1="175" x2="616" y2="490" stroke="#1E293B" stroke-width="1.5"/>
    <line x1="1420" y1="180" x2="616" y2="660" stroke="#1E293B" stroke-width="1.35" stroke-dasharray="5 3"/>
    <line x1="1420" y1="186" x2="1014" y2="660" stroke="#1E293B" stroke-width="1.5"/>

    <!-- Kỹ thuật viên -->
    <line x1="1420" y1="422" x2="622" y2="508" stroke="#B45309" stroke-width="1.6"/>

    <!-- Chủ trọ -->
    <path d="M 1420 648 L 1222 648 L 1222 128 L 614 128" fill="none" stroke="${EMERALD}" stroke-width="1.55"/>
    <path d="M 1420 656 L 1240 656 L 1240 288 L 614 288" fill="none" stroke="${EMERALD}" stroke-width="1.55"/>
    <path d="M 1420 664 L 1258 664 L 1258 344 L 1012 344" fill="none" stroke="${EMERALD}" stroke-width="1.55"/>
    <line x1="1420" y1="674" x2="622" y2="520" stroke="${EMERALD}" stroke-width="1.5"/>
    <path d="M 1420 684 L 1180 752 L 486 752 L 486 716" fill="none" stroke="${EMERALD}" stroke-width="1.55"/>
    <line x1="1420" y1="696" x2="1018" y2="684" stroke="${EMERALD}" stroke-width="1.6"/>

    <!-- <<include>> -->
    <line x1="620" y1="324" x2="742" y2="324" stroke="#1E293B" stroke-width="1.5" stroke-dasharray="6 4" marker-end="url(#vpOpenArrow)"/>
    <rect x="634" y="302" width="92" height="19" fill="#FFFFFF"/>
    <text x="680" y="312" text-anchor="middle" font-size="11.5" font-style="italic" font-weight="600" fill="#1E293B">&lt;&lt;include&gt;&gt;</text>

    ${vpBizUC(486, 148, 134, 42, 'Đăng ký CCCD, Xem', '& Đặt thuê phòng')}
    ${vpBizUC(486, 324, 134, 44, 'Thanh toán VietQR,', 'Thu–Chi & Công nợ')}
    ${vpBizUC(882, 324, 134, 44, 'Chốt điện nước &', 'Lập hóa đơn')}
    ${vpBizUC(486, 502, 138, 45, 'Yêu cầu bảo trì, Báo', 'giá & Nghiệm thu')}
    ${vpBizUC(486, 672, 138, 44, 'Hồ sơ HĐ hết hạn,', 'Gia hạn & Thanh lý')}
    ${vpBizUC(882, 672, 138, 44, 'Quản trị, Cấp quyền', '& Thống kê tiền')}

    <rect x="256" y="778" width="1048" height="52" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2"/>
    <text x="780" y="800" text-anchor="middle" font-size="12.0" fill="#0F172A"><tspan font-weight="700" fill="${EMERALD}">Đường xanh ngọc:</tspan> Chủ trọ (Admin) độc quyền ký HĐ, xem hạn HĐ đã ký, cấp quyền nhân viên, hủy hóa đơn &amp; thống kê lãi ròng.</text>
    <text x="780" y="819" text-anchor="middle" font-size="11.6" font-style="italic" fill="#475569">Quản lý tiếp khách → chuyển HĐ cho Chủ trọ, quản lý sổ Thu–Chi &amp; sắp xếp KTV. VietQR / Ngân hàng là tác nhân ngoài xử lý chuyển khoản.</text>
  `);

  // --- HÌNH 2.2: ACTIVITY — ĐĂNG KÝ CCCD, XEM & THUÊ PHÒNG (Unified Image 6 style) ---
  D['Hinh_2_2_Activity_DangKyThuePhong'] = buildUnifiedActivityShell(
    [
      { title: 'Khách hàng (Web 1 :8080)', w: 390 },
      { title: 'Quản lý (Web 2 :8081)', w: 430 },
      { title: 'Chủ trọ (Admin — Web 2 :8081)', w: 420 },
    ],
    690,
    `
      ${actStart(155, 92)}
      ${orthoArrow([[155, 104], [155, 128]])}
      ${actBox(155, 158, 232, 58, ['Đăng ký tài khoản bắt buộc', 'nhập CCCD (9–12 số) & SĐT'])}
      ${entityLink(271, 158, 326, 158)}
      ${actEntity(340, 158, ['Tài khoản', '& CCCD'])}

      ${orthoArrow([[155, 187], [155, 224]])}
      ${actBox(155, 254, 232, 58, ['Chọn 1 trong 26 phòng trống', '& đặt lịch hẹn xem (giữ 48h)'])}
      ${orthoArrow([[271, 254], [486, 254], [486, 314]])}

      ${actBox(486, 344, 212, 58, ['Dẫn khách xem phòng', 'đúng tầng phụ trách'])}
      ${entityLink(592, 344, 706, 344)}
      ${actEntity(744, 344, ['Phiếu hẹn xem', '(48 giờ)'])}

      ${orthoArrow([[486, 373], [486, 412]])}
      ${actDiamond(486, 442, 30, 24, ['Khách đồng ý', 'chốt phòng?'], 'left')}

      <!-- [không chốt] -->
      ${orthoArrow([[456, 442], [155, 442], [155, 488]])}
      ${actGuard(312, 430, '[không chốt]')}
      ${actBox(155, 518, 226, 56, ['Nhận thông báo hủy phiếu', 'phòng mở lại TRONG'])}
      ${orthoArrow([[155, 546], [155, 594]])}
      ${actEnd(155, 608)}

      <!-- [chốt] -> transfer to landlord -->
      ${orthoArrow([[486, 466], [486, 502]])}
      ${actGuard(536, 482, '[chốt phòng]', 'start')}
      ${actBox(486, 532, 232, 58, ['Bấm Chuyển hợp đồng', 'sang Chủ trọ (transfer)'])}
      ${orthoArrow([[602, 532], [990, 532], [990, 412]])}

      ${actBox(990, 382, 244, 58, ['Kiểm tra hồ sơ CCCD,', 'tiền cọc & điều khoản HĐ'])}
      ${orthoArrow([[990, 353], [990, 290]])}
      ${actDiamond(990, 260, 30, 24, ['Hồ sơ hợp lệ', '& duyệt ký?'], 'right')}

      <!-- [từ chối] -->
      ${orthoArrow([[960, 260], [835, 260], [835, 620], [296, 620], [296, 532], [268, 532]])}
      ${actGuard(904, 248, '[từ chối]')}

      <!-- [duyệt ký] -->
      ${orthoArrow([[990, 236], [990, 186]])}
      ${actGuard(1042, 210, '[duyệt ký]', 'start')}
      ${actBox(990, 156, 240, 58, ['Ký & đóng dấu kích hoạt HĐ', '(ACTIVE) → Phòng DANG_THUE'])}
      ${entityLink(1110, 156, 1152, 156)}
      ${actEntity(1184, 156, ['Hợp đồng', 'đã ký'])}
      ${orthoArrow([[990, 127], [990, 102], [1184, 102]])}
      ${actEnd(1198, 102)}
    `
  );

  // --- HÌNH 2.3: ACTIVITY — CHỐT ĐIỆN NƯỚC & LẬP HÓA ĐƠN ---
  D['Hinh_2_3_Activity_ChotDienNuoc'] = buildUnifiedActivityShell(
    [
      { title: 'Quản lý (Web 2 :8081)', w: 460 },
      { title: 'Chủ trọ (Admin — Web 2)', w: 410 },
      { title: 'Người thuê trọ (Web 1 :8080)', w: 370 },
    ],
    600,
    `
      ${actStart(190, 92)}
      ${orthoArrow([[190, 104], [190, 130]])}
      ${actBox(190, 160, 248, 58, ['Chọn phòng đang thuê &', 'chụp ảnh công tơ điện, nước'])}
      ${entityLink(314, 160, 376, 160)}
      ${actEntity(408, 160, ['Ảnh công tơ', 'MinIO S3'])}

      ${orthoArrow([[190, 189], [190, 224]])}
      ${actBox(190, 254, 248, 58, ['Nhập chỉ số điện/nước mới', 'cho kỳ hóa đơn tháng'])}
      ${orthoArrow([[190, 283], [190, 326]])}
      ${actDiamond(190, 356, 30, 24, ['Chỉ số ≥ cũ &', 'chưa trùng kỳ?'], 'left')}

      <!-- [không hợp lệ] -->
      ${orthoArrow([[220, 356], [420, 356], [420, 444], [320, 444]])}
      ${actGuard(312, 344, '[không hợp lệ]')}
      ${actBox(190, 444, 248, 56, ['Hoàn tác xóa ảnh tạm MinIO,', 'kiểm tra lại đồng hồ'])}
      ${orthoArrow([[66, 444], [36, 444], [36, 254], [66, 254]])}

      <!-- [hợp lệ] -->
      ${orthoArrow([[190, 380], [190, 404], [520, 404], [520, 326], [566, 326]])}
      ${actGuard(415, 392, '[hợp lệ]')}

      ${actBox(612, 326, 248, 64, ['Tính tiền phòng, điện nước,', 'phí dịch vụ + phụ phí bảo trì', '(theo bảng giá gốc)'])}
      ${entityLink(736, 326, 782, 326)}
      ${actEntity(814, 326, ['Bảng giá', 'dịch vụ'])}

      ${orthoArrow([[612, 358], [612, 434]])}
      ${actBox(612, 464, 244, 58, ['Phát hành hóa đơn tháng', '(CHO_THANH_TOAN)'])}
      ${entityLink(734, 464, 782, 464)}
      ${actEntity(814, 464, ['Hóa đơn', 'tháng'])}

      ${orthoArrow([[612, 493], [612, 540], [1055, 540], [1055, 390]])}
      ${actBox(1055, 358, 252, 60, ['Nhận thông báo & xem', 'chi tiết hóa đơn, ảnh đồng hồ'])}
      ${orthoArrow([[1055, 328], [1055, 252]])}
      ${actEnd(1055, 238)}
    `
  );

  // --- HÌNH 2.4: ACTIVITY — THANH TOÁN & ĐỐI SOÁT (MANDATORY VietQR / Ngân hàng SWIMLANE — Req 5a!) ---
  D['Hinh_2_4_Activity_ThanhToan'] = buildUnifiedActivityShell(
    [
      { title: 'Người thuê trọ (Web 1)', w: 340 },
      { title: 'VietQR / Ngân hàng', w: 310 },
      { title: 'Quản lý (Web 2)', w: 390 },
      { title: 'Chủ trọ (Admin)', w: 280 },
    ],
    740,
    `
      ${actStart(166, 92)}
      ${orthoArrow([[166, 104], [166, 128]])}
      ${actBox(166, 158, 220, 56, ['Mở hóa đơn tháng', '(CHO_THANH_TOAN)'])}
      ${entityLink(166, 186, 86, 224)}
      ${actEntity(74, 248, ['Hóa đơn', 'tháng'])}

      ${orthoArrow([[166, 186], [166, 224]])}
      ${actDiamond(166, 254, 30, 24, ['Hình thức', 'thanh toán?'], 'right')}

      <!-- Branch [Online VietQR] -> VietQR / Ngân hàng lane -->
      ${orthoArrow([[196, 254], [495, 254], [495, 294]])}
      ${actGuard(326, 242, '[Online VietQR]')}
      ${actBox(486, 326, 218, 62, ['Hiển thị mã VietQR động,', 'xác thực giao dịch chuyển', 'khoản & sinh biên lai điện tử'])}
      ${entityLink(486, 357, 486, 404)}
      ${actEntity(486, 432, ['Biên lai', 'VietQR'])}

      <!-- Back to Người thuê to submit receipt (above entity label, clean!) -->
      ${orthoArrow([[377, 326], [296, 326], [296, 392], [276, 392]])}
      ${actBox(166, 392, 220, 56, ['Tải ảnh biên lai VietQR', 'lên hệ thống (CHO_DOI_SOAT)'])}
      ${orthoArrow([[276, 392], [320, 392], [320, 492], [656, 492], [656, 378], [675, 378]])}

      <!-- Branch [Tiền mặt] -->
      ${orthoArrow([[166, 278], [166, 320], [50, 320], [50, 520], [61, 520]])}
      ${actGuard(108, 308, '[Tiền mặt]')}
      ${actBox(166, 520, 210, 48, ['Nộp tiền mặt trực tiếp', 'tại quầy quản lý'], 11.8)}
      ${orthoArrow([[271, 520], [692, 520], [692, 395]])}

      <!-- Quản lý lane: đối soát -->
      ${actBox(792, 366, 234, 58, ['Đối chiếu biên lai VietQR', '/ tiền mặt thực nhận'])}
      ${orthoArrow([[792, 395], [792, 434]])}
      ${actDiamond(792, 464, 30, 24, ['Đủ tiền &', 'khớp giao dịch?'], 'right')}

      <!-- [không đủ] -->
      ${orthoArrow([[762, 464], [730, 464], [730, 568], [166, 568], [166, 591]])}
      ${actGuard(500, 556, '[không đủ / sai GD]')}
      ${actBox(166, 618, 224, 54, ['Nhận thông báo từ chối', '(TU_CHOI) & nộp lại'])}
      ${orthoArrow([[166, 645], [166, 682]])}
      ${actEnd(166, 696)}

      <!-- [đủ] -->
      ${orthoArrow([[792, 488], [792, 592]])}
      ${actGuard(834, 534, '[đủ]', 'start')}
      ${actBox(792, 622, 236, 60, ['Xác nhận thu (DA_THANH_TOAN)', '& ghi nhận vào Sổ Thu–Chi'])}
      ${entityLink(910, 622, 950, 622)}
      ${actEntity(982, 622, ['Phiếu thu /', 'Sổ Thu–Chi'])}
      ${orthoArrow([[792, 652], [792, 684]])}
      ${actEnd(792, 698)}

      <!-- Nhánh quá hạn / hủy hóa đơn (Chủ trọ) -->
      ${actBox(792, 166, 234, 56, ['Quét quá hạn (QUA_HAN)', '& gửi nhắc nợ trực tiếp'])}
      ${orthoArrow([[909, 166], [1052, 166]])}
      ${actDiamond(1134, 166, 30, 24, ['Hóa đơn', 'lập sai?'], 'top')}
      ${orthoArrow([[1134, 190], [1134, 260]])}
      ${actGuard(1176, 222, '[sai]', 'start')}
      ${actBox(1180, 290, 226, 60, ['Độc quyền hủy hóa đơn', '(DA_HUY — cấm xóa cứng)'])}
      ${entityLink(1180, 320, 1180, 392)}
      ${actEntity(1180, 418, ['Nhật ký', 'kiểm toán'])}
      ${orthoArrow([[1180, 468], [1180, 504]])}
      ${actEnd(1180, 518)}
      ${orthoArrow([[1164, 166], [1268, 166], [1268, 518], [1194, 518]])}
      ${actGuard(1224, 154, '[đúng]')}
    `
  );

  // --- HÌNH 2.5: ACTIVITY — BẢO TRÌ, BÁO GIÁ & NGHIỆM THU ---
  D['Hinh_2_5_Activity_BaoTri'] = buildUnifiedActivityShell(
    [
      { title: 'Người thuê trọ (Web 1)', w: 280 },
      { title: 'Quản lý (Web 2)', w: 340 },
      { title: 'Kỹ thuật viên (Web 2)', w: 340 },
      { title: 'Chủ trọ (Admin)', w: 350 },
    ],
    710,
    `
      ${actStart(140, 90)}
      ${orthoArrow([[140, 102], [140, 128]])}
      ${actBox(140, 158, 212, 58, ['Báo hỏng thiết bị kèm', 'ảnh hiện trường (MOI_TAO)'])}
      ${entityLink(140, 187, 140, 240)}
      ${actEntity(140, 266, ['Phiếu', 'bảo trì'])}
      ${orthoArrow([[246, 158], [344, 158]])}

      ${actBox(450, 158, 212, 60, ['Tiếp nhận / tạo phiếu hộ', '& sắp xếp Kỹ thuật viên'])}
      ${orthoArrow([[556, 158], [686, 158]])}

      ${actBox(792, 158, 212, 58, ['Khảo sát sự cố thực tế', 'tại phòng (DA_PHAN_CONG)'])}
      ${orthoArrow([[792, 187], [792, 238]])}
      ${actDiamond(792, 268, 28, 22, ['Cần thay', 'vật tư?'], 'left')}

      <!-- [không cần] -->
      ${orthoArrow([[792, 290], [792, 412]])}
      ${actGuard(742, 344, '[không cần]')}

      <!-- [có] -> báo giá -> Chủ trọ duyệt -->
      ${orthoArrow([[820, 268], [908, 268], [908, 200], [978, 200]])}
      ${actGuard(864, 256, '[có]')}
      ${actBox(1086, 200, 212, 60, ['Nhận báo giá vật tư', '(CHO_DUYET_CHI_PHI)'])}
      ${entityLink(1192, 200, 1228, 200)}
      ${actEntity(1260, 200, ['Báo giá', 'vật tư'])}
      ${orthoArrow([[1086, 230], [1086, 286]])}
      ${actDiamond(1086, 316, 28, 22, ['Duyệt chi phí', '& bên trả?'], 'right')}

      <!-- [từ chối] -->
      ${orthoArrow([[1086, 338], [1086, 488]])}
      ${actGuard(1130, 412, '[từ chối]', 'start')}
      ${actBox(1086, 516, 214, 54, ['Đóng phiếu (TU_CHOI)', 'ghi chú lý do'])}
      ${orthoArrow([[1086, 543], [1086, 604]])}
      ${actEnd(1086, 618)}

      <!-- [duyệt] -->
      ${orthoArrow([[1058, 316], [992, 316], [992, 434], [900, 434]])}
      ${actGuard(1022, 304, '[duyệt]')}

      ${actBox(792, 442, 216, 60, ['Sửa chữa & tải ảnh', 'hoàn thành (CHO_NV_DUYET)'])}
      ${entityLink(792, 472, 792, 530)}
      ${actEntity(792, 556, ['Ảnh', 'nghiệm thu'])}
      ${orthoArrow([[684, 442], [556, 442]])}

      ${actBox(450, 442, 212, 58, ['Quản lý xem ảnh', '& duyệt hoàn thành'])}
      ${orthoArrow([[450, 471], [450, 526]])}
      ${actDiamond(450, 556, 28, 22, ['Đạt yêu', 'cầu?'], 'left')}

      <!-- [chưa đạt] -->
      ${orthoArrow([[478, 556], [620, 556], [620, 464], [684, 464]])}
      ${actGuard(548, 544, '[chưa đạt]')}

      <!-- [đạt] -->
      ${orthoArrow([[422, 556], [246, 556]])}
      ${actGuard(340, 544, '[đạt]')}
      ${actBox(140, 556, 212, 58, ['Khách nghiệm thu', '(HOAN_THANH) & quyết toán'])}
      ${orthoArrow([[140, 585], [140, 636]])}
      ${actEnd(140, 650)}
    `
  );

  // --- HÌNH 2.6: ACTIVITY — HỒ SƠ HỢP ĐỒNG HẾT HẠN, GIA HẠN & THANH LÝ ---
  D['Hinh_2_6_Activity_TraPhong'] = buildUnifiedActivityShell(
    [
      { title: 'Người thuê trọ (Web 1)', w: 360 },
      { title: 'Chủ trọ (Admin — Web 2)', w: 500 },
      { title: 'Quản lý (Web 2)', w: 390 },
    ],
    660,
    `
      ${actStart(175, 92)}
      ${orthoArrow([[175, 104], [175, 130]])}
      ${actBox(175, 160, 234, 58, ['Gửi yêu cầu gia hạn /', 'báo trả phòng trước hạn'])}
      ${orthoArrow([[292, 160], [490, 160]])}

      ${actBox(610, 160, 240, 58, ['Theo dõi MHHoSoHopDong', '(số ngày còn lại hết hạn)'])}
      ${entityLink(730, 160, 774, 160)}
      ${actEntity(804, 160, ['Hồ sơ HĐ', 'đã ký'])}
      ${orthoArrow([[610, 189], [610, 238]])}
      ${actDiamond(610, 268, 30, 24, ['Loại yêu cầu?'], 'left')}

      <!-- [gia hạn] -->
      ${orthoArrow([[640, 268], [760, 268], [760, 326]])}
      ${actGuard(706, 256, '[gia hạn]')}
      ${actBox(724, 356, 210, 58, ['Duyệt cập nhật ngày', 'kết thúc mới (ACTIVE)'])}
      ${orthoArrow([[724, 385], [724, 444]])}
      ${actEnd(724, 458)}

      <!-- [trả phòng] -->
      ${orthoArrow([[610, 292], [610, 320], [500, 320], [500, 396]])}
      ${actGuard(542, 308, '[trả phòng]')}
      ${actBox(500, 426, 224, 58, ['Kiểm tra không còn HĐ', 'đang chờ đối soát'])}
      ${orthoArrow([[500, 455], [500, 502]])}
      ${actBox(500, 532, 244, 62, ['Kiểm kê tài sản, trừ công nợ', '& phí hư hại vào tiền cọc', '(TERMINATED → DANG_CHUAN_BI)'])}
      ${entityLink(378, 532, 310, 532)}
      ${actEntity(264, 532, ['Biên bản', 'kiểm kê'])}

      ${orthoArrow([[622, 532], [1028, 532], [1028, 426]])}
      ${actBox(1028, 396, 238, 62, ['Vệ sinh phòng đúng tầng', '& chụp ảnh hoàn tất', 'mở lại TRONG'])}
      ${entityLink(1147, 396, 1172, 396)}
      ${actEntity(1204, 396, ['Danh mục', '26 phòng'])}
      ${orthoArrow([[1028, 365], [1028, 174]])}
      ${actEnd(1028, 160)}
    `
  );

  // --- HÌNH 2.7: ACTIVITY — QUẢN TRỊ VẬN HÀNH, CẤP QUYỀN & SỔ THU–CHI ---
  D['Hinh_2_7_Activity_QuanTriVanHanh'] = buildUnifiedActivityShell(
    [
      { title: 'Chủ trọ (Admin — Web 2 :8081)', w: 610 },
      { title: 'Quản lý (Web 2 :8081)', w: 590 },
    ],
    640,
    `
      ${actStart(230, 92)}
      ${orthoArrow([[230, 104], [230, 130]])}
      ${actBox(230, 160, 264, 58, ['Quản lý 26 phòng (4 tầng)', '& cập nhật bảng giá dịch vụ'])}

      ${orthoArrow([[230, 189], [230, 228]])}
      ${actBox(230, 258, 264, 58, ['Quản lý tài khoản & tick', 'cấp quyền chi tiết nhân viên'])}
      ${entityLink(362, 258, 434, 258)}
      ${actEntity(482, 258, ['Tài khoản', '& Quyền'])}

      ${orthoArrow([[230, 287], [230, 326]])}
      ${actBox(230, 356, 264, 58, ['Giao công việc Kanban &', 'trả lương tháng (staff_salaries)'])}
      ${entityLink(362, 356, 434, 356)}
      ${actEntity(482, 356, ['Bảng lương', 'nhân viên'])}

      ${orthoArrow([[230, 385], [230, 418], [716, 418], [716, 200], [776, 200]])}
      ${actBox(906, 200, 258, 58, ['Thực hiện công việc tầng', '& cập nhật tiến độ Kanban'])}
      ${orthoArrow([[906, 229], [906, 290]])}
      ${actBox(906, 320, 258, 60, ['Ghi nhận khoản Thu / Chi', 'nội bộ (MHQuanLyThuChi)'])}
      ${entityLink(1035, 320, 1086, 320)}
      ${actEntity(1126, 320, ['Sổ Thu–Chi', '(bất biến)'])}

      ${orthoArrow([[906, 350], [906, 456], [420, 456], [420, 488]])}
      ${actBox(290, 514, 292, 62, ['Xem thống kê tiền bạc,', 'lợi nhuận ròng 6 tháng', '& cảnh báo phòng chờ > 48h'])}
      ${entityLink(436, 514, 500, 514)}
      ${actEntity(544, 514, ['Báo cáo', 'tài chính'])}
      ${orthoArrow([[144, 514], [96, 514], [96, 584]])}
      ${actEnd(96, 598)}
    `
  );

  // --- HÌNH 2.14: SƠ ĐỒ USE-CASE HỆ THỐNG (Visual Paradigm Sky-blue + 2 Webs + VietQR) ---
  function vpSysActor(x, y, label, sub = '') {
    return `<g>
      <circle cx="${x}" cy="${y - 26}" r="12" fill="${VP_BLUE_SOFT}" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 10}" stroke="#1E293B" stroke-width="1.55"/>
      <line x1="${x - 16}" y1="${y - 5}" x2="${x + 16}" y2="${y - 5}" stroke="#1E293B" stroke-width="1.55"/>
      <line x1="${x}" y1="${y + 10}" x2="${x - 12}" y2="${y + 28}" stroke="#1E293B" stroke-width="1.55"/>
      <line x1="${x}" y1="${y + 10}" x2="${x + 12}" y2="${y + 28}" stroke="#1E293B" stroke-width="1.55"/>
      <text x="${x}" y="${y + 46}" text-anchor="middle" font-size="12.6" font-weight="700" fill="#0F172A">${esc(label)}</text>
      ${sub ? `<text x="${x}" y="${y + 62}" text-anchor="middle" font-size="10.8" fill="#475569">${esc(sub)}</text>` : ''}
    </g>`;
  }
  function vpUC(cx, cy, rx, ry, code, label) {
    return `<g>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#E6F5FD" stroke="${NAVY}" stroke-width="1.55"/>
      <text x="${cx}" y="${cy - 8}" text-anchor="middle" dominant-baseline="middle" font-size="10.8" font-weight="700" fill="${NAVY}">${esc(code)}</text>
      <text x="${cx}" y="${cy + 9}" text-anchor="middle" dominant-baseline="middle" font-size="11.2" font-weight="600" fill="#0F172A">${esc(label)}</text>
    </g>`;
  }

  D['Hinh_2_14_UC_He_Thong'] = wrapSvgClean(1720, 990, `
    <rect x="242" y="24" width="1236" height="940" rx="12" fill="#FFFFFF" stroke="${NAVY}" stroke-width="2"/>
    <rect x="242" y="24" width="1236" height="44" rx="12" fill="#EDF4FC" stroke="${NAVY}" stroke-width="2"/>
    <rect x="242" y="52" width="1236" height="16" fill="#EDF4FC"/>
    <line x1="242" y1="68" x2="1478" y2="68" stroke="${NAVY}" stroke-width="1.6"/>
    <text x="860" y="47" text-anchor="middle" dominant-baseline="middle" font-size="16.5" font-weight="700" fill="${NAVY}">Hệ thống Quản lý Phòng trọ X (Web 1 Khách hàng :8080  |  Web 2 Nội bộ :8081)</text>

    ${vpSysActor(112, 236, 'Người thuê trọ', '(Web 1 · có CCCD)')}
    ${vpSysActor(112, 470, 'VietQR / Ngân hàng', '(Hệ thống ngoài)')}
    ${vpSysActor(112, 718, 'Quản lý', '(Web 2 · 4 tầng)')}
    ${vpSysActor(1608, 286, 'Kỹ thuật viên', '(Web 2 · Bảo trì)')}
    ${vpSysActor(1608, 626, 'Chủ trọ (Admin)', '(Web 2 · Toàn quyền)')}

    <!-- Người thuê links -->
    <path d="M 140 212 L 200 212 L 200 124 L 700 124" fill="none" stroke="#334155" stroke-width="1.35"/>
    <line x1="140" y1="224" x2="296" y2="210" stroke="#334155" stroke-width="1.45"/>
    <line x1="140" y1="236" x2="296" y2="296" stroke="#334155" stroke-width="1.45"/>
    <line x1="140" y1="248" x2="296" y2="382" stroke="#334155" stroke-width="1.45"/>
    <line x1="140" y1="260" x2="296" y2="468" stroke="#334155" stroke-width="1.45"/>
    <path d="M 140 272 L 180 272 L 180 562 L 296 562" fill="none" stroke="#334155" stroke-width="1.25" stroke-dasharray="5 3"/>

    <!-- VietQR actor link -> UC07 -->
    <line x1="140" y1="454" x2="296" y2="394" stroke="${EMERALD}" stroke-width="1.9"/>

    <!-- Quản lý links -->
    <path d="M 140 688 L 214 688 L 214 140 L 700 140" fill="none" stroke="#334155" stroke-width="1.2" stroke-dasharray="4 3"/>
    <line x1="140" y1="698" x2="296" y2="574" stroke="#0F7C60" stroke-width="1.5"/>
    <line x1="140" y1="710" x2="296" y2="658" stroke="#0F7C60" stroke-width="1.4" stroke-dasharray="5 3"/>
    <line x1="140" y1="722" x2="296" y2="744" stroke="#0F7C60" stroke-width="1.5"/>
    <line x1="140" y1="734" x2="296" y2="830" stroke="#0F7C60" stroke-width="1.5"/>
    <path d="M 140 704 L 660 426 L 692 426" fill="none" stroke="${NAVY}" stroke-width="1.4"/>
    <path d="M 140 718 L 660 606 L 692 606" fill="none" stroke="${NAVY}" stroke-width="1.4"/>
    <path d="M 140 740 L 660 756 L 692 756" fill="none" stroke="${NAVY}" stroke-width="1.4"/>

    <!-- Kỹ thuật viên -->
    <path d="M 1580 264 L 1510 264 L 1510 124 L 1020 124" fill="none" stroke="#334155" stroke-width="1.35"/>
    <line x1="1580" y1="286" x2="1420" y2="286" stroke="#B45309" stroke-width="1.6"/>
    <path d="M 1580 306 L 1492 306 L 1492 746 L 1028 746" fill="none" stroke="#64748B" stroke-width="1.3" stroke-dasharray="5 3"/>

    <!-- Chủ trọ -->
    <path d="M 1580 594 L 1532 594 L 1532 140 L 1020 140" fill="none" stroke="#334155" stroke-width="1.2" stroke-dasharray="4 3"/>
    <line x1="1580" y1="608" x2="1420" y2="472" stroke="${EMERALD}" stroke-width="1.55"/>
    <line x1="1580" y1="624" x2="1420" y2="634" stroke="${EMERALD}" stroke-width="1.55"/>
    <path d="M 1580 638 L 1056 606 L 1028 606" fill="none" stroke="${EMERALD}" stroke-width="1.4"/>
    <path d="M 1580 652 L 1056 762 L 1028 762" fill="none" stroke="${EMERALD}" stroke-width="1.4"/>
    <path d="M 1580 664 L 1546 664 L 1546 892 L 642 892 L 642 570 L 632 570" fill="none" stroke="${EMERALD}" stroke-width="1.3"/>
    <path d="M 642 658 L 632 658" fill="none" stroke="${EMERALD}" stroke-width="1.3"/>
    <path d="M 642 744 L 632 744" fill="none" stroke="${EMERALD}" stroke-width="1.3"/>
    <path d="M 642 830 L 632 830" fill="none" stroke="${EMERALD}" stroke-width="1.3"/>

    <!-- Center Column -->
    ${vpUC(860, 128, 162, 35, 'UC02', 'Đăng ký CCCD & Xác thực 2 cổng')}
    ${vpUC(860, 426, 168, 35, 'UC10', 'Tạo/Điều phối KTV & Duyệt sửa')}
    ${vpUC(860, 606, 168, 35, 'UC14', 'Giao việc Kanban & Tiến độ')}
    ${vpUC(860, 756, 170, 35, 'UC15', 'Thống kê tiền, 48h & Tra cứu 3 kho')}

    <!-- Left Column -->
    ${vpUC(464, 210, 168, 33, 'UC01', 'Tìm 26 phòng & Đặt hẹn xem')}
    ${vpUC(464, 296, 168, 33, 'UC04', 'Xem HĐ & YC gia hạn / trả')}
    ${vpUC(464, 382, 168, 33, 'UC07', 'Hóa đơn & Thanh toán VietQR')}
    ${vpUC(464, 468, 168, 33, 'UC09', 'Báo hỏng & Nghiệm thu BT')}
    ${vpUC(464, 570, 168, 33, 'UC03', 'Tiếp khách, Chuyển HĐ & Ký')}
    ${vpUC(464, 658, 168, 33, 'UC05', 'Hồ sơ HĐ hết hạn & Dọn phòng')}
    ${vpUC(464, 744, 168, 33, 'UC06', 'Chốt điện nước & Lập hóa đơn')}
    ${vpUC(464, 830, 168, 33, 'UC08', 'Đối soát, Sổ Thu–Chi & Hủy HĐ')}

    <!-- Right Column -->
    ${vpUC(1252, 286, 168, 35, 'UC11', 'Khảo sát, Báo giá & Sửa chữa')}
    ${vpUC(1252, 472, 168, 35, 'UC12', 'Phê duyệt chi phí bảo trì')}
    ${vpUC(1252, 634, 170, 36, 'UC13', '26 phòng, Tài khoản, Quyền & Lương')}

    <text x="860" y="922" text-anchor="middle" font-size="11.4" font-style="italic" fill="#475569">Ghi chú: Web 1 chặn tài khoản nội bộ; Web 2 chặn tài khoản khách (403 WRONG_PORTAL). Khách phải có CCCD trước khi đặt lịch xem phòng.</text>
    <text x="860" y="942" text-anchor="middle" font-size="11.2" font-style="italic" fill="#475569">Quản lý thực hiện Sổ Thu–Chi (cashflow_entries) &amp; sắp xếp KTV; Chủ trọ độc quyền ký HĐ, cấp quyền nhân viên &amp; xem lãi ròng.</text>
  `);

  // --- HÌNH 4.1: KIẾN TRÚC TỔNG THỂ HỆ THỐNG (2 Websites + Polyglot + VietQR) ---
  D['Hinh_4_1_KienTruc_HeThong'] = wrapSvgClean(1340, 520, `
    <rect x="24" y="24" width="290" height="472" rx="12" fill="#EDF4FC" stroke="${NAVY}" stroke-width="2"/>
    <text x="169" y="58" text-anchor="middle" font-size="15.5" font-weight="700" fill="${NAVY}">Tầng Trình diễn (2 Website)</text>

    <rect x="44" y="84" width="250" height="114" rx="10" fill="#FEF2F2" stroke="#C81E1E" stroke-width="1.6"/>
    <text x="169" y="110" text-anchor="middle" font-size="13.5" font-weight="700" fill="#991B1B">Web 1: Khách hàng (:8080)</text>
    <text x="169" y="134" text-anchor="middle" font-size="11.8" fill="#0F172A">Xem 26 phòng (phongtro123.com)</text>
    <text x="169" y="154" text-anchor="middle" font-size="11.8" fill="#0F172A">Bắt buộc tạo TK có CCCD</text>
    <text x="169" y="174" text-anchor="middle" font-size="11.2" font-weight="700" fill="#991B1B">Token: ptx_customer_token</text>

    <rect x="44" y="218" width="250" height="138" rx="10" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.6"/>
    <text x="169" y="244" text-anchor="middle" font-size="13.5" font-weight="700" fill="${NAVY}">Web 2: Nội bộ (:8081)</text>
    <text x="169" y="268" text-anchor="middle" font-size="11.8" fill="#0F172A">Chủ trọ (Admin): Ký HĐ, Lãi ròng,</text>
    <text x="169" y="286" text-anchor="middle" font-size="11.8" fill="#0F172A">Hồ sơ hết hạn, Cấp quyền NV</text>
    <text x="169" y="308" text-anchor="middle" font-size="11.8" fill="#0F172A">Quản lý: Thu–Chi, Chuyển HĐ, KTV</text>
    <text x="169" y="330" text-anchor="middle" font-size="11.2" font-weight="700" fill="${NAVY}">Token: ptx_admin_token</text>

    <rect x="44" y="376" width="250" height="94" rx="10" fill="#F0FDF9" stroke="${EMERALD}" stroke-width="1.5"/>
    <text x="169" y="402" text-anchor="middle" font-size="12.8" font-weight="700" fill="${EMERALD}">Dịch vụ ngoài</text>
    <text x="169" y="426" text-anchor="middle" font-size="11.8" fill="#0F172A">VietQR / Ngân hàng (Thanh toán)</text>
    <text x="169" y="446" text-anchor="middle" font-size="11.8" fill="#0F172A">phongtro123.com (26 ảnh phòng)</text>

    <rect x="372" y="24" width="470" height="472" rx="12" fill="#F8FAFC" stroke="#334155" stroke-width="2"/>
    <text x="607" y="58" text-anchor="middle" font-size="15.5" font-weight="700" fill="#0F172A">Backend API (Node.js 24 / Express)</text>

    <rect x="394" y="84" width="426" height="86" rx="8" fill="#FFFBEB" stroke="#B45309" stroke-width="1.5"/>
    <text x="607" y="110" text-anchor="middle" font-size="13.2" font-weight="700" fill="#92400E">Bảo mật &amp; Phân quyền 3 lớp</text>
    <text x="607" y="132" text-anchor="middle" font-size="11.6" fill="#78350F">Chặn chéo cổng (403 WRONG_PORTAL) · JWT 8h · bcrypt</text>
    <text x="607" y="152" text-anchor="middle" font-size="11.6" fill="#78350F">RBAC + requirePermission() JSONB + Cô lập tầng</text>

    <rect x="394" y="188" width="426" height="122" rx="8" fill="#FFFFFF" stroke="#475569" stroke-width="1.35"/>
    <text x="607" y="214" text-anchor="middle" font-size="13.2" font-weight="700" fill="#0F172A">Tầng Nghiệp vụ (7 Services)</text>
    <text x="607" y="238" text-anchor="middle" font-size="11.8" fill="#0F172A">AuthService · BookingService · ContractService</text>
    <text x="607" y="260" text-anchor="middle" font-size="11.8" fill="#0F172A">BillingService · CashflowService · MaintenanceService</text>
    <text x="607" y="282" text-anchor="middle" font-size="11.8" fill="#0F172A">DashboardService (Thống kê Lãi ròng &amp; Tra cứu 3 kho)</text>
    <text x="607" y="300" text-anchor="middle" font-size="10.8" font-weight="700" fill="#B91C1C">Lỗi giao dịch PG → ROLLBACK + MinIO removeObject()</text>

    <rect x="394" y="328" width="426" height="142" rx="8" fill="#EDF4FC" stroke="${NAVY}" stroke-width="1.35"/>
    <text x="607" y="354" text-anchor="middle" font-size="12.8" font-weight="700" fill="${NAVY}">Tầng Truy cập Dữ liệu (12 PG + 4 Mongo + MinIO)</text>
    <text x="607" y="378" text-anchor="middle" font-size="10.4" fill="#0F172A">UserDB · RoomDB · ServicePriceDB · BookingDB · ContractDB</text>
    <text x="607" y="398" text-anchor="middle" font-size="10.4" fill="#0F172A">UtilityReadingDB · InvoiceDB · PaymentDB · CashflowDB</text>
    <text x="607" y="418" text-anchor="middle" font-size="10.4" fill="#0F172A">MaintenanceTicketDB · StaffTaskDB · StaffSalaryDB</text>
    <text x="607" y="440" text-anchor="middle" font-size="9.8" fill="${EMERALD}" font-weight="700">AuditLog · TicketTimeline · Inspection · Notification (MongoDB)</text>
    <text x="607" y="458" text-anchor="middle" font-size="10.0" fill="#334155" font-weight="700">MinIOStorage · magic bytes ≤ 5MB · HMAC-SHA256 (600s)</text>

    <rect x="900" y="24" width="414" height="142" rx="12" fill="#EDF4FC" stroke="${NAVY}" stroke-width="2"/>
    <text x="1107" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="${NAVY}">PostgreSQL 16 (Cổng 5433)</text>
    <text x="1107" y="84" text-anchor="middle" font-size="12.4" fill="#0F172A">13 bảng 3NF ACID (+cashflow_entries)</text>
    <text x="1107" y="108" text-anchor="middle" font-size="12.2" fill="#0F172A">users.permissions JSONB · rooms.image_source_url</text>
    <text x="1107" y="132" text-anchor="middle" font-size="12.0" fill="#0F172A">Trigger bất biến &amp; khóa role · CCCD AES-256-GCM</text>

    <rect x="900" y="188" width="414" height="142" rx="12" fill="#F0FDF9" stroke="${EMERALD}" stroke-width="2"/>
    <text x="1107" y="220" text-anchor="middle" font-size="15" font-weight="700" fill="${EMERALD}">MongoDB 7 (--auth, Cổng 27018)</text>
    <text x="1107" y="248" text-anchor="middle" font-size="12.4" fill="#0F172A">audit_logs (bất biến, chỉ insertOne)</text>
    <text x="1107" y="272" text-anchor="middle" font-size="12.4" fill="#0F172A">ticket_timelines (Text Index “R32”)</text>
    <text x="1107" y="296" text-anchor="middle" font-size="12.4" fill="#0F172A">room_inspections · notifications</text>

    <rect x="900" y="352" width="414" height="142" rx="12" fill="#FEF2F2" stroke="#C81E1E" stroke-width="2"/>
    <text x="1107" y="384" text-anchor="middle" font-size="15" font-weight="700" fill="#991B1B">MinIO S3 (Cổng 9000 / 9001)</text>
    <text x="1107" y="412" text-anchor="middle" font-size="12.4" fill="#0F172A">Bucket public-rooms (26 ảnh phòng thực tế)</text>
    <text x="1107" y="436" text-anchor="middle" font-size="12.4" fill="#0F172A">Bucket private-evidence (biên lai, công tơ)</text>
    <text x="1107" y="460" text-anchor="middle" font-size="11.8" font-weight="700" fill="#991B1B">Proxy /api/media/private (HMAC 600s)</text>

    <line x1="314" y1="145" x2="372" y2="145" stroke="#C81E1E" stroke-width="2.1" marker-end="url(#archRed)"/>
    <line x1="314" y1="286" x2="372" y2="286" stroke="${NAVY}" stroke-width="2.1" marker-end="url(#archNavy)"/>
    <line x1="314" y1="422" x2="372" y2="422" stroke="${EMERALD}" stroke-width="2.1" marker-end="url(#archGreen)"/>
    <line x1="842" y1="150" x2="900" y2="96" stroke="${NAVY}" stroke-width="2.1" marker-end="url(#archNavy)"/>
    <line x1="842" y1="258" x2="900" y2="258" stroke="${EMERALD}" stroke-width="2.1" marker-end="url(#archGreen)"/>
    <line x1="842" y1="366" x2="900" y2="420" stroke="#C81E1E" stroke-width="2.1" marker-end="url(#archRed)"/>
  `);

  // --- SLIDE GRAPHIC 1: KIẾN TRÚC TRIỂN KHAI (EXACT Reference Image 1 Style!) ---
  function flatServerWithBadge(cx, cy, badgeType) {
    let badge = '';
    if (badgeType === 'web') {
      badge = `<circle cx="${cx + 22}" cy="${cy + 14}" r="16" fill="#FFFFFF" stroke="#0EA5E9" stroke-width="1.5"/>
        <circle cx="${cx + 22}" cy="${cy + 14}" r="10.5" fill="none" stroke="#0284C7" stroke-width="1.6"/>
        <ellipse cx="${cx + 22}" cy="${cy + 14}" rx="5" ry="10.5" fill="none" stroke="#0284C7" stroke-width="1.3"/>
        <line x1="${cx + 11.5}" y1="${cy + 14}" x2="${cx + 32.5}" y2="${cy + 14}" stroke="#0284C7" stroke-width="1.3"/>`;
    } else if (badgeType === 'pg') {
      badge = `<circle cx="${cx + 22}" cy="${cy + 14}" r="16" fill="#336791" stroke="#FFFFFF" stroke-width="1.8"/>
        <text x="${cx + 22}" y="${cy + 15}" text-anchor="middle" dominant-baseline="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">PG</text>`;
    } else if (badgeType === 'mongo') {
      badge = `<circle cx="${cx + 22}" cy="${cy + 14}" r="16" fill="#FFFFFF" stroke="#16A34A" stroke-width="1.5"/>
        <path d="M ${cx + 22} ${cy + 3} C ${cx + 29} ${cy + 10} ${cx + 28} ${cy + 19} ${cx + 22} ${cy + 25} C ${cx + 16} ${cy + 19} ${cx + 15} ${cy + 10} ${cx + 22} ${cy + 3} Z" fill="#16A34A"/>
        <line x1="${cx + 22}" y1="${cy + 10}" x2="${cx + 22}" y2="${cy + 26}" stroke="#FFFFFF" stroke-width="1.2"/>`;
    } else if (badgeType === 'minio') {
      badge = `<circle cx="${cx + 22}" cy="${cy + 14}" r="16" fill="#FFFFFF" stroke="#C72C48" stroke-width="1.5"/>
        <path d="M ${cx + 14} ${cy + 20} L ${cx + 18} ${cy + 8} L ${cx + 22} ${cy + 16} L ${cx + 26} ${cy + 8} L ${cx + 30} ${cy + 20}" fill="none" stroke="#C72C48" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>`;
    } else if (badgeType === 'vietqr') {
      badge = `<circle cx="${cx + 22}" cy="${cy + 14}" r="16" fill="#FFFFFF" stroke="#0F7C60" stroke-width="1.5"/>
        <rect x="${cx + 14}" y="${cy + 6}" width="6" height="6" fill="#0F7C60"/>
        <rect x="${cx + 24}" y="${cy + 6}" width="6" height="6" fill="#C81E1E"/>
        <rect x="${cx + 14}" y="${cy + 16}" width="6" height="6" fill="#0B436E"/>
        <rect x="${cx + 24}" y="${cy + 16}" width="6" height="6" fill="#0F7C60"/>`;
    } else if (badgeType === 'photo') {
      badge = `<circle cx="${cx + 22}" cy="${cy + 14}" r="16" fill="#FFFFFF" stroke="#D97706" stroke-width="1.5"/>
        <rect x="${cx + 13}" y="${cy + 7}" width="18" height="14" rx="2" fill="none" stroke="#D97706" stroke-width="1.6"/>
        <path d="M ${cx + 15} ${cy + 19} L ${cx + 20} ${cy + 13} L ${cx + 24} ${cy + 17} L ${cx + 29} ${cy + 11}" fill="none" stroke="#D97706" stroke-width="1.4"/>`;
    }
    return `<g>
      <rect x="${cx - 18}" y="${cy - 30}" width="36" height="60" rx="4" fill="#FFFFFF" stroke="#334155" stroke-width="2.2"/>
      <line x1="${cx - 12}" y1="${cy - 20}" x2="${cx + 12}" y2="${cy - 20}" stroke="#334155" stroke-width="2.2"/>
      <line x1="${cx - 12}" y1="${cy - 11}" x2="${cx + 12}" y2="${cy - 11}" stroke="#334155" stroke-width="2.2"/>
      <line x1="${cx - 12}" y1="${cy - 2}" x2="${cx + 4}" y2="${cy - 2}" stroke="#334155" stroke-width="2.2"/>
      <circle cx="${cx - 8}" cy="${cy + 19}" r="2.6" fill="#334155"/>
      ${badge}
    </g>`;
  }
  function flatLaptop(cx, cy, color) {
    return `<g>
      <rect x="${cx - 28}" y="${cy - 24}" width="56" height="36" rx="4" fill="#FFFFFF" stroke="${color}" stroke-width="3.2"/>
      <path d="M ${cx - 38} ${cy + 14} L ${cx + 38} ${cy + 14} L ${cx + 32} ${cy + 23} L ${cx - 32} ${cy + 23} Z" fill="${color}"/>
    </g>`;
  }
  function flatMonitor(cx, cy, color) {
    return `<g>
      <rect x="${cx - 30}" y="${cy - 26}" width="60" height="40" rx="4" fill="#FFFFFF" stroke="${color}" stroke-width="3.2"/>
      <line x1="${cx - 30}" y1="${cy + 5}" x2="${cx + 30}" y2="${cy + 5}" stroke="${color}" stroke-width="2"/>
      <rect x="${cx - 7}" y="${cy + 14}" width="14" height="10" fill="${color}"/>
      <line x1="${cx - 20}" y1="${cy + 24}" x2="${cx + 20}" y2="${cy + 24}" stroke="${color}" stroke-width="3.4" stroke-linecap="round"/>
    </g>`;
  }

  D['Slide_KienTrucTrienKhai'] = wrapSvgClean(1360, 560, `
    <!-- Top Central Server Box (Navy tinted, exact Image 1 vibe) -->
    <rect x="260" y="24" width="840" height="214" rx="16" fill="#F2F6FA" stroke="${NAVY}" stroke-width="2.4"/>
    <text x="680" y="54" text-anchor="middle" font-size="18.5" font-weight="800" fill="${NAVY}">Máy chủ Trung tâm (Docker Compose)</text>

    ${flatServerWithBadge(372, 128, 'web')}
    <text x="372" y="182" text-anchor="middle" font-size="14.5" font-weight="700" fill="#0F172A">Máy chủ Web</text>
    <text x="372" y="201" text-anchor="middle" font-size="12.2" fill="#475569">Node.js · 2 cổng Web</text>

    ${flatServerWithBadge(576, 128, 'pg')}
    <text x="576" y="182" text-anchor="middle" font-size="14.5" font-weight="700" fill="#0F172A">PostgreSQL 16</text>
    <text x="576" y="201" text-anchor="middle" font-size="12.2" fill="#475569">13 bảng 3NF · ACID</text>

    ${flatServerWithBadge(780, 128, 'mongo')}
    <text x="780" y="182" text-anchor="middle" font-size="14.5" font-weight="700" fill="#0F172A">MongoDB 7</text>
    <text x="780" y="201" text-anchor="middle" font-size="12.2" fill="#475569">Nhật ký · Biên bản</text>

    ${flatServerWithBadge(984, 128, 'minio')}
    <text x="984" y="182" text-anchor="middle" font-size="14.5" font-weight="700" fill="#0F172A">MinIO S3</text>
    <text x="984" y="201" text-anchor="middle" font-size="12.2" fill="#475569">Kho ảnh · Proxy HMAC</text>

    <!-- Left Outside: Khách hàng (Red laptop) -->
    ${flatLaptop(116, 118, '#C81E1E')}
    <text x="116" y="166" text-anchor="middle" font-size="15.5" font-weight="800" fill="#0F172A">Khách hàng</text>
    <text x="116" y="186" text-anchor="middle" font-size="12.5" fill="#475569">Web 1 · :8080</text>
    <text x="116" y="204" text-anchor="middle" font-size="11.6" fill="#C81E1E" font-weight="600">Đăng ký CCCD · Đặt phòng</text>
    <line x1="168" y1="118" x2="254" y2="118" stroke="#C81E1E" stroke-width="2.6" marker-start="url(#archRed)" marker-end="url(#archRed)"/>

    <!-- Right Outside: Chủ trọ (Admin) (Navy laptop) -->
    ${flatLaptop(1244, 118, NAVY)}
    <text x="1244" y="166" text-anchor="middle" font-size="15.5" font-weight="800" fill="#0F172A">Chủ trọ (Admin)</text>
    <text x="1244" y="186" text-anchor="middle" font-size="12.5" fill="#475569">Web 2 · :8081</text>
    <text x="1244" y="204" text-anchor="middle" font-size="11.6" fill="${NAVY}" font-weight="600">Ký HĐ · Tiền · Cấp quyền</text>
    <line x1="1106" y1="118" x2="1192" y2="118" stroke="${NAVY}" stroke-width="2.6" marker-start="url(#archNavy)" marker-end="url(#archNavy)"/>

    <!-- Connecting vertical arrows between Top & Bottom containers -->
    <!-- Left pair -->
    <line x1="330" y1="242" x2="330" y2="332" stroke="${NAVY}" stroke-width="2.4" stroke-dasharray="8 6" marker-end="url(#archNavy)"/>
    <text x="316" y="290" text-anchor="end" font-size="12.4" font-weight="700" fill="${NAVY}">đồng bộ phòng &amp; HĐ</text>

    <line x1="450" y1="334" x2="450" y2="244" stroke="#C81E1E" stroke-width="2.4" marker-end="url(#archRed)"/>
    <text x="462" y="292" text-anchor="start" font-size="12.4" font-weight="700" fill="#C81E1E">chuyển HĐ &amp; Thu–Chi</text>

    <line x1="598" y1="242" x2="598" y2="332" stroke="${EMERALD}" stroke-width="2.4" marker-end="url(#archGreen)"/>
    <text x="610" y="314" text-anchor="start" font-size="12.4" font-weight="700" fill="${EMERALD}">cấp quyền &amp; giao việc</text>

    <!-- Right pair -->
    <line x1="794" y1="242" x2="794" y2="332" stroke="${EMERALD}" stroke-width="2.4" marker-end="url(#archGreen)"/>
    <text x="782" y="274" text-anchor="end" font-size="12.4" font-weight="700" fill="${EMERALD}">giao phiếu &amp; nhật ký</text>

    <line x1="934" y1="334" x2="934" y2="244" stroke="#C81E1E" stroke-width="2.4" marker-end="url(#archRed)"/>
    <text x="946" y="292" text-anchor="start" font-size="12.4" font-weight="700" fill="#C81E1E">đối soát VietQR</text>

    <line x1="1062" y1="242" x2="1062" y2="332" stroke="${NAVY}" stroke-width="2.4" stroke-dasharray="8 6" marker-end="url(#archNavy)"/>
    <text x="1074" y="290" text-anchor="start" font-size="12.4" font-weight="700" fill="${NAVY}">26 ảnh phòng thực tế</text>

    <!-- Bottom-Left Emerald Box: Quản lý theo tầng -->
    <rect x="40" y="338" width="600" height="202" rx="16" fill="#F2FBF7" stroke="${EMERALD}" stroke-width="2.4"/>
    <text x="340" y="368" text-anchor="middle" font-size="17.5" font-weight="800" fill="${EMERALD}">Quản lý theo tầng (4 tầng · 26 phòng)</text>

    ${flatMonitor(152, 444, EMERALD)}
    <text x="152" y="494" text-anchor="middle" font-size="14.2" font-weight="700" fill="#0F172A">Quản lý (Web 2)</text>
    <text x="152" y="513" text-anchor="middle" font-size="12.0" fill="#475569">Tiếp khách · Chuyển HĐ</text>

    ${flatServerWithBadge(340, 444, 'pg')}
    <text x="340" y="494" text-anchor="middle" font-size="14.2" font-weight="700" fill="#0F172A">Sổ Thu–Chi</text>
    <text x="340" y="513" text-anchor="middle" font-size="12.0" fill="#475569">Thu + Chi · Điện nước</text>

    ${flatServerWithBadge(528, 444, 'mongo')}
    <text x="528" y="494" text-anchor="middle" font-size="14.2" font-weight="700" fill="#0F172A">Điều phối KTV</text>
    <text x="528" y="513" text-anchor="middle" font-size="12.0" fill="#475569">Sắp xếp sửa chữa</text>

    <!-- Bottom-Right Emerald Box: Kỹ thuật viên & Dịch vụ ngoài -->
    <rect x="720" y="338" width="600" height="202" rx="16" fill="#F2FBF7" stroke="${EMERALD}" stroke-width="2.4"/>
    <text x="1020" y="368" text-anchor="middle" font-size="17.5" font-weight="800" fill="${EMERALD}">Kỹ thuật viên &amp; Hệ thống ngoài</text>

    ${flatMonitor(832, 444, EMERALD)}
    <text x="832" y="494" text-anchor="middle" font-size="14.2" font-weight="700" fill="#0F172A">Kỹ thuật viên</text>
    <text x="832" y="513" text-anchor="middle" font-size="12.0" fill="#475569">Báo giá · Ảnh sửa</text>

    ${flatServerWithBadge(1020, 444, 'vietqr')}
    <text x="1020" y="494" text-anchor="middle" font-size="14.2" font-weight="700" fill="#0F172A">VietQR / NH</text>
    <text x="1020" y="513" text-anchor="middle" font-size="12.0" fill="#475569">Thanh toán · Biên lai</text>

    ${flatServerWithBadge(1208, 444, 'photo')}
    <text x="1208" y="494" text-anchor="middle" font-size="14.2" font-weight="700" fill="#0F172A">phongtro123</text>
    <text x="1208" y="513" text-anchor="middle" font-size="12.0" fill="#475569">Nguồn 26 ảnh phòng</text>
  `);

  // --- SLIDE GRAPHIC 2: 3 MINI DIAGRAMS FOR BÀI TOÁN (EXACT Reference Image 4 Style!) ---
  D['Slide_BaiToan_Col1'] = wrapSvgClean(400, 168, `
    <rect x="4" y="4" width="392" height="160" rx="12" fill="#F4F7FA"/>
    <rect x="16" y="20" width="144" height="128" rx="10" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.6"/>
    <rect x="34" y="34" width="24" height="36" rx="4" fill="none" stroke="${NAVY}" stroke-width="2.2"/>
    <circle cx="96" cy="48" r="9" fill="none" stroke="#64748B" stroke-width="2"/>
    <path d="M 80 72 C 80 60 112 60 112 72" fill="none" stroke="#64748B" stroke-width="2"/>
    <text x="88" y="96" text-anchor="middle" font-size="12.2" font-weight="800" fill="#0F172A">Gọi điện / Zalo</text>
    <text x="88" y="114" text-anchor="middle" font-size="10.2" fill="#475569">Đặt lịch xem thủ công</text>
    <text x="88" y="129" text-anchor="middle" font-size="10.2" fill="#475569">Dễ trùng phòng, thiếu CCCD</text>

    <line x1="160" y1="84" x2="178" y2="84" stroke="#C81E1E" stroke-width="1.6" stroke-dasharray="3 2"/>
    <rect x="176" y="58" width="48" height="52" rx="8" fill="#FEF2F2" stroke="#C81E1E" stroke-width="1.5"/>
    <text x="200" y="79" text-anchor="middle" font-size="13" font-weight="800" fill="#C81E1E">×</text>
    <text x="200" y="97" text-anchor="middle" font-size="10.2" font-weight="700" fill="#C81E1E">rời rạc</text>
    <line x1="224" y1="84" x2="240" y2="84" stroke="#C81E1E" stroke-width="1.6" stroke-dasharray="3 2"/>

    <rect x="240" y="20" width="144" height="128" rx="10" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.6"/>
    <rect x="268" y="34" width="38" height="28" rx="3" fill="none" stroke="${NAVY}" stroke-width="2"/>
    <line x1="274" y1="68" x2="300" y2="68" stroke="${NAVY}" stroke-width="2"/>
    <rect x="320" y="34" width="40" height="30" rx="3" fill="none" stroke="#C81E1E" stroke-width="2"/>
    <line x1="326" y1="44" x2="354" y2="44" stroke="#C81E1E" stroke-width="1.6"/>
    <line x1="326" y1="53" x2="348" y2="53" stroke="#C81E1E" stroke-width="1.6"/>
    <text x="312" y="96" text-anchor="middle" font-size="12.2" font-weight="800" fill="#0F172A">Sổ tay &amp; Excel</text>
    <text x="312" y="114" text-anchor="middle" font-size="10.2" fill="#475569">Ghi điện nước bằng tay</text>
    <text x="312" y="129" text-anchor="middle" font-size="10.2" fill="#475569">Khó theo dõi hạn HĐ, Thu–Chi</text>
  `);

  D['Slide_BaiToan_Col2'] = wrapSvgClean(400, 168, `
    <rect x="4" y="4" width="392" height="160" rx="12" fill="#F4F7FA"/>
    <rect x="64" y="14" width="272" height="44" rx="8" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.7"/>
    <text x="200" y="33" text-anchor="middle" font-size="12.2" font-weight="800" fill="${NAVY}">Hệ thống quản lý đồng bộ</text>
    <text x="200" y="49" text-anchor="middle" font-size="9.8" fill="#475569">2 Website · API Node.js · PostgreSQL · Mongo · MinIO</text>

    <line x1="126" y1="58" x2="72" y2="96" stroke="${NAVY}" stroke-width="1.5"/>
    <line x1="200" y1="58" x2="200" y2="96" stroke="${NAVY}" stroke-width="1.5"/>
    <line x1="274" y1="58" x2="328" y2="96" stroke="${NAVY}" stroke-width="1.5"/>

    <rect x="136" y="66" width="128" height="22" rx="11" fill="#ECFDF5" stroke="${EMERALD}" stroke-width="1.3"/>
    <text x="200" y="80" text-anchor="middle" font-size="10.2" font-weight="700" fill="${EMERALD}">⇄ đồng bộ tức thì</text>

    <rect x="14" y="96" width="118" height="58" rx="8" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.5"/>
    <text x="73" y="117" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0F172A">Web 1 :8080</text>
    <text x="73" y="133" text-anchor="middle" font-size="9.4" fill="#475569">26 phòng · CCCD</text>
    <text x="73" y="146" text-anchor="middle" font-size="9.4" fill="#475569">VietQR biên lai</text>

    <rect x="141" y="96" width="118" height="58" rx="8" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.5"/>
    <text x="200" y="117" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0F172A">Quản lý &amp; KTV</text>
    <text x="200" y="133" text-anchor="middle" font-size="9.4" fill="#475569">Chuyển HĐ · Thu–Chi</text>
    <text x="200" y="146" text-anchor="middle" font-size="9.4" fill="#475569">Điều phối sửa chữa</text>

    <rect x="268" y="96" width="118" height="58" rx="8" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.5"/>
    <text x="327" y="117" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0F172A">Chủ trọ Admin</text>
    <text x="327" y="133" text-anchor="middle" font-size="9.4" fill="#475569">Ký HĐ · Hạn HĐ</text>
    <text x="327" y="146" text-anchor="middle" font-size="9.4" fill="#475569">Lãi ròng · Cấp quyền</text>
  `);

  D['Slide_BaiToan_Col3'] = wrapSvgClean(400, 168, `
    <rect x="4" y="4" width="392" height="160" rx="12" fill="#ECFDF5"/>
    <rect x="48" y="14" width="304" height="44" rx="8" fill="#FFFFFF" stroke="${EMERALD}" stroke-width="1.7"/>
    <text x="200" y="33" text-anchor="middle" font-size="12.2" font-weight="800" fill="${EMERALD}">01 Nhà trọ X · 4 tầng · 26 phòng</text>
    <text x="200" y="49" text-anchor="middle" font-size="9.8" fill="#475569">PostgreSQL 16 (13 bảng 3NF · 6 RBTV) + Mongo + MinIO</text>

    <line x1="140" y1="58" x2="104" y2="96" stroke="${EMERALD}" stroke-width="1.5"/>
    <line x1="260" y1="58" x2="296" y2="96" stroke="${EMERALD}" stroke-width="1.5"/>

    <rect x="110" y="66" width="180" height="22" rx="11" fill="#FFFFFF" stroke="${EMERALD}" stroke-width="1.3"/>
    <text x="200" y="80" text-anchor="middle" font-size="10.0" font-weight="700" fill="${EMERALD}">✓ Khớp 100% PT – TK – Code</text>

    <rect x="16" y="96" width="176" height="58" rx="8" fill="#FFFFFF" stroke="${EMERALD}" stroke-width="1.5"/>
    <text x="104" y="117" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0F172A">Phân tích &amp; Thiết kế UML</text>
    <text x="104" y="133" text-anchor="middle" font-size="9.6" fill="#475569">15 UC · Swimlane + VietQR</text>
    <text x="104" y="146" text-anchor="middle" font-size="9.6" fill="#475569">15 cặp BCE Sequence &amp; 3 tầng</text>

    <rect x="208" y="96" width="176" height="58" rx="8" fill="#FFFFFF" stroke="${EMERALD}" stroke-width="1.5"/>
    <text x="296" y="117" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0F172A">Cài đặt &amp; Kiểm thử</text>
    <text x="296" y="133" text-anchor="middle" font-size="9.6" fill="#475569">2 Website · 26 ảnh phòng thật</text>
    <text x="296" y="146" text-anchor="middle" font-size="9.6" fill="#475569">18/18 E2E · 12/12 Bảo mật</text>
  `);

  // --- SLIDE GRAPHIC 3: WIDESCREEN 13-TABLE ERD OVERVIEW (Requirement 3a!) ---
  function erdCard(x, y, w, name, cols, headerColor, badge = '') {
    const hdrH = 26;
    const rh = 16.5;
    const h = hdrH + cols.length * rh + 6;
    let s = `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#FFFFFF" stroke="${headerColor}" stroke-width="1.55"/>
      <rect x="${x}" y="${y}" width="${w}" height="${hdrH}" rx="5" fill="${headerColor}"/>
      <rect x="${x}" y="${y + hdrH - 6}" width="${w}" height="6" fill="${headerColor}"/>
      <text x="${x + 8}" y="${y + hdrH / 2 + 0.5}" dominant-baseline="middle" font-size="11.6" font-weight="700" fill="#FFFFFF">${esc(name)}</text>`;
    if (badge) {
      s += `<rect x="${x + w - 42}" y="${y + 5}" width="36" height="16" rx="8" fill="#FDE047"/>
            <text x="${x + w - 24}" y="${y + 13.5}" text-anchor="middle" dominant-baseline="middle" font-size="8.6" font-weight="800" fill="#0F172A">${esc(badge)}</text>`;
    }
    cols.forEach(([k, c, t], i) => {
      const ry = y + hdrH + i * rh + 2;
      if (i % 2 === 1) s += `<rect x="${x + 1}" y="${ry}" width="${w - 2}" height="${rh}" fill="#F8FAFC"/>`;
      const kc = k === 'PK' ? '#B45309' : (k === 'FK' ? '#0F7C60' : (k === 'NEW' ? '#C81E1E' : '#94A3B8'));
      const kt = k === 'PK' ? 'PK' : (k === 'FK' ? 'FK' : (k === 'NEW' ? '★' : ''));
      s += `<text x="${x + 12}" y="${ry + rh / 2 + 0.5}" text-anchor="middle" dominant-baseline="middle" font-size="8.5" font-weight="800" fill="${kc}">${kt}</text>`;
      s += `<text x="${x + 26}" y="${ry + rh / 2 + 0.5}" dominant-baseline="middle" font-size="10.0" font-weight="${k === 'PK' || k === 'NEW' ? '700' : '400'}" fill="${k === 'NEW' ? '#991B1B' : '#0F172A'}">${esc(c)}</text>`;
      s += `<text x="${x + w - 6}" y="${ry + rh / 2 + 0.5}" text-anchor="end" dominant-baseline="middle" font-size="8.8" fill="#64748B">${esc(t)}</text>`;
    });
    s += `</g>`;
    return { svg: s, x, y, w, h, right: x + w, bottom: y + h, cx: x + w / 2, cy: y + h / 2 };
  }

  const eUsers = erdCard(26, 56, 210, 'users', [
    ['PK', 'id', 'SERIAL'], ['', 'username, full_name', 'VARCHAR'], ['', 'phone (UQ), role', 'VARCHAR'],
    ['', 'cccd (AES-256-GCM)', 'TEXT'], ['', 'managed_floor', 'INT'], ['NEW', 'permissions', 'JSONB'],
  ], NAVY);
  const eRooms = erdCard(270, 56, 210, 'rooms', [
    ['PK', 'id', 'SERIAL'], ['', 'room_code (UQ)', 'VARCHAR'], ['', 'floor (1–4) · 26p', 'INT'],
    ['', 'base_rent, status', 'NUM/VC'], ['', 'public_image_key', 'TEXT'], ['NEW', 'image_source_url', 'TEXT'],
  ], NAVY);
  const eBookings = erdCard(26, 224, 210, 'bookings', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id', 'INT'], ['FK', 'tenant_id', 'INT'],
    ['FK', 'assigned_staff_id', 'INT'], ['', 'status, expires_at', 'VC/TS'], ['', 'tenant_info_json', 'JSONB'],
  ], NAVY);
  const eContracts = erdCard(270, 224, 210, 'contracts', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id, tenant_id', 'INT'], ['FK', 'booking_id, staff_id', 'INT'],
    ['FK', 'stamped_by', 'INT'], ['', 'start_date, end_date', 'DATE'], ['', 'deposit, status', 'NUM/VC'],
  ], NAVY);
  const ePrices = erdCard(26, 396, 210, 'service_prices', [
    ['PK', 'id', 'SERIAL'], ['', 'service_code (UQ)', 'VARCHAR'], ['', 'unit, unit_price', 'VC/NUM'], ['FK', 'updated_by', 'INT'],
  ], NAVY);

  // Zone 2 — Emerald (Billing & Cashflow)
  const eReadings = erdCard(538, 56, 218, 'utility_readings', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id, contract_id', 'INT'], ['', 'billing_month (UQ)', 'VC(7)'],
    ['', 'old/new electric, water', 'INT'], ['', 'meter_photo_key', 'TEXT'], ['FK', 'recorded_by', 'INT'],
  ], EMERALD);
  const eInvoices = erdCard(790, 56, 218, 'invoices', [
    ['PK', 'id', 'SERIAL'], ['FK', 'contract_id, room_id', 'INT'], ['FK', 'utility_reading_id', 'INT'],
    ['', 'billing_month, due', 'VC/DT'], ['', 'total_amount, status', 'NUM/VC'], ['FK', 'issued_by, voided_by', 'INT'],
  ], EMERALD);
  const eInvItems = erdCard(790, 224, 218, 'invoice_items', [
    ['PK', 'id', 'SERIAL'], ['FK', 'invoice_id', 'INT'], ['', 'item_type, desc', 'VARCHAR'],
    ['', 'qty, unit_price, amt', 'NUMERIC'],
  ], EMERALD);
  const ePayments = erdCard(538, 224, 218, 'payments', [
    ['PK', 'id', 'SERIAL'], ['FK', 'invoice_id, tenant_id', 'INT'], ['', 'amount, method', 'NUM/VC'],
    ['', 'receipt_image_key', 'TEXT'], ['', 'status (VietQR/Cash)', 'VARCHAR'], ['FK', 'reconciled_by', 'INT'],
  ], EMERALD);
  const eCashflow = erdCard(538, 396, 470, 'cashflow_entries', [
    ['PK', 'id', 'SERIAL'], ['', 'entry_code (UQ) · entry_type (THU / CHI)', 'VARCHAR'],
    ['', 'category · amount · entry_date · floor', 'VC/NUM/DT'],
    ['FK', 'created_by → users.id (trigger cấm DELETE — bất biến)', 'INT'],
  ], '#C81E1E', 'MỚI');

  // Zone 3 — Amber (Maintenance & Ops)
  const eTickets = erdCard(1066, 56, 240, 'maintenance_tickets', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id, contract_id', 'INT'], ['FK', 'tenant_id', 'INT'],
    ['FK', 'assigned_staff_id', 'INT'], ['FK', 'technician_id', 'INT'], ['FK', 'billed_invoice_id', 'INT'],
    ['', 'status, cost_bearer', 'VARCHAR'], ['', 'estimated / approved', 'NUMERIC'],
  ], '#B45309');
  const eTasks = erdCard(1066, 258, 240, 'staff_tasks', [
    ['PK', 'id', 'SERIAL'], ['', 'task_code (UQ), title', 'VARCHAR'], ['FK', 'room_id, assigned_to', 'INT'],
    ['FK', 'created_by', 'INT'], ['', 'due_date, status', 'DT/VC'],
  ], '#B45309');
  const eSalaries = erdCard(1066, 404, 240, 'staff_salaries', [
    ['PK', 'id', 'SERIAL'], ['FK', 'staff_id, paid_by', 'INT'], ['', 'salary_month', 'VC(7)'],
    ['', 'base, bonus, deduct, net', 'NUMERIC'], ['', 'status, paid_at', 'VC/TS'],
  ], '#B45309');

  D['Slide_ERD_Overview'] = wrapSvgClean(1332, 540, `
    <!-- Zone containers -->
    <rect x="12" y="14" width="484" height="512" rx="12" fill="#F4F8FC" stroke="${NAVY}" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="254" y="36" text-anchor="middle" font-size="13.2" font-weight="800" fill="${NAVY}">1. Tài khoản, Phòng (26) &amp; Lưu trú (5 bảng)</text>

    <rect x="518" y="14" width="508" height="512" rx="12" fill="#F2FBF7" stroke="${EMERALD}" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="772" y="36" text-anchor="middle" font-size="13.2" font-weight="800" fill="${EMERALD}">2. Điện nước, Hóa đơn &amp; Thu–Chi (5 bảng)</text>

    <rect x="1048" y="14" width="272" height="512" rx="12" fill="#FFFBEB" stroke="#B45309" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="1184" y="36" text-anchor="middle" font-size="13.2" font-weight="800" fill="#B45309">3. Bảo trì &amp; Vận hành (3 bảng)</text>

    <!-- Relationship Connectors -->
    <line x1="131" y1="${eUsers.bottom}" x2="131" y2="${eBookings.y}" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOneN)" marker-end="url(#crowManyN)"/>
    <line x1="236" y1="286" x2="270" y2="286" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOneN)" marker-end="url(#crowManyN)"/>
    <line x1="375" y1="${eRooms.bottom}" x2="375" y2="${eContracts.y}" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOneN)" marker-end="url(#crowManyN)"/>
    <path d="M 270 140 L 252 140 L 252 252 L 236 252" fill="none" stroke="#334155" stroke-width="1.4" marker-end="url(#crowManyN)"/>
    <path d="M 236 170 L 258 170 L 258 264 L 270 264" fill="none" stroke="#334155" stroke-width="1.4" marker-end="url(#crowManyN)"/>

    <line x1="756" y1="126" x2="790" y2="126" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOneN)" marker-end="url(#crowManyN)"/>
    <line x1="899" y1="${eInvoices.bottom}" x2="899" y2="${eInvItems.y}" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOneN)" marker-end="url(#crowManyN)"/>
    <path d="M 790 162 L 772 162 L 772 280 L 756 280" fill="none" stroke="#334155" stroke-width="1.5" marker-start="url(#crowOneN)" marker-end="url(#crowManyN)"/>

    <!-- Cross-zone subtle lines -->
    <path d="M 480 120 L 538 120" fill="none" stroke="${EMERALD}" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#crowManyN)"/>
    <path d="M 480 286 L 510 286 L 510 198 L 790 198" fill="none" stroke="${NAVY}" stroke-width="1.35" stroke-dasharray="4 3" marker-end="url(#crowManyN)"/>
    <path d="M 1008 118 L 1066 118" fill="none" stroke="#B45309" stroke-width="1.35" stroke-dasharray="4 3" marker-end="url(#crowManyN)"/>
    <path d="M 236 456 L 506 456 L 506 462 L 538 462" fill="none" stroke="#C81E1E" stroke-width="1.3" stroke-dasharray="4 3"/>

    ${[eUsers, eRooms, eBookings, eContracts, ePrices, eReadings, eInvoices, eInvItems, ePayments, eCashflow, eTickets, eTasks, eSalaries].map((c) => c.svg).join('')}

    <!-- Summary pill bottom-left -->
    <rect x="270" y="396" width="210" height="96" rx="8" fill="#FFFFFF" stroke="${NAVY}" stroke-width="1.4"/>
    <text x="375" y="418" text-anchor="middle" font-size="11.2" font-weight="800" fill="${NAVY}">TỔNG QUAN KHO DỮ LIỆU</text>
    <text x="375" y="438" text-anchor="middle" font-size="10.2" fill="#0F172A">• 13 bảng PostgreSQL 16 (3NF)</text>
    <text x="375" y="456" text-anchor="middle" font-size="10.2" fill="#0F172A">• 4 collections MongoDB 7</text>
    <text x="375" y="474" text-anchor="middle" font-size="10.2" fill="#0F172A">• 2 buckets MinIO S3</text>
  `);

  return D;
}
