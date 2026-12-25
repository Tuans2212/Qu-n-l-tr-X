// ============================================================================
// STANDARD MONOCHROME UML 2.5 DIAGRAMS MODULE
// - Single ink color: #1E293B (white fill #FFFFFF, structural header #F1F5F9)
// - ZERO stroke-dasharray anywhere (strict solid lines)
// - ZERO line crossings, ZERO legend boxes, ZERO AI watermarks/badges
// - Clean Vietnamese Verb+Noun business wording (no ports/HTTP/raw enum clutter)
// ============================================================================

const INK = '#1E293B';
const BG = '#FFFFFF';
const HDR_FILL = '#F1F5F9';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function wrapSvgClean(w, h, body, bg = BG) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="'Segoe UI', Arial, Helvetica, sans-serif">
<defs>
  <marker id="umSolidArrow" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="10" markerHeight="8.5" orient="auto">
    <path d="M 0 0.8 L 11.2 5 L 0 9.2 Z" fill="${INK}"/>
  </marker>
  <marker id="umOpenArrow" viewBox="0 0 12 10" refX="10.5" refY="5" markerWidth="10" markerHeight="8.5" orient="auto">
    <path d="M 1 1 L 10.5 5 L 1 9" fill="none" stroke="${INK}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>
  </marker>
  <marker id="umInherit" viewBox="0 0 16 14" refX="15" refY="7" markerWidth="14" markerHeight="12" orient="auto">
    <path d="M 1 1 L 15 7 L 1 13 Z" fill="${BG}" stroke="${INK}" stroke-width="1.6"/>
  </marker>
  <marker id="umCrowMany" viewBox="0 0 16 14" refX="15" refY="7" markerWidth="12" markerHeight="11" orient="auto">
    <path d="M 1 7 L 15 1.8 M 1 7 L 15 7 M 1 7 L 15 12.2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
  </marker>
  <marker id="umCrowOne" viewBox="0 0 12 14" refX="2" refY="7" markerWidth="9" markerHeight="11" orient="auto">
    <line x1="6" y1="1.8" x2="6" y2="12.2" stroke="${INK}" stroke-width="1.7"/>
  </marker>
</defs>
<rect width="${w}" height="${h}" fill="${bg}"/>
${body}
</svg>`;
}

// ============================================================================
// UML 2.5 STICK-FIGURE ACTOR (Monochrome, clean labels)
// ============================================================================
function umActor(cx, cy, label) {
  const lines = Array.isArray(label) ? label : String(label).split('\n');
  return `<g>
    <circle cx="${cx}" cy="${cy - 28}" r="11.5" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <line x1="${cx}" y1="${cy - 16.5}" x2="${cx}" y2="${cy + 9}" stroke="${INK}" stroke-width="1.8"/>
    <line x1="${cx - 17}" y1="${cy - 7}" x2="${cx + 17}" y2="${cy - 7}" stroke="${INK}" stroke-width="1.8"/>
    <line x1="${cx}" y1="${cy + 9}" x2="${cx - 13}" y2="${cy + 27}" stroke="${INK}" stroke-width="1.8"/>
    <line x1="${cx}" y1="${cy + 9}" x2="${cx + 13}" y2="${cy + 27}" stroke="${INK}" stroke-width="1.8"/>
    ${lines.map((ln, i) => `<text x="${cx}" y="${cy + 46 + i * 16}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${INK}">${esc(ln)}</text>`).join('')}
  </g>`;
}

function umUseCase(cx, cy, rx, ry, lines, fontSize = 13.0) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const lh = fontSize + 4;
  const sy = cy - ((arr.length - 1) * lh) / 2;
  return `<g>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${BG}" stroke="${INK}" stroke-width="1.7"/>
    ${arr.map((ln, i) => `<text x="${cx}" y="${sy + i * lh}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize}" font-weight="600" fill="${INK}">${esc(ln)}</text>`).join('')}
  </g>`;
}

// ============================================================================
// 1. UML 2.5 MONOCHROME SEQUENCE DIAGRAM (Solid lines, sd frame, <<stereotype>>)
// ============================================================================
function seqActorIcon(cx, cy) {
  return `<g>
    <circle cx="${cx}" cy="${cy - 22}" r="8.5" fill="${BG}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="${cx}" y1="${cy - 13.5}" x2="${cx}" y2="${cy + 4}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="${cx - 12}" y1="${cy - 6}" x2="${cx + 12}" y2="${cy - 6}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="${cx}" y1="${cy + 4}" x2="${cx - 10}" y2="${cy + 18}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="${cx}" y1="${cy + 4}" x2="${cx + 10}" y2="${cy + 18}" stroke="${INK}" stroke-width="1.5"/>
  </g>`;
}

function seqHeaderBox(cx, topY, w, type, label) {
  if (type === 'actor') {
    return `${seqActorIcon(cx, topY + 26)}
      <text x="${cx}" y="${topY + 60}" text-anchor="middle" dominant-baseline="middle" font-size="11.8" font-weight="700" fill="${INK}" text-decoration="underline">${esc(label)}</text>`;
  }
  const stereo = type === 'boundary' ? '«boundary»' : (type === 'control' ? '«control»' : '«entity»');
  const h = 48;
  return `<g>
    <rect x="${cx - w / 2}" y="${topY + 12}" width="${w}" height="${h}" fill="${BG}" stroke="${INK}" stroke-width="1.5"/>
    <text x="${cx}" y="${topY + 27}" text-anchor="middle" dominant-baseline="middle" font-size="10.2" font-style="italic" fill="${INK}">${stereo}</text>
    <text x="${cx}" y="${topY + 46}" text-anchor="middle" dominant-baseline="middle" font-size="11.6" font-weight="700" fill="${INK}" text-decoration="underline">${esc(label)}</text>
  </g>`;
}

export function buildSequenceDiagramVP(columns, messages, altFragments = [], width = 1600, continuousCols = null, _phaseDividers = [], sdTitle = 'Tương tác hệ thống') {
  const outerPad = 14;
  const padX = 48;
  const headerTopY = 58;
  const lifeStartY = 128;
  const stepH = 42;
  const padBot = 36;

  // Auto-calculate generous column width so no label gets truncated or collides
  const maxColLabelLen = Math.max(12, ...columns.map((c) => c.label.length));
  const boxW = Math.max(126, Math.min(200, Math.ceil(maxColLabelLen * 6.8 + 20)));
  const minColW = Math.max(boxW + 24, 178);
  const W = Math.max(width, columns.length * minColW + padX * 2);
  const colW = (W - padX * 2) / columns.length;

  const frags = Array.isArray(altFragments) ? altFragments : (altFragments ? [altFragments] : []);

  // Compute message row Y positions with generous clearance before alt/opt & else operand headers
  const rowY = [];
  let curY = lifeStartY + 34;
  for (let i = 0; i < messages.length; i++) {
    let extra = 0;
    frags.forEach((alt) => {
      if (alt.rowStart === i) extra += 56;
      if (alt.guard2 && alt.rowMid === i) extra += 54;
    });
    if (i > 0) curY += stepH;
    curY += extra;
    rowY.push(curY);
  }
  const lifeEndY = (rowY.length ? rowY[rowY.length - 1] : lifeStartY + 80) + 46;
  const H = lifeEndY + padBot;

  let s = '';
  // Official UML 2.5 Interaction Frame (sd ...)
  s += `<rect x="${outerPad}" y="${outerPad}" width="${W - outerPad * 2}" height="${H - outerPad * 2}" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>`;
  const frameTitle = `sd  ${sdTitle}`;
  const ftW = Math.max(180, frameTitle.length * 7.2 + 30);
  s += `<polygon points="${outerPad},${outerPad} ${outerPad + ftW},${outerPad} ${outerPad + ftW},${outerPad + 20} ${outerPad + ftW - 12},${outerPad + 30} ${outerPad},${outerPad + 30}" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.6"/>`;
  s += `<text x="${outerPad + 12}" y="${outerPad + 16}" dominant-baseline="middle" font-size="12.2" font-weight="700" fill="${INK}">${esc(frameTitle)}</text>`;

  // Lifelines (solid thin monochrome #1E293B — NO dashed lines)
  const centers = [];
  columns.forEach((col, i) => {
    const cx = padX + i * colW + colW / 2;
    centers.push(cx);
    s += `<line x1="${cx}" y1="${lifeStartY}" x2="${cx}" y2="${lifeEndY}" stroke="${INK}" stroke-width="0.9"/>`;
    s += seqHeaderBox(cx, headerTopY, Math.min(boxW, colW - 12), col.type, col.label);
  });

  // Activation bars (white fill, crisp #1E293B border)
  const bars = {};
  const addBar = (col, y1, y2) => {
    if (col < 0 || col >= columns.length) return;
    if (!bars[col]) bars[col] = [];
    bars[col].push([y1, y2]);
  };
  columns.forEach((col, ci) => {
    if (col.type === 'actor' && ci === 0 && rowY.length) {
      addBar(ci, lifeStartY + 12, lifeEndY - 10);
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
      s += `<rect x="${cx - 6}" y="${y1}" width="12" height="${Math.max(18, y2 - y1)}" fill="${BG}" stroke="${INK}" stroke-width="1.25"/>`;
    });
  });

  // Combined fragments (alt / opt) — solid lines, ample guard clearance above first row
  frags.forEach((alt) => {
    const isOpt = alt.kind === 'opt' || !alt.guard2;
    const fx = Math.max(outerPad + 18, centers[Math.max(0, alt.colStart)] - colW * 0.42);
    const fx2 = Math.min(W - outerPad - 18, centers[Math.min(columns.length - 1, alt.colEnd)] + colW * 0.42);
    const fy1 = (rowY[alt.rowStart] ?? lifeStartY + 60) - 52;
    const fyMid = (!isOpt && alt.guard2 && rowY[alt.rowMid] !== undefined) ? rowY[alt.rowMid] - 48 : 0;
    const endIdx = Math.min(alt.rowEnd, messages.length);
    const fy2 = endIdx < messages.length ? rowY[endIdx] - 24 : rowY[messages.length - 1] + 24;
    s += `<rect x="${fx}" y="${fy1}" width="${fx2 - fx}" height="${Math.max(70, fy2 - fy1)}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    s += `<polygon points="${fx},${fy1} ${fx + 46},${fy1} ${fx + 46},${fy1 + 15} ${fx + 36},${fy1 + 22} ${fx},${fy1 + 22}" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.4"/>`;
    s += `<text x="${fx + 19}" y="${fy1 + 12}" text-anchor="middle" dominant-baseline="middle" font-size="11.4" font-weight="700" fill="${INK}">${isOpt ? 'opt' : 'alt'}</text>`;
    const g1Text = `[${alt.guard1}]`;
    const gw1 = Math.min(fx2 - fx - 64, Math.max(110, g1Text.length * 6.5 + 18));
    s += `<rect x="${fx + 54}" y="${fy1 + 3}" width="${gw1}" height="18" fill="${BG}"/>`;
    s += `<text x="${fx + 59}" y="${fy1 + 12.5}" dominant-baseline="middle" font-size="11.2" font-weight="700" fill="${INK}">${esc(g1Text)}</text>`;
    if (!isOpt && alt.guard2 && fyMid > fy1) {
      s += `<line x1="${fx}" y1="${fyMid}" x2="${fx2}" y2="${fyMid}" stroke="${INK}" stroke-width="1.25"/>`;
      const g2Text = `[${alt.guard2}]`;
      const gw2 = Math.min(fx2 - fx - 24, Math.max(110, g2Text.length * 6.5 + 18));
      s += `<rect x="${fx + 10}" y="${fyMid + 4}" width="${gw2}" height="18" fill="${BG}"/>`;
      s += `<text x="${fx + 15}" y="${fyMid + 13.5}" dominant-baseline="middle" font-size="11.2" font-weight="700" fill="${INK}">${esc(g2Text)}</text>`;
    }
  });

  // Messages (all solid #1E293B; filled arrow for calls, open-V arrow for replies)
  messages.forEach((m, idx) => {
    const y = rowY[idx];
    const x1 = centers[m.from];
    const x2 = centers[m.to];
    const marker = m.ret ? 'marker-end="url(#umOpenArrow)"' : 'marker-end="url(#umSolidArrow)"';
    const sw = m.ret ? '1.15' : '1.45';
    const cleanText = String(m.text).replace(/^(\d+:\s*)\[(?:IN|OUT)\]\s*/i, '$1');
    if (m.from === m.to) {
      s += `<path d="M ${x1 + 6} ${y - 6} L ${x1 + 48} ${y - 6} L ${x1 + 48} ${y + 13} L ${x1 + 7} ${y + 13}" fill="none" stroke="${INK}" stroke-width="${sw}" ${marker}/>`;
      const lw = Math.max(90, cleanText.length * 6.2 + 12);
      s += `<rect x="${x1 + 52}" y="${y - 5}" width="${lw}" height="17" fill="${BG}"/>`;
      s += `<text x="${x1 + 56}" y="${y + 4}" dominant-baseline="middle" font-size="11.2" font-weight="${m.ret ? '400' : '600'}" fill="${INK}">${esc(cleanText)}</text>`;
    } else {
      const startX = x2 > x1 ? x1 + 6 : x1 - 6;
      const endX = x2 > x1 ? x2 - 7 : x2 + 7;
      s += `<line x1="${startX}" y1="${y}" x2="${endX}" y2="${y}" stroke="${INK}" stroke-width="${sw}" ${marker}/>`;
      const tx = (x1 + x2) / 2;
      const lw = Math.min(Math.max(82, cleanText.length * 6.1 + 14), W - 84);
      s += `<rect x="${tx - lw / 2}" y="${y - 19}" width="${lw}" height="16" fill="${BG}"/>`;
      s += `<text x="${tx}" y="${y - 10.5}" text-anchor="middle" dominant-baseline="middle" font-size="11.2" font-weight="${m.ret ? '400' : '600'}" fill="${INK}">${esc(cleanText)}</text>`;
    }
  });

  return wrapSvgClean(W, H, s);
}

// ============================================================================
// 2. UML 2.5 MONOCHROME SWIMLANE ACTIVITY DIAGRAM (NO BCE entity circles, NO dashed lines)
// ============================================================================
function actStart(cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="10.5" fill="${INK}"/>`;
}
function actEnd(cx, cy) {
  return `<g>
    <circle cx="${cx}" cy="${cy}" r="13" fill="${BG}" stroke="${INK}" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="7.2" fill="${INK}"/>
  </g>`;
}
function actBox(cx, cy, w, h, lines, fontSize = 12.6) {
  const arr = Array.isArray(lines) ? lines : String(lines).split('\n');
  const lineH = fontSize + 4.5;
  const startY = cy - ((arr.length - 1) * lineH) / 2 + 0.5;
  return `<g>
    <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="12" ry="12" fill="${BG}" stroke="${INK}" stroke-width="1.65"/>
    ${arr.map((ln, i) => `<text x="${cx}" y="${startY + i * lineH}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize}" font-weight="600" fill="${INK}">${esc(ln)}</text>`).join('')}
  </g>`;
}
function actDiamond(cx, cy, rx = 28, ry = 22, qLines = [], qPos = 'top', qOffset = 0) {
  const arr = Array.isArray(qLines) ? qLines : (qLines ? String(qLines).split('\n') : []);
  let qSvg = '';
  if (arr.length) {
    const lh = 15;
    if (qPos === 'top') {
      const sy = cy - ry - 10 - (arr.length - 1) * lh;
      const bw = Math.max(...arr.map((l) => l.length)) * 6.8 + 12;
      qSvg = `<rect x="${cx + qOffset - bw / 2}" y="${sy - 11}" width="${bw}" height="${arr.length * lh + 4}" fill="${BG}"/>`
        + arr.map((ln, i) => `<text x="${cx + qOffset}" y="${sy + i * lh}" text-anchor="middle" font-size="11.6" font-weight="700" fill="${INK}">${esc(ln)}</text>`).join('');
    } else if (qPos === 'right') {
      const sy = cy - ((arr.length - 1) * lh) / 2;
      const bw = Math.max(...arr.map((l) => l.length)) * 6.8 + 10;
      qSvg = `<rect x="${cx + rx + 6}" y="${sy - 9}" width="${bw}" height="${arr.length * lh + 4}" fill="${BG}"/>`
        + arr.map((ln, i) => `<text x="${cx + rx + 10}" y="${sy + i * lh}" text-anchor="start" dominant-baseline="middle" font-size="11.6" font-weight="700" fill="${INK}">${esc(ln)}</text>`).join('');
    } else if (qPos === 'left') {
      const sy = cy - ((arr.length - 1) * lh) / 2;
      const bw = Math.max(...arr.map((l) => l.length)) * 6.8 + 10;
      qSvg = `<rect x="${cx - rx - 6 - bw}" y="${sy - 9}" width="${bw}" height="${arr.length * lh + 4}" fill="${BG}"/>`
        + arr.map((ln, i) => `<text x="${cx - rx - 10}" y="${sy + i * lh}" text-anchor="end" dominant-baseline="middle" font-size="11.6" font-weight="700" fill="${INK}">${esc(ln)}</text>`).join('');
    }
  }
  return `<g>
    <polygon points="${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}" fill="${BG}" stroke="${INK}" stroke-width="1.65"/>
    ${qSvg}
  </g>`;
}
function actGuard(x, y, text, anchor = 'middle') {
  const w = Math.max(36, text.length * 6.7 + 10);
  const bx = anchor === 'middle' ? x - w / 2 : (anchor === 'start' ? x - 4 : x - w + 4);
  return `<g>
    <rect x="${bx}" y="${y - 9}" width="${w}" height="18" fill="${BG}"/>
    <text x="${x}" y="${y + 0.5}" text-anchor="${anchor}" dominant-baseline="middle" font-size="11.5" font-weight="700" fill="${INK}">${esc(text)}</text>
  </g>`;
}
function orthoArrow(pts) {
  const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.55" stroke-linejoin="round" marker-end="url(#umSolidArrow)"/>`;
}

function buildUnifiedActivityShell(lanes, height, inner) {
  const hdrH = 48;
  const totalW = lanes.reduce((s, l) => s + l.w, 0);
  let x = 0;
  let chrome = '';
  lanes.forEach((l, i) => {
    chrome += `<rect x="${x}" y="0" width="${l.w}" height="${hdrH}" fill="${HDR_FILL}"/>`;
    chrome += `<text x="${x + l.w / 2}" y="${hdrH / 2 + 1}" text-anchor="middle" dominant-baseline="middle" font-size="14.6" font-weight="700" fill="${INK}">${esc(l.title)}</text>`;
    if (i > 0) {
      chrome += `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${INK}" stroke-width="1.5"/>`;
    }
    x += l.w;
  });
  chrome += `<line x1="0" y1="${hdrH}" x2="${totalW}" y2="${hdrH}" stroke="${INK}" stroke-width="1.6"/>`;
  chrome += `<rect x="1" y="1" width="${totalW - 2}" height="${height - 2}" fill="none" stroke="${INK}" stroke-width="1.9"/>`;
  return wrapSvgClean(totalW, height, chrome + inner);
}

// ============================================================================
// BUILD ALL DIAGRAMS
// ============================================================================
export function buildNewStyleDiagrams() {
  const D = {};

  // --- HÌNH 1.1: CƠ CẤU TỔ CHỨC VẬN HÀNH NHÀ TRỌ X (Monochrome, solid) ---
  D['Hinh_1_1_CoCauToChuc'] = wrapSvgClean(1120, 460, `
    <rect x="20" y="20" width="1080" height="420" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.6"/>
    <text x="560" y="54" text-anchor="middle" font-size="18.5" font-weight="700" fill="${INK}">CƠ CẤU TỔ CHỨC VẬN HÀNH NHÀ TRỌ X</text>
    <text x="560" y="76" text-anchor="middle" font-size="12.6" fill="${INK}">4 tầng · 26 phòng (Tầng 1: P101–P106 · Tầng 2: P201–P207 · Tầng 3: P301–P307 · Tầng 4: P401–P406)</text>

    <line x1="560" y1="226" x2="560" y2="262" stroke="${INK}" stroke-width="1.9"/>
    <line x1="295" y1="262" x2="825" y2="262" stroke="${INK}" stroke-width="1.9"/>
    <line x1="295" y1="262" x2="295" y2="292" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <line x1="825" y1="262" x2="825" y2="292" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>

    <rect x="220" y="96" width="680" height="130" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="220" y="96" width="680" height="34" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="560" y="114" text-anchor="middle" dominant-baseline="middle" font-size="15.0" font-weight="700" fill="${INK}">CHỦ TRỌ</text>
    <text x="560" y="150" text-anchor="middle" font-size="13.0" fill="${INK}">• Ký, đóng dấu, gia hạn và thanh lý hợp đồng; theo dõi hạn hợp đồng đã ký</text>
    <text x="560" y="174" text-anchor="middle" font-size="13.0" fill="${INK}">• Quản lý danh mục 26 phòng, bảng giá dịch vụ, tài khoản và phân quyền nhân sự</text>
    <text x="560" y="198" text-anchor="middle" font-size="13.0" fill="${INK}">• Duyệt chi phí bảo trì, trả lương nhân viên và theo dõi báo cáo lợi nhuận ròng</text>

    <rect x="52" y="294" width="486" height="122" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="52" y="294" width="486" height="32" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="295" y="311" text-anchor="middle" dominant-baseline="middle" font-size="14.5" font-weight="700" fill="${INK}">QUẢN LÝ (4 NHÂN SỰ PHỤ TRÁCH TẦNG 1–4)</text>
    <text x="295" y="346" text-anchor="middle" font-size="12.6" fill="${INK}">• Tiếp khách xem phòng, chuyển hồ sơ hợp đồng sang Chủ trọ ký</text>
    <text x="295" y="370" text-anchor="middle" font-size="12.6" fill="${INK}">• Chốt điện nước, đối soát thu tiền, nhắc nợ và ghi sổ Thu–Chi</text>
    <text x="295" y="394" text-anchor="middle" font-size="12.6" fill="${INK}">• Tiếp nhận sự cố, điều phối Kỹ thuật viên và dọn phòng sau trả</text>

    <rect x="582" y="294" width="486" height="122" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="582" y="294" width="486" height="32" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="825" y="311" text-anchor="middle" dominant-baseline="middle" font-size="14.5" font-weight="700" fill="${INK}">KỸ THUẬT VIÊN (2 NHÂN SỰ BẢO TRÌ)</text>
    <text x="825" y="346" text-anchor="middle" font-size="12.6" fill="${INK}">• Nhận phiếu bảo trì được Quản lý phân công</text>
    <text x="825" y="370" text-anchor="middle" font-size="12.6" fill="${INK}">• Khảo sát thực tế tại phòng và lập báo giá vật tư khi cần</text>
    <text x="825" y="394" text-anchor="middle" font-size="12.6" fill="${INK}">• Sửa chữa và gửi ảnh hoàn thành để Quản lý duyệt nghiệm thu</text>
  `);

  // --- HÌNH 2.1: SƠ ĐỒ USE-CASE NGHIỆP VỤ (COMPLETELY NEW LAYOUT) ---
  // Single central vertical column of 6 Business Use Cases
  // External actors on LEFT; Internal workers on RIGHT with Ban quản lý generalization tree
  // ZERO crossings, ZERO dashed lines, 1 single color #1E293B, ZERO legends
  const bucRows = [
    [140, 'Yêu cầu bảo trì, báo giá và nghiệm thu'],
    [238, 'Đăng ký xem và thuê phòng'],
    [336, 'Gia hạn, trả phòng và thanh lý hợp đồng'],
    [434, 'Thanh toán và đối soát công nợ'],
    [532, 'Chốt điện nước và lập hóa đơn'],
    [630, 'Quản trị vận hành, phân quyền và thống kê'],
  ];
  const bucCx = 620, bucRx = 225, bucRy = 34;
  const bucLeftX = bucCx - bucRx;   // 395
  const bucRightX = bucCx + bucRx;  // 845

  D['Hinh_2_1_UC_Nghiep_Vu'] = wrapSvgClean(1440, 748, `
    <!-- Solid Organization Boundary -->
    <rect x="340" y="34" width="560" height="676" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="340" y="34" width="560" height="44" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="620" y="57" text-anchor="middle" dominant-baseline="middle" font-size="16.5" font-weight="700" fill="${INK}">Tổ chức: Nhà trọ X</text>

    <!-- Left Actors -->
    ${umActor(135, 270, 'Người thuê trọ')}
    ${umActor(135, 505, ['VietQR /', 'Ngân hàng'])}

    <!-- Right Actors (with Generalization to Ban quản lý) -->
    ${umActor(1085, 140, 'Kỹ thuật viên')}
    ${umActor(1085, 420, 'Ban quản lý')}
    ${umActor(1315, 315, 'Quản lý')}
    ${umActor(1315, 525, 'Chủ trọ')}

    <!-- Left Associations (straight solid lines, ZERO crossings) -->
    <line x1="162" y1="258" x2="${bucLeftX}" y2="${bucRows[0][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="162" y1="264" x2="${bucLeftX}" y2="${bucRows[1][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="162" y1="270" x2="${bucLeftX}" y2="${bucRows[2][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="162" y1="276" x2="${bucLeftX}" y2="${bucRows[3][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="162" y1="498" x2="${bucLeftX}" y2="${bucRows[3][0]}" stroke="${INK}" stroke-width="1.5"/>

    <!-- Right Associations (straight solid lines, ZERO crossings) -->
    <line x1="1055" y1="140" x2="${bucRightX}" y2="${bucRows[0][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="1055" y1="395" x2="${bucRightX}" y2="${bucRows[0][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="1055" y1="402" x2="${bucRightX}" y2="${bucRows[1][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="1055" y1="409" x2="${bucRightX}" y2="${bucRows[2][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="1055" y1="416" x2="${bucRightX}" y2="${bucRows[3][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="1055" y1="423" x2="${bucRightX}" y2="${bucRows[4][0]}" stroke="${INK}" stroke-width="1.5"/>
    <line x1="1055" y1="430" x2="${bucRightX}" y2="${bucRows[5][0]}" stroke="${INK}" stroke-width="1.5"/>

    <!-- Generalization: Quản lý, Chủ trọ -> Ban quản lý -->
    <path d="M 1285 315 L 1205 315 L 1205 420" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M 1285 525 L 1205 525 L 1205 420" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <line x1="1205" y1="420" x2="1122" y2="420" stroke="${INK}" stroke-width="1.6" marker-end="url(#umInherit)"/>

    <!-- 6 Business Use Cases (central column) -->
    ${bucRows.map(([y, txt]) => umUseCase(bucCx, y, bucRx, bucRy, txt, 13.0)).join('')}
  `);

  // --- HÌNH 2.2: ACTIVITY — ĐĂNG KÝ TÀI KHOẢN, XEM & THUÊ PHÒNG (UML 2.5 Monochrome Swimlane) ---
  D['Hinh_2_2_Activity_DangKyThuePhong'] = buildUnifiedActivityShell(
    [
      { title: 'Khách hàng', w: 390 },
      { title: 'Quản lý', w: 420 },
      { title: 'Chủ trọ', w: 420 },
    ],
    740,
    `
      ${actStart(195, 80)}
      ${orthoArrow([[195, 91], [195, 118]])}
      ${actBox(195, 146, 260, 56, ['Đăng ký tài khoản', 'kèm số CCCD và SĐT'])}

      ${orthoArrow([[195, 174], [195, 206]])}
      ${actBox(195, 234, 260, 56, ['Chọn phòng trống và', 'đặt lịch hẹn xem (giữ 48 giờ)'])}

      ${orthoArrow([[195, 262], [195, 300]])}
      ${actDiamond(195, 326, 28, 22, ['Quá hạn /', 'tự hủy?'], 'left')}

      <!-- [Có] -> Cancel & End -->
      ${orthoArrow([[195, 348], [195, 514]])}
      ${actGuard(156, 424, '[Có]', 'end')}
      ${actBox(195, 542, 250, 54, ['Hủy phiếu giữ chỗ và', 'mở lại phòng trống'])}
      ${orthoArrow([[195, 569], [195, 650]])}
      ${actEnd(195, 664)}

      <!-- [Không] -> Quản lý dẫn xem -->
      ${orthoArrow([[223, 326], [420, 326], [420, 262], [473, 262]])}
      ${actGuard(325, 314, '[Không]')}
      ${actBox(600, 262, 250, 56, ['Dẫn khách xem phòng', 'đúng tầng phụ trách'])}

      ${orthoArrow([[600, 290], [600, 356]])}
      ${actDiamond(600, 382, 28, 22, ['Khách chốt', 'phòng?'], 'right')}

      <!-- [Không chốt] -> Merge into Cancel -->
      ${orthoArrow([[572, 382], [356, 382], [356, 542], [322, 542]])}
      ${actGuard(470, 370, '[Không chốt]')}

      <!-- [Chốt phòng] -> Chuyển hồ sơ sang Chủ trọ -->
      ${orthoArrow([[600, 404], [600, 456]])}
      ${actGuard(648, 428, '[Chốt phòng]', 'start')}
      ${actBox(600, 486, 264, 58, ['Xác nhận chốt phòng và', 'chuyển hồ sơ sang Chủ trọ'])}

      ${orthoArrow([[732, 486], [1020, 486], [1020, 350]])}
      ${actBox(1020, 322, 256, 56, ['Kiểm tra hồ sơ CCCD,', 'tiền cọc và điều khoản HĐ'])}

      ${orthoArrow([[1020, 294], [1020, 240]])}
      ${actDiamond(1020, 214, 28, 22, ['Hồ sơ', 'hợp lệ?'], 'right')}

      <!-- [Từ chối] -> Clean bottom rail back to Cancel -->
      ${orthoArrow([[992, 214], [860, 214], [860, 608], [356, 608], [356, 562], [322, 562]])}
      ${actGuard(926, 202, '[Từ chối]')}

      <!-- [Duyệt ký] -> Ký đóng dấu & Kết thúc -->
      ${orthoArrow([[1020, 192], [1020, 152]])}
      ${actGuard(1062, 172, '[Duyệt]', 'start')}
      ${actBox(1020, 122, 262, 56, ['Ký, đóng dấu kích hoạt HĐ', 'và bàn giao phòng cho khách'])}
      ${orthoArrow([[1151, 122], [1186, 122], [1186, 664], [1034, 664]])}
      ${actEnd(1020, 664)}
    `
  );

  // --- HÌNH 2.3: ACTIVITY — CHỐT ĐIỆN NƯỚC & LẬP HÓA ĐƠN ---
  D['Hinh_2_3_Activity_ChotDienNuoc'] = buildUnifiedActivityShell(
    [
      { title: 'Quản lý / Chủ trọ', w: 420 },
      { title: 'Hệ thống', w: 440 },
      { title: 'Người thuê trọ', w: 360 },
    ],
    590,
    `
      ${actStart(210, 82)}
      ${orthoArrow([[210, 93], [210, 122]])}
      ${actBox(210, 150, 264, 56, ['Chọn phòng đang thuê và', 'chụp ảnh công tơ điện, nước'])}

      ${orthoArrow([[210, 178], [210, 224]])}
      ${actBox(210, 252, 264, 56, ['Nhập chỉ số điện, nước mới', 'cho kỳ hóa đơn tháng'])}

      ${orthoArrow([[342, 252], [510, 252]])}
      ${actBox(640, 252, 260, 56, ['Kiểm tra chỉ số mới ≥ cũ', 'và chưa trùng kỳ hóa đơn'])}

      ${orthoArrow([[640, 280], [640, 326]])}
      ${actDiamond(640, 352, 28, 22, ['Dữ liệu', 'hợp lệ?'], 'right')}

      <!-- [Không hợp lệ] -> Rollback & outer-left loopback to re-enter -->
      ${orthoArrow([[612, 352], [344, 352]])}
      ${actGuard(480, 340, '[Không hợp lệ]')}
      ${actBox(210, 352, 264, 56, ['Hoàn tác, xóa ảnh tạm và', 'yêu cầu kiểm tra lại đồng hồ'])}
      ${orthoArrow([[78, 352], [44, 352], [44, 252], [76, 252]])}

      <!-- [Hợp lệ] -> Calculate & issue invoice -->
      ${orthoArrow([[640, 374], [640, 418]])}
      ${actGuard(684, 396, '[Hợp lệ]', 'start')}
      ${actBox(640, 448, 288, 60, ['Tính tiền phòng, điện nước,', 'phí dịch vụ và phụ phí bảo trì'])}

      ${orthoArrow([[640, 478], [640, 506]])}
      ${actBox(640, 534, 264, 54, ['Phát hành hóa đơn tháng', 'và gửi thông báo cho khách'])}

      ${orthoArrow([[772, 534], [1040, 534], [1040, 384]])}
      ${actBox(1040, 352, 264, 62, ['Nhận thông báo, xem chi tiết', 'hóa đơn và ảnh công tơ'])}
      ${orthoArrow([[1040, 321], [1040, 232]])}
      ${actEnd(1040, 218)}
    `
  );

  // --- HÌNH 2.4: ACTIVITY — THANH TOÁN & ĐỐI SOÁT (1 connected flow, ZERO crossings) ---
  D['Hinh_2_4_Activity_ThanhToan'] = buildUnifiedActivityShell(
    [
      { title: 'Người thuê trọ', w: 330 },
      { title: 'VietQR / Ngân hàng', w: 290 },
      { title: 'Quản lý', w: 340 },
      { title: 'Chủ trọ', w: 290 },
    ],
    760,
    `
      ${actStart(165, 80)}
      ${orthoArrow([[165, 91], [165, 118]])}
      ${actBox(165, 146, 224, 56, ['Mở hóa đơn tháng', 'cần thanh toán'])}

      ${orthoArrow([[165, 174], [165, 206]])}
      ${actDiamond(165, 232, 28, 22, ['Quá hạn /', 'sai số liệu?'], 'left')}

      <!-- Top band: [Quá hạn / Sai] -> Quản lý remind -> Chủ trọ void? -->
      ${orthoArrow([[193, 232], [678, 232]])}
      ${actGuard(435, 220, '[Quá hạn hoặc sai số liệu]')}
      ${actBox(790, 232, 222, 56, ['Đánh dấu quá hạn và', 'gửi nhắc đóng tiền'])}

      ${orthoArrow([[901, 232], [1076, 232]])}
      ${actDiamond(1105, 232, 28, 22, ['Hóa đơn', 'lập sai?'], 'top')}
      ${orthoArrow([[1105, 254], [1105, 310]])}
      ${actGuard(1136, 280, '[Có]', 'start')}
      ${actBox(1105, 338, 224, 56, ['Hủy hóa đơn lập sai', 'và lưu nhật ký kiểm toán'])}
      ${orthoArrow([[1105, 366], [1105, 434]])}
      ${actEnd(1105, 448)}
      ${orthoArrow([[1133, 232], [1230, 232], [1230, 448], [1120, 448]])}
      ${actGuard(1182, 220, '[Không]')}

      <!-- Main payment path: [Thanh toán] -->
      ${orthoArrow([[165, 254], [165, 304]])}
      ${actGuard(120, 278, '[Đóng tiền]', 'end')}
      ${actDiamond(165, 330, 28, 22, ['Hình thức', 'thanh toán?'], 'left')}

      <!-- Online VietQR -->
      ${orthoArrow([[193, 330], [475, 330], [475, 362]])}
      ${actGuard(320, 318, '[Chuyển khoản VietQR]')}
      ${actBox(475, 392, 228, 60, ['Hiển thị mã VietQR động,', 'xác nhận giao dịch chuyển khoản'])}
      ${orthoArrow([[361, 392], [298, 392], [298, 466], [279, 466]])}
      ${actBox(165, 466, 226, 56, ['Tải ảnh biên lai chuyển khoản', 'chờ Quản lý đối soát'])}
      ${orthoArrow([[278, 466], [656, 466]])}

      <!-- Tiền mặt -->
      ${orthoArrow([[165, 352], [165, 412], [32, 412], [32, 554], [51, 554]])}
      ${actGuard(106, 400, '[Tiền mặt]')}
      ${actBox(165, 554, 224, 52, ['Nộp tiền mặt trực tiếp', 'cho Quản lý tầng'])}
      ${orthoArrow([[277, 554], [650, 554], [650, 482], [676, 482]])}

      <!-- Quản lý đối soát -->
      ${actBox(790, 468, 226, 60, ['Đối chiếu biên lai VietQR', 'hoặc tiền mặt thực nhận'])}
      ${orthoArrow([[790, 498], [790, 540]])}
      ${actDiamond(790, 566, 28, 22, ['Đủ tiền và', 'khớp GD?'], 'right')}

      <!-- [Chưa khớp] -->
      ${orthoArrow([[762, 566], [640, 566], [640, 646], [280, 646]])}
      ${actGuard(500, 634, '[Chưa khớp / thiếu tiền]')}
      ${actBox(165, 646, 226, 56, ['Nhận thông báo từ chối', 'để nộp lại thanh toán'])}
      ${orthoArrow([[165, 674], [165, 706]])}
      ${actEnd(165, 720)}

      <!-- [Đủ tiền] -->
      ${orthoArrow([[790, 588], [790, 622]])}
      ${actGuard(834, 604, '[Đủ tiền]', 'start')}
      ${actBox(790, 650, 240, 56, ['Xác nhận đã thu, gạch nợ', 'và ghi vào sổ Thu–Chi'])}
      ${orthoArrow([[790, 678], [790, 708]])}
      ${actEnd(790, 722)}
    `
  );

  // --- HÌNH 2.5: ACTIVITY — BẢO TRÌ, BÁO GIÁ & NGHIỆM THU ---
  D['Hinh_2_5_Activity_BaoTri'] = buildUnifiedActivityShell(
    [
      { title: 'Người thuê trọ', w: 280 },
      { title: 'Quản lý', w: 320 },
      { title: 'Kỹ thuật viên', w: 330 },
      { title: 'Chủ trọ', w: 320 },
    ],
    690,
    `
      ${actStart(140, 82)}
      ${orthoArrow([[140, 93], [140, 122]])}
      ${actBox(140, 152, 222, 58, ['Báo hỏng thiết bị kèm', 'ảnh hiện trường'])}

      ${orthoArrow([[251, 152], [326, 152]])}
      ${actBox(440, 152, 226, 58, ['Tiếp nhận sự cố và', 'phân công Kỹ thuật viên'])}

      ${orthoArrow([[553, 152], [652, 152]])}
      ${actBox(765, 152, 224, 58, ['Khảo sát thực tế', 'tại phòng'])}

      ${orthoArrow([[765, 181], [765, 232]])}
      ${actDiamond(765, 258, 28, 22, ['Cần thay', 'vật tư?'], 'left')}

      <!-- [Không] -> Repair directly -->
      ${orthoArrow([[765, 280], [765, 424]])}
      ${actGuard(720, 350, '[Không]', 'end')}

      <!-- [Có] -> Quote -> Landlord approves -->
      ${orthoArrow([[793, 258], [912, 258], [912, 152], [974, 152]])}
      ${actGuard(852, 246, '[Có]')}
      ${actBox(1090, 152, 230, 58, ['Xem báo giá vật tư', 'và chọn bên chịu phí'])}

      ${orthoArrow([[1090, 181], [1090, 232]])}
      ${actDiamond(1090, 258, 28, 22, ['Duyệt', 'báo giá?'], 'right')}

      <!-- [Từ chối] -> Close ticket -->
      ${orthoArrow([[1090, 280], [1090, 428]])}
      ${actGuard(1134, 352, '[Từ chối]', 'start')}
      ${actBox(1090, 456, 218, 54, ['Từ chối báo giá và', 'đóng phiếu bảo trì'])}
      ${orthoArrow([[1090, 483], [1090, 566]])}
      ${actEnd(1090, 580)}

      <!-- [Duyệt] -> Back to Repair -->
      ${orthoArrow([[1062, 258], [954, 258], [954, 454], [880, 454]])}
      ${actGuard(1008, 246, '[Duyệt]')}

      <!-- Repair & Upload completion photo -->
      ${actBox(765, 454, 228, 58, ['Sửa chữa và tải ảnh', 'hoàn thành công việc'])}

      ${orthoArrow([[651, 454], [555, 454]])}
      ${actBox(440, 454, 228, 58, ['Kiểm tra ảnh và duyệt', 'kết quả sửa chữa'])}

      ${orthoArrow([[440, 483], [440, 534]])}
      ${actDiamond(440, 560, 28, 22, ['Đạt yêu', 'cầu?'], 'left')}

      <!-- [Chưa đạt] -> Return to Repair -->
      ${orthoArrow([[468, 560], [765, 560], [765, 485]])}
      ${actGuard(612, 548, '[Chưa đạt]')}

      <!-- [Đạt] -> Tenant confirms -->
      ${orthoArrow([[412, 560], [252, 560]])}
      ${actGuard(332, 548, '[Đạt]')}
      ${actBox(140, 560, 222, 58, ['Xác nhận nghiệm thu và', 'hoàn tất quyết toán chi phí'])}
      ${orthoArrow([[140, 589], [140, 626]])}
      ${actEnd(140, 640)}
    `
  );

  // --- HÌNH 2.6: ACTIVITY — HỒ SƠ HỢP ĐỒNG, GIA HẠN & THANH LÝ ---
  D['Hinh_2_6_Activity_TraPhong'] = buildUnifiedActivityShell(
    [
      { title: 'Người thuê trọ', w: 340 },
      { title: 'Chủ trọ', w: 510 },
      { title: 'Quản lý', w: 360 },
    ],
    650,
    `
      ${actStart(170, 82)}
      ${orthoArrow([[170, 93], [170, 122]])}
      ${actBox(170, 152, 240, 58, ['Gửi yêu cầu gia hạn', 'hoặc báo trả phòng'])}

      ${orthoArrow([[290, 152], [468, 152]])}
      ${actBox(595, 152, 252, 58, ['Xem hồ sơ hợp đồng đã ký', 'và số ngày còn lại đến hạn'])}

      ${orthoArrow([[595, 181], [595, 228]])}
      ${actDiamond(595, 254, 28, 22, ['Loại', 'yêu cầu?'], 'left')}

      <!-- [Gia hạn] -->
      ${orthoArrow([[623, 254], [730, 254], [730, 326]])}
      ${actGuard(680, 242, '[Gia hạn]')}
      ${actBox(730, 356, 210, 58, ['Duyệt cập nhật ngày', 'kết thúc hợp đồng mới'])}
      ${orthoArrow([[730, 385], [730, 444]])}
      ${actEnd(730, 458)}

      <!-- [Trả phòng] -->
      ${orthoArrow([[595, 276], [595, 300], [472, 300], [472, 344]])}
      ${actGuard(526, 288, '[Trả phòng]')}
      ${actBox(472, 374, 232, 58, ['Kiểm tra không còn hóa đơn', 'đang chờ đối soát'])}

      ${orthoArrow([[472, 403], [472, 452]])}
      ${actBox(472, 484, 248, 62, ['Kiểm kê tài sản, khấu trừ', 'công nợ và phí hư hại vào cọc'])}

      ${orthoArrow([[472, 515], [472, 548]])}
      ${actBox(472, 578, 248, 54, ['Thanh lý hợp đồng và chuyển', 'phòng sang đang chuẩn bị'])}

      ${orthoArrow([[596, 578], [1030, 578], [1030, 420]])}
      ${actBox(1030, 388, 244, 62, ['Vệ sinh phòng đúng tầng,', 'chụp ảnh và mở lại phòng trống'])}
      ${orthoArrow([[1030, 357], [1030, 178]])}
      ${actEnd(1030, 164)}
    `
  );

  // --- HÌNH 2.7: ACTIVITY — QUẢN TRỊ VẬN HÀNH, PHÂN QUYỀN & SỔ THU–CHI ---
  D['Hinh_2_7_Activity_QuanTriVanHanh'] = buildUnifiedActivityShell(
    [
      { title: 'Chủ trọ', w: 580 },
      { title: 'Quản lý', w: 560 },
    ],
    600,
    `
      ${actStart(290, 82)}
      ${orthoArrow([[290, 93], [290, 122]])}
      ${actBox(290, 152, 290, 58, ['Quản lý 26 phòng, bảng giá dịch vụ', 'và cấp quyền chi tiết nhân viên'])}

      ${orthoArrow([[290, 181], [290, 224]])}
      ${actBox(290, 254, 290, 58, ['Giao công việc vận hành', 'theo tầng cho Quản lý'])}

      ${orthoArrow([[435, 254], [712, 254]])}
      ${actBox(860, 254, 294, 58, ['Thực hiện công việc tầng', 'và cập nhật tiến độ'])}

      ${orthoArrow([[860, 283], [860, 326]])}
      ${actBox(860, 356, 294, 58, ['Ghi nhận khoản Thu – Chi', 'vận hành vào sổ Thu–Chi'])}

      ${orthoArrow([[713, 356], [437, 356]])}
      ${actBox(290, 356, 290, 58, ['Tính và thanh toán lương', 'hàng tháng cho nhân viên'])}

      ${orthoArrow([[290, 385], [290, 428]])}
      ${actBox(290, 458, 304, 60, ['Theo dõi thống kê tiền bạc,', 'lợi nhuận ròng và cảnh báo quá 48 giờ'])}

      ${orthoArrow([[290, 488], [290, 534]])}
      ${actEnd(290, 548)}
    `
  );

  // --- HÌNH 2.14: SƠ ĐỒ USE-CASE HỆ THỐNG (COMPLETELY NEW LAYOUT) ---
  // Top abstract actor Người dùng -> UC02; outer-left/right generalization rails
  // Single central vertical column of 15 Use Cases; ZERO crossings, ZERO dashed lines, 1 color #1E293B
  const sysUcs = [
    ['UC02', 'Đăng ký và xác thực tài khoản'],
    ['UC01', 'Tìm kiếm phòng và đặt lịch xem'],
    ['UC04', 'Xem hợp đồng và gửi yêu cầu gia hạn, trả phòng'],
    ['UC09', 'Tạo phiếu bảo trì và xác nhận nghiệm thu'],
    ['UC07', 'Xem hóa đơn và thanh toán'],
    ['UC03', 'Tiếp khách, chuyển hồ sơ và ký hợp đồng'],
    ['UC05', 'Theo dõi hạn HĐ, gia hạn, thanh lý và dọn phòng'],
    ['UC06', 'Chốt chỉ số điện nước và phát hành hóa đơn'],
    ['UC08', 'Đối soát thanh toán, sổ Thu–Chi và hủy hóa đơn'],
    ['UC14', 'Giao công việc vận hành và cập nhật tiến độ'],
    ['UC10', 'Tiếp nhận, điều phối KTV và duyệt sửa chữa'],
    ['UC12', 'Phê duyệt chi phí và bên chịu phí bảo trì'],
    ['UC13', 'Quản lý phòng, giá, tài khoản, phân quyền và lương'],
    ['UC15', 'Thống kê tài chính, việc cần làm và tra cứu'],
    ['UC11', 'Khảo sát, lập báo giá vật tư và sửa chữa'],
  ];
  const sCx = 810, sRx = 300, sRy = 22;
  const sLeftX = sCx - sRx;   // 510
  const sRightX = sCx + sRx;  // 1110
  const rowY = (i) => 212 + i * 56;

  D['Hinh_2_14_UC_He_Thong'] = wrapSvgClean(1620, 1068, `
    <!-- Solid System Boundary -->
    <rect x="430" y="132" width="760" height="908" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="430" y="132" width="760" height="40" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="452" y="153" dominant-baseline="middle" font-size="15.2" font-weight="700" fill="${INK}">Hệ thống Quản lý Phòng trọ X</text>

    <!-- Abstract Base Actor at Top Center -->
    ${umActor(810, 52, 'Người dùng')}
    <line x1="810" y1="114" x2="810" y2="${rowY(0) - sRy}" stroke="${INK}" stroke-width="1.6"/>

    <!-- Left Actors -->
    ${umActor(215, 362, 'Người thuê trọ')}
    ${umActor(215, 696, 'Quản lý')}

    <!-- Right Actors -->
    ${umActor(1395, 436, ['VietQR /', 'Ngân hàng'])}
    ${umActor(1395, 690, 'Chủ trọ')}
    ${umActor(1395, 964, 'Kỹ thuật viên')}

    <!-- Generalization Rails (outer edges, ZERO crossings with associations) -->
    <path d="M 186 355 L 46 355 L 46 48 L 778 48" fill="none" stroke="${INK}" stroke-width="1.5" marker-end="url(#umInherit)"/>
    <path d="M 186 689 L 46 689 L 46 355" fill="none" stroke="${INK}" stroke-width="1.5"/>

    <path d="M 1424 683 L 1574 683 L 1574 48 L 842 48" fill="none" stroke="${INK}" stroke-width="1.5" marker-end="url(#umInherit)"/>
    <path d="M 1424 957 L 1574 957 L 1574 683" fill="none" stroke="${INK}" stroke-width="1.5"/>

    <!-- Left Associations: Người thuê trọ -> i=1..5 (ZERO crossings) -->
    ${[1, 2, 3, 4, 5].map((i) => `<line x1="244" y1="358" x2="${sLeftX}" y2="${rowY(i)}" stroke="${INK}" stroke-width="1.4"/>`).join('')}

    <!-- Left Associations: Quản lý -> i=5..10, 13 (ZERO crossings) -->
    ${[5, 6, 7, 8, 9, 10, 13].map((i) => `<line x1="244" y1="692" x2="${sLeftX}" y2="${rowY(i)}" stroke="${INK}" stroke-width="1.4"/>`).join('')}

    <!-- Right Association: VietQR / Ngân hàng -> i=4 (UC07) -->
    <line x1="1364" y1="436" x2="${sRightX}" y2="${rowY(4)}" stroke="${INK}" stroke-width="1.4"/>

    <!-- Right Associations: Chủ trọ -> i=5..9, 11..13 (ZERO crossings) -->
    ${[5, 6, 7, 8, 9, 11, 12, 13].map((i) => `<line x1="1364" y1="686" x2="${sRightX}" y2="${rowY(i)}" stroke="${INK}" stroke-width="1.4"/>`).join('')}

    <!-- Right Associations: Kỹ thuật viên -> i=13, 14 (ZERO crossings) -->
    ${[13, 14].map((i) => `<line x1="1364" y1="960" x2="${sRightX}" y2="${rowY(i)}" stroke="${INK}" stroke-width="1.4"/>`).join('')}

    <!-- 15 System Use Cases (central column) -->
    ${sysUcs.map(([code, txt], i) => umUseCase(sCx, rowY(i), sRx, sRy, `${code}: ${txt}`, 12.2)).join('')}
  `);

  // --- HÌNH 4.1: KIẾN TRÚC TỔNG THỂ HỆ THỐNG (Monochrome, solid, accurate counts) ---
  D['Hinh_4_1_KienTruc_HeThong'] = wrapSvgClean(1340, 520, `
    <rect x="24" y="24" width="290" height="472" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="24" y="24" width="290" height="40" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="169" y="45" text-anchor="middle" dominant-baseline="middle" font-size="14.5" font-weight="700" fill="${INK}">Tầng Trình diễn (2 Website)</text>

    <rect x="44" y="84" width="250" height="114" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="169" y="110" text-anchor="middle" font-size="13.2" font-weight="700" fill="${INK}">Web 1: Khách hàng (:8080)</text>
    <text x="169" y="134" text-anchor="middle" font-size="11.6" fill="${INK}">Xem 26 phòng (phongtro123.com)</text>
    <text x="169" y="154" text-anchor="middle" font-size="11.6" fill="${INK}">Đăng ký bắt buộc CCCD</text>
    <text x="169" y="174" text-anchor="middle" font-size="11.0" font-weight="600" fill="${INK}">Token: ptx_customer_token</text>

    <rect x="44" y="218" width="250" height="138" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="169" y="244" text-anchor="middle" font-size="13.2" font-weight="700" fill="${INK}">Web 2: Nội bộ (:8081)</text>
    <text x="169" y="268" text-anchor="middle" font-size="11.6" fill="${INK}">Chủ trọ: Ký HĐ, Lãi ròng,</text>
    <text x="169" y="286" text-anchor="middle" font-size="11.6" fill="${INK}">Hồ sơ hết hạn, Cấp quyền NV</text>
    <text x="169" y="308" text-anchor="middle" font-size="11.6" fill="${INK}">Quản lý: Thu–Chi, Chuyển HĐ, KTV</text>
    <text x="169" y="330" text-anchor="middle" font-size="11.0" font-weight="600" fill="${INK}">Token: ptx_admin_token</text>

    <rect x="44" y="376" width="250" height="94" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="169" y="402" text-anchor="middle" font-size="12.6" font-weight="700" fill="${INK}">Dịch vụ ngoài</text>
    <text x="169" y="426" text-anchor="middle" font-size="11.6" fill="${INK}">VietQR / Ngân hàng (Thanh toán)</text>
    <text x="169" y="446" text-anchor="middle" font-size="11.6" fill="${INK}">phongtro123.com (26 ảnh phòng)</text>

    <rect x="372" y="24" width="470" height="472" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="372" y="24" width="470" height="40" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="607" y="45" text-anchor="middle" dominant-baseline="middle" font-size="14.5" font-weight="700" fill="${INK}">Backend API (Node.js 24 / Express)</text>

    <rect x="394" y="84" width="426" height="86" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="607" y="110" text-anchor="middle" font-size="13.0" font-weight="700" fill="${INK}">Bảo mật và Phân quyền</text>
    <text x="607" y="132" text-anchor="middle" font-size="11.4" fill="${INK}">Chặn chéo cổng (403 WRONG_PORTAL) · JWT 8h · bcrypt</text>
    <text x="607" y="152" text-anchor="middle" font-size="11.4" fill="${INK}">RBAC + requirePermission() JSONB + Cô lập tầng</text>

    <rect x="394" y="188" width="426" height="122" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="607" y="214" text-anchor="middle" font-size="13.0" font-weight="700" fill="${INK}">Tầng Nghiệp vụ (7 Services)</text>
    <text x="607" y="238" text-anchor="middle" font-size="11.6" fill="${INK}">AuthService · BookingService · ContractService</text>
    <text x="607" y="260" text-anchor="middle" font-size="11.6" fill="${INK}">BillingService · CashflowService · MaintenanceService</text>
    <text x="607" y="282" text-anchor="middle" font-size="11.6" fill="${INK}">DashboardService (Thống kê lãi ròng &amp; tra cứu 3 kho)</text>
    <text x="607" y="300" text-anchor="middle" font-size="10.8" font-weight="600" fill="${INK}">Lỗi giao dịch PG → ROLLBACK + MinIO removeObject()</text>

    <rect x="394" y="328" width="426" height="142" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="607" y="354" text-anchor="middle" font-size="12.6" font-weight="700" fill="${INK}">Tầng Truy cập Dữ liệu (13 PG + 4 Mongo + MinIO)</text>
    <text x="607" y="378" text-anchor="middle" font-size="10.4" fill="${INK}">UserDB · RoomDB · ServicePriceDB · BookingDB · ContractDB</text>
    <text x="607" y="398" text-anchor="middle" font-size="10.4" fill="${INK}">UtilityReadingDB · InvoiceDB · PaymentDB · CashflowDB</text>
    <text x="607" y="418" text-anchor="middle" font-size="10.4" fill="${INK}">MaintenanceTicketDB · StaffTaskDB · StaffSalaryDB</text>
    <text x="607" y="440" text-anchor="middle" font-size="10.0" fill="${INK}">AuditLog · TicketTimeline · Inspection · Notification (MongoDB)</text>
    <text x="607" y="458" text-anchor="middle" font-size="10.0" font-weight="600" fill="${INK}">MinIOStorage · magic bytes ≤ 5MB · HMAC-SHA256 (600s)</text>

    <rect x="900" y="24" width="414" height="142" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="900" y="24" width="414" height="36" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="1107" y="43" text-anchor="middle" dominant-baseline="middle" font-size="14.2" font-weight="700" fill="${INK}">PostgreSQL 16 (Cổng 5433)</text>
    <text x="1107" y="84" text-anchor="middle" font-size="12.2" fill="${INK}">13 bảng 3NF ACID (gồm cashflow_entries)</text>
    <text x="1107" y="108" text-anchor="middle" font-size="12.0" fill="${INK}">users.permissions JSONB · rooms.image_source_url</text>
    <text x="1107" y="132" text-anchor="middle" font-size="11.8" fill="${INK}">Trigger bất biến &amp; khóa role · CCCD AES-256-GCM</text>

    <rect x="900" y="188" width="414" height="142" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="900" y="188" width="414" height="36" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="1107" y="207" text-anchor="middle" dominant-baseline="middle" font-size="14.2" font-weight="700" fill="${INK}">MongoDB 7 (--auth, Cổng 27018)</text>
    <text x="1107" y="248" text-anchor="middle" font-size="12.2" fill="${INK}">audit_logs (chỉ insertOne)</text>
    <text x="1107" y="272" text-anchor="middle" font-size="12.2" fill="${INK}">ticket_timelines (Text Index “R32”)</text>
    <text x="1107" y="296" text-anchor="middle" font-size="12.2" fill="${INK}">room_inspections · notifications</text>

    <rect x="900" y="352" width="414" height="142" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="900" y="352" width="414" height="36" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.8"/>
    <text x="1107" y="371" text-anchor="middle" dominant-baseline="middle" font-size="14.2" font-weight="700" fill="${INK}">MinIO S3 (Cổng 9000 / 9001)</text>
    <text x="1107" y="412" text-anchor="middle" font-size="12.2" fill="${INK}">Bucket public-rooms (26 ảnh phòng thực tế)</text>
    <text x="1107" y="436" text-anchor="middle" font-size="12.2" fill="${INK}">Bucket private-evidence (biên lai, công tơ)</text>
    <text x="1107" y="460" text-anchor="middle" font-size="11.6" font-weight="600" fill="${INK}">Proxy /api/media/private (HMAC 600s)</text>

    <line x1="314" y1="145" x2="372" y2="145" stroke="${INK}" stroke-width="1.8" marker-end="url(#umSolidArrow)"/>
    <line x1="314" y1="286" x2="372" y2="286" stroke="${INK}" stroke-width="1.8" marker-end="url(#umSolidArrow)"/>
    <line x1="314" y1="422" x2="372" y2="422" stroke="${INK}" stroke-width="1.8" marker-end="url(#umSolidArrow)"/>
    <line x1="842" y1="150" x2="900" y2="96" stroke="${INK}" stroke-width="1.8" marker-end="url(#umSolidArrow)"/>
    <line x1="842" y1="258" x2="900" y2="258" stroke="${INK}" stroke-width="1.8" marker-end="url(#umSolidArrow)"/>
    <line x1="842" y1="366" x2="900" y2="420" stroke="${INK}" stroke-width="1.8" marker-end="url(#umSolidArrow)"/>
  `);

  // --- SLIDE GRAPHIC 1: KIẾN TRÚC TRIỂN KHAI (Monochrome, solid) ---
  function flatServer(cx, cy, tag) {
    return `<g>
      <rect x="${cx - 18}" y="${cy - 28}" width="36" height="56" rx="3" fill="${BG}" stroke="${INK}" stroke-width="2"/>
      <line x1="${cx - 11}" y1="${cy - 18}" x2="${cx + 11}" y2="${cy - 18}" stroke="${INK}" stroke-width="1.8"/>
      <line x1="${cx - 11}" y1="${cy - 10}" x2="${cx + 11}" y2="${cy - 10}" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="${cx - 8}" cy="${cy + 16}" r="2.5" fill="${INK}"/>
      <rect x="${cx + 4}" y="${cy + 2}" width="34" height="22" rx="4" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.5"/>
      <text x="${cx + 21}" y="${cy + 13.5}" text-anchor="middle" dominant-baseline="middle" font-size="9.5" font-weight="700" fill="${INK}">${esc(tag)}</text>
    </g>`;
  }
  function flatLaptop(cx, cy) {
    return `<g>
      <rect x="${cx - 28}" y="${cy - 24}" width="56" height="36" rx="4" fill="${BG}" stroke="${INK}" stroke-width="2.6"/>
      <path d="M ${cx - 38} ${cy + 14} L ${cx + 38} ${cy + 14} L ${cx + 32} ${cy + 23} L ${cx - 32} ${cy + 23} Z" fill="${INK}"/>
    </g>`;
  }
  function flatMonitor(cx, cy) {
    return `<g>
      <rect x="${cx - 30}" y="${cy - 26}" width="60" height="40" rx="4" fill="${BG}" stroke="${INK}" stroke-width="2.6"/>
      <line x1="${cx - 30}" y1="${cy + 5}" x2="${cx + 30}" y2="${cy + 5}" stroke="${INK}" stroke-width="1.8"/>
      <rect x="${cx - 7}" y="${cy + 14}" width="14" height="10" fill="${INK}"/>
      <line x1="${cx - 20}" y1="${cy + 24}" x2="${cx + 20}" y2="${cy + 24}" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    </g>`;
  }

  D['Slide_KienTrucTrienKhai'] = wrapSvgClean(1360, 560, `
    <rect x="260" y="24" width="840" height="214" rx="12" fill="${BG}" stroke="${INK}" stroke-width="2.2"/>
    <rect x="260" y="24" width="840" height="40" fill="${HDR_FILL}" stroke="${INK}" stroke-width="2.2"/>
    <text x="680" y="45" text-anchor="middle" dominant-baseline="middle" font-size="17" font-weight="700" fill="${INK}">Máy chủ Trung tâm (Docker Compose)</text>

    ${flatServer(372, 128, 'API')}
    <text x="372" y="182" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">Máy chủ Web</text>
    <text x="372" y="201" text-anchor="middle" font-size="12" fill="${INK}">Node.js · 2 cổng Web</text>

    ${flatServer(576, 128, 'PG')}
    <text x="576" y="182" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">PostgreSQL 16</text>
    <text x="576" y="201" text-anchor="middle" font-size="12" fill="${INK}">13 bảng 3NF · ACID</text>

    ${flatServer(780, 128, 'MG')}
    <text x="780" y="182" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">MongoDB 7</text>
    <text x="780" y="201" text-anchor="middle" font-size="12" fill="${INK}">Nhật ký · Biên bản</text>

    ${flatServer(984, 128, 'S3')}
    <text x="984" y="182" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">MinIO S3</text>
    <text x="984" y="201" text-anchor="middle" font-size="12" fill="${INK}">Kho ảnh · Proxy HMAC</text>

    ${flatLaptop(116, 118)}
    <text x="116" y="166" text-anchor="middle" font-size="15" font-weight="700" fill="${INK}">Khách hàng</text>
    <text x="116" y="186" text-anchor="middle" font-size="12.2" fill="${INK}">Web 1 · :8080</text>
    <text x="116" y="204" text-anchor="middle" font-size="11.4" fill="${INK}">Đăng ký CCCD · Đặt phòng</text>
    <line x1="168" y1="118" x2="254" y2="118" stroke="${INK}" stroke-width="2.2" marker-end="url(#umSolidArrow)"/>

    ${flatLaptop(1244, 118)}
    <text x="1244" y="166" text-anchor="middle" font-size="15" font-weight="700" fill="${INK}">Chủ trọ</text>
    <text x="1244" y="186" text-anchor="middle" font-size="12.2" fill="${INK}">Web 2 · :8081</text>
    <text x="1244" y="204" text-anchor="middle" font-size="11.4" fill="${INK}">Ký HĐ · Tiền · Cấp quyền</text>
    <line x1="1192" y1="118" x2="1106" y2="118" stroke="${INK}" stroke-width="2.2" marker-end="url(#umSolidArrow)"/>

    <line x1="330" y1="242" x2="330" y2="332" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <text x="318" y="290" text-anchor="end" font-size="12" font-weight="600" fill="${INK}">đồng bộ phòng &amp; HĐ</text>

    <line x1="450" y1="334" x2="450" y2="244" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <text x="462" y="292" text-anchor="start" font-size="12" font-weight="600" fill="${INK}">chuyển HĐ &amp; Thu–Chi</text>

    <line x1="598" y1="242" x2="598" y2="332" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <text x="610" y="314" text-anchor="start" font-size="12" font-weight="600" fill="${INK}">cấp quyền &amp; giao việc</text>

    <line x1="794" y1="242" x2="794" y2="332" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <text x="782" y="274" text-anchor="end" font-size="12" font-weight="600" fill="${INK}">giao phiếu &amp; nhật ký</text>

    <line x1="934" y1="334" x2="934" y2="244" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <text x="946" y="292" text-anchor="start" font-size="12" font-weight="600" fill="${INK}">đối soát VietQR</text>

    <line x1="1062" y1="242" x2="1062" y2="332" stroke="${INK}" stroke-width="1.9" marker-end="url(#umSolidArrow)"/>
    <text x="1074" y="290" text-anchor="start" font-size="12" font-weight="600" fill="${INK}">26 ảnh phòng thực tế</text>

    <rect x="40" y="338" width="600" height="202" rx="12" fill="${BG}" stroke="${INK}" stroke-width="2.2"/>
    <rect x="40" y="338" width="600" height="40" fill="${HDR_FILL}" stroke="${INK}" stroke-width="2.2"/>
    <text x="340" y="359" text-anchor="middle" dominant-baseline="middle" font-size="16" font-weight="700" fill="${INK}">Quản lý theo tầng (4 tầng · 26 phòng)</text>

    ${flatMonitor(152, 444)}
    <text x="152" y="494" text-anchor="middle" font-size="13.8" font-weight="700" fill="${INK}">Quản lý (Web 2)</text>
    <text x="152" y="513" text-anchor="middle" font-size="11.8" fill="${INK}">Tiếp khách · Chuyển HĐ</text>

    ${flatServer(340, 444, 'PG')}
    <text x="340" y="494" text-anchor="middle" font-size="13.8" font-weight="700" fill="${INK}">Sổ Thu–Chi</text>
    <text x="340" y="513" text-anchor="middle" font-size="11.8" fill="${INK}">Thu + Chi · Điện nước</text>

    ${flatServer(528, 444, 'MG')}
    <text x="528" y="494" text-anchor="middle" font-size="13.8" font-weight="700" fill="${INK}">Điều phối KTV</text>
    <text x="528" y="513" text-anchor="middle" font-size="11.8" fill="${INK}">Sắp xếp sửa chữa</text>

    <rect x="720" y="338" width="600" height="202" rx="12" fill="${BG}" stroke="${INK}" stroke-width="2.2"/>
    <rect x="720" y="338" width="600" height="40" fill="${HDR_FILL}" stroke="${INK}" stroke-width="2.2"/>
    <text x="1020" y="359" text-anchor="middle" dominant-baseline="middle" font-size="16" font-weight="700" fill="${INK}">Kỹ thuật viên &amp; Hệ thống ngoài</text>

    ${flatMonitor(832, 444)}
    <text x="832" y="494" text-anchor="middle" font-size="13.8" font-weight="700" fill="${INK}">Kỹ thuật viên</text>
    <text x="832" y="513" text-anchor="middle" font-size="11.8" fill="${INK}">Báo giá · Ảnh sửa</text>

    ${flatServer(1020, 444, 'QR')}
    <text x="1020" y="494" text-anchor="middle" font-size="13.8" font-weight="700" fill="${INK}">VietQR / NH</text>
    <text x="1020" y="513" text-anchor="middle" font-size="11.8" fill="${INK}">Thanh toán · Biên lai</text>

    ${flatServer(1208, 444, 'IMG')}
    <text x="1208" y="494" text-anchor="middle" font-size="13.8" font-weight="700" fill="${INK}">phongtro123</text>
    <text x="1208" y="513" text-anchor="middle" font-size="11.8" fill="${INK}">Nguồn 26 ảnh phòng</text>
  `);

  // --- SLIDE GRAPHIC 2: 3 MINI DIAGRAMS FOR BÀI TOÁN (Monochrome, solid) ---
  D['Slide_BaiToan_Col1'] = wrapSvgClean(400, 168, `
    <rect x="4" y="4" width="392" height="160" rx="8" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1"/>
    <rect x="16" y="20" width="144" height="128" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.5"/>
    <rect x="34" y="34" width="24" height="36" rx="4" fill="none" stroke="${INK}" stroke-width="2"/>
    <circle cx="96" cy="48" r="9" fill="none" stroke="${INK}" stroke-width="1.8"/>
    <path d="M 80 72 C 80 60 112 60 112 72" fill="none" stroke="${INK}" stroke-width="1.8"/>
    <text x="88" y="96" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">Gọi điện / Zalo</text>
    <text x="88" y="114" text-anchor="middle" font-size="10" fill="${INK}">Đặt lịch xem thủ công</text>
    <text x="88" y="129" text-anchor="middle" font-size="10" fill="${INK}">Dễ trùng phòng, thiếu CCCD</text>

    <line x1="160" y1="84" x2="176" y2="84" stroke="${INK}" stroke-width="1.5"/>
    <rect x="176" y="58" width="48" height="52" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.5"/>
    <text x="200" y="79" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}">×</text>
    <text x="200" y="97" text-anchor="middle" font-size="10" font-weight="600" fill="${INK}">rời rạc</text>
    <line x1="224" y1="84" x2="240" y2="84" stroke="${INK}" stroke-width="1.5"/>

    <rect x="240" y="20" width="144" height="128" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.5"/>
    <rect x="268" y="34" width="38" height="28" rx="3" fill="none" stroke="${INK}" stroke-width="1.8"/>
    <line x1="274" y1="68" x2="300" y2="68" stroke="${INK}" stroke-width="1.8"/>
    <rect x="320" y="34" width="40" height="30" rx="3" fill="none" stroke="${INK}" stroke-width="1.8"/>
    <line x1="326" y1="44" x2="354" y2="44" stroke="${INK}" stroke-width="1.5"/>
    <line x1="326" y1="53" x2="348" y2="53" stroke="${INK}" stroke-width="1.5"/>
    <text x="312" y="96" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">Sổ tay &amp; Excel</text>
    <text x="312" y="114" text-anchor="middle" font-size="10" fill="${INK}">Ghi điện nước bằng tay</text>
    <text x="312" y="129" text-anchor="middle" font-size="10" fill="${INK}">Khó theo dõi hạn HĐ, Thu–Chi</text>
  `);

  D['Slide_BaiToan_Col2'] = wrapSvgClean(400, 168, `
    <rect x="4" y="4" width="392" height="160" rx="8" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1"/>
    <rect x="64" y="14" width="272" height="44" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.6"/>
    <text x="200" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">Hệ thống quản lý đồng bộ</text>
    <text x="200" y="49" text-anchor="middle" font-size="9.6" fill="${INK}">2 Website · API Node.js · PostgreSQL · Mongo · MinIO</text>

    <line x1="126" y1="58" x2="72" y2="96" stroke="${INK}" stroke-width="1.4"/>
    <line x1="200" y1="58" x2="200" y2="96" stroke="${INK}" stroke-width="1.4"/>
    <line x1="274" y1="58" x2="328" y2="96" stroke="${INK}" stroke-width="1.4"/>

    <rect x="136" y="66" width="128" height="22" rx="10" fill="${BG}" stroke="${INK}" stroke-width="1.3"/>
    <text x="200" y="80" text-anchor="middle" font-size="10" font-weight="600" fill="${INK}">⇄ đồng bộ tức thì</text>

    <rect x="14" y="96" width="118" height="58" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="73" y="117" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">Web 1 :8080</text>
    <text x="73" y="133" text-anchor="middle" font-size="9.2" fill="${INK}">26 phòng · CCCD</text>
    <text x="73" y="146" text-anchor="middle" font-size="9.2" fill="${INK}">VietQR biên lai</text>

    <rect x="141" y="96" width="118" height="58" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="200" y="117" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">Quản lý &amp; KTV</text>
    <text x="200" y="133" text-anchor="middle" font-size="9.2" fill="${INK}">Chuyển HĐ · Thu–Chi</text>
    <text x="200" y="146" text-anchor="middle" font-size="9.2" fill="${INK}">Điều phối sửa chữa</text>

    <rect x="268" y="96" width="118" height="58" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="327" y="117" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">Chủ trọ</text>
    <text x="327" y="133" text-anchor="middle" font-size="9.2" fill="${INK}">Ký HĐ · Hạn HĐ</text>
    <text x="327" y="146" text-anchor="middle" font-size="9.2" fill="${INK}">Lãi ròng · Cấp quyền</text>
  `);

  D['Slide_BaiToan_Col3'] = wrapSvgClean(400, 168, `
    <rect x="4" y="4" width="392" height="160" rx="8" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1"/>
    <rect x="48" y="14" width="304" height="44" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.6"/>
    <text x="200" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">Nhà trọ X · 4 tầng · 26 phòng</text>
    <text x="200" y="49" text-anchor="middle" font-size="9.6" fill="${INK}">PostgreSQL 16 (13 bảng 3NF · 6 RBTV) + Mongo + MinIO</text>

    <line x1="140" y1="58" x2="104" y2="96" stroke="${INK}" stroke-width="1.4"/>
    <line x1="260" y1="58" x2="296" y2="96" stroke="${INK}" stroke-width="1.4"/>

    <rect x="110" y="66" width="180" height="22" rx="10" fill="${BG}" stroke="${INK}" stroke-width="1.3"/>
    <text x="200" y="80" text-anchor="middle" font-size="9.8" font-weight="600" fill="${INK}">Khớp Phân tích – Thiết kế – Code</text>

    <rect x="16" y="96" width="176" height="58" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="104" y="117" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">Phân tích &amp; Thiết kế UML</text>
    <text x="104" y="133" text-anchor="middle" font-size="9.4" fill="${INK}">15 Use-Case · 6 Activity</text>
    <text x="104" y="146" text-anchor="middle" font-size="9.4" fill="${INK}">15 cặp Lớp &amp; Tuần tự</text>

    <rect x="208" y="96" width="176" height="58" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>
    <text x="296" y="117" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">Cài đặt &amp; Kiểm thử</text>
    <text x="296" y="133" text-anchor="middle" font-size="9.4" fill="${INK}">2 Website · 26 ảnh phòng thật</text>
    <text x="296" y="146" text-anchor="middle" font-size="9.4" fill="${INK}">11/11 E2E · 12/12 Bảo mật</text>
  `);

  // --- SLIDE GRAPHIC 3: WIDESCREEN 13-TABLE ERD OVERVIEW (Monochrome, solid, zero badges) ---
  function erdCard(x, y, w, name, cols) {
    const hdrH = 26;
    const rh = 16.5;
    const h = hdrH + cols.length * rh + 6;
    let s = `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${BG}" stroke="${INK}" stroke-width="1.5"/>
      <rect x="${x}" y="${y}" width="${w}" height="${hdrH}" fill="${HDR_FILL}" stroke="${INK}" stroke-width="1.5"/>
      <text x="${x + 10}" y="${y + hdrH / 2 + 0.5}" dominant-baseline="middle" font-size="11.4" font-weight="700" fill="${INK}">${esc(name)}</text>`;
    cols.forEach(([k, c, t], i) => {
      const ry = y + hdrH + i * rh + 2;
      s += `<text x="${x + 13}" y="${ry + rh / 2 + 0.5}" text-anchor="middle" dominant-baseline="middle" font-size="8.4" font-weight="700" fill="${INK}">${esc(k)}</text>`;
      s += `<text x="${x + 28}" y="${ry + rh / 2 + 0.5}" dominant-baseline="middle" font-size="9.9" font-weight="${k === 'PK' ? '700' : '400'}" fill="${INK}">${esc(c)}</text>`;
      s += `<text x="${x + w - 7}" y="${ry + rh / 2 + 0.5}" text-anchor="end" dominant-baseline="middle" font-size="8.6" fill="${INK}">${esc(t)}</text>`;
    });
    s += `</g>`;
    return { svg: s, x, y, w, h, right: x + w, bottom: y + h, cx: x + w / 2, cy: y + h / 2 };
  }

  const eUsers = erdCard(26, 54, 210, 'users', [
    ['PK', 'id', 'SERIAL'], ['', 'username, full_name', 'VARCHAR'], ['', 'phone (UQ), role', 'VARCHAR'],
    ['', 'cccd (AES-256-GCM)', 'TEXT'], ['', 'managed_floor', 'INT'], ['', 'permissions', 'JSONB'],
  ]);
  const eRooms = erdCard(270, 54, 210, 'rooms', [
    ['PK', 'id', 'SERIAL'], ['', 'room_code (UQ)', 'VARCHAR'], ['', 'floor (1–4)', 'INT'],
    ['', 'base_rent, status', 'NUM/VC'], ['', 'public_image_key', 'TEXT'], ['', 'image_source_url', 'TEXT'],
  ]);
  const eBookings = erdCard(26, 224, 210, 'bookings', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id', 'INT'], ['FK', 'tenant_id', 'INT'],
    ['FK', 'assigned_staff_id', 'INT'], ['', 'status, expires_at', 'VC/TS'], ['', 'tenant_info_json', 'JSONB'],
  ]);
  const eContracts = erdCard(270, 224, 210, 'contracts', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id, tenant_id', 'INT'], ['FK', 'booking_id, staff_id', 'INT'],
    ['FK', 'stamped_by', 'INT'], ['', 'start_date, end_date', 'DATE'], ['', 'deposit, status', 'NUM/VC'],
  ]);
  const ePrices = erdCard(26, 396, 210, 'service_prices', [
    ['PK', 'id', 'SERIAL'], ['', 'service_code (UQ)', 'VARCHAR'], ['', 'unit, unit_price', 'VC/NUM'], ['FK', 'updated_by', 'INT'],
  ]);

  const eReadings = erdCard(538, 54, 218, 'utility_readings', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id, contract_id', 'INT'], ['', 'billing_month (UQ)', 'VC(7)'],
    ['', 'old/new electric, water', 'INT'], ['', 'meter_photo_key', 'TEXT'], ['FK', 'recorded_by', 'INT'],
  ]);
  const eInvoices = erdCard(790, 54, 218, 'invoices', [
    ['PK', 'id', 'SERIAL'], ['FK', 'contract_id, room_id', 'INT'], ['FK', 'utility_reading_id', 'INT'],
    ['', 'billing_month, due', 'VC/DT'], ['', 'total_amount, status', 'NUM/VC'], ['FK', 'issued_by, voided_by', 'INT'],
  ]);
  const eInvItems = erdCard(790, 224, 218, 'invoice_items', [
    ['PK', 'id', 'SERIAL'], ['FK', 'invoice_id', 'INT'], ['', 'item_type, desc', 'VARCHAR'],
    ['', 'qty, unit_price, amt', 'NUMERIC'],
  ]);
  const ePayments = erdCard(538, 224, 218, 'payments', [
    ['PK', 'id', 'SERIAL'], ['FK', 'invoice_id, tenant_id', 'INT'], ['', 'amount, method', 'NUM/VC'],
    ['', 'receipt_image_key', 'TEXT'], ['', 'status', 'VARCHAR'], ['FK', 'reconciled_by', 'INT'],
  ]);
  const eCashflow = erdCard(538, 378, 470, 'cashflow_entries', [
    ['PK', 'id', 'SERIAL'], ['', 'entry_code (UQ) · entry_type (THU / CHI)', 'VARCHAR'],
    ['', 'category · title · amount · payment_method', 'VC/NUM'],
    ['', 'entry_date · floor · note · evidence_key', 'DT/INT/TXT'],
    ['FK', 'room_id → rooms.id · created_by → users.id', 'INT'],
  ]);

  const eTickets = erdCard(1066, 54, 240, 'maintenance_tickets', [
    ['PK', 'id', 'SERIAL'], ['FK', 'room_id, contract_id', 'INT'], ['FK', 'tenant_id', 'INT'],
    ['FK', 'assigned_staff_id', 'INT'], ['FK', 'technician_id', 'INT'], ['FK', 'billed_invoice_id', 'INT'],
    ['', 'status, cost_bearer', 'VARCHAR'], ['', 'estimated / approved', 'NUMERIC'],
  ]);
  const eTasks = erdCard(1066, 256, 240, 'staff_tasks', [
    ['PK', 'id', 'SERIAL'], ['', 'task_code (UQ), title', 'VARCHAR'], ['FK', 'room_id, assigned_to', 'INT'],
    ['FK', 'created_by', 'INT'], ['', 'due_date, status', 'DT/VC'],
  ]);
  const eSalaries = erdCard(1066, 404, 240, 'staff_salaries', [
    ['PK', 'id', 'SERIAL'], ['FK', 'staff_id, paid_by', 'INT'], ['', 'salary_month', 'VC(7)'],
    ['', 'base, bonus, deduct, net', 'NUMERIC'], ['', 'status, paid_at', 'VC/TS'],
  ]);

  D['Slide_ERD_Overview'] = wrapSvgClean(1332, 540, `
    <rect x="12" y="14" width="484" height="512" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.3"/>
    <text x="254" y="34" text-anchor="middle" font-size="12.8" font-weight="700" fill="${INK}">1. Tài khoản, Phòng (26) và Lưu trú (5 bảng)</text>

    <rect x="518" y="14" width="508" height="512" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.3"/>
    <text x="772" y="34" text-anchor="middle" font-size="12.8" font-weight="700" fill="${INK}">2. Điện nước, Hóa đơn và Thu–Chi (5 bảng)</text>

    <rect x="1048" y="14" width="272" height="512" rx="8" fill="${BG}" stroke="${INK}" stroke-width="1.3"/>
    <text x="1184" y="34" text-anchor="middle" font-size="12.8" font-weight="700" fill="${INK}">3. Bảo trì và Vận hành (3 bảng)</text>

    <!-- Solid orthogonal FK connectors -->
    <line x1="131" y1="${eUsers.bottom}" x2="131" y2="${eBookings.y}" stroke="${INK}" stroke-width="1.4" marker-start="url(#umCrowOne)" marker-end="url(#umCrowMany)"/>
    <line x1="236" y1="286" x2="270" y2="286" stroke="${INK}" stroke-width="1.4" marker-start="url(#umCrowOne)" marker-end="url(#umCrowMany)"/>
    <line x1="375" y1="${eRooms.bottom}" x2="375" y2="${eContracts.y}" stroke="${INK}" stroke-width="1.4" marker-start="url(#umCrowOne)" marker-end="url(#umCrowMany)"/>
    <path d="M 270 138 L 250 138 L 250 252 L 236 252" fill="none" stroke="${INK}" stroke-width="1.3" marker-end="url(#umCrowMany)"/>
    <path d="M 236 168 L 258 168 L 258 264 L 270 264" fill="none" stroke="${INK}" stroke-width="1.3" marker-end="url(#umCrowMany)"/>

    <line x1="756" y1="126" x2="790" y2="126" stroke="${INK}" stroke-width="1.4" marker-start="url(#umCrowOne)" marker-end="url(#umCrowMany)"/>
    <line x1="899" y1="${eInvoices.bottom}" x2="899" y2="${eInvItems.y}" stroke="${INK}" stroke-width="1.4" marker-start="url(#umCrowOne)" marker-end="url(#umCrowMany)"/>
    <path d="M 790 162 L 772 162 L 772 280 L 756 280" fill="none" stroke="${INK}" stroke-width="1.4" marker-start="url(#umCrowOne)" marker-end="url(#umCrowMany)"/>

    <path d="M 480 120 L 538 120" fill="none" stroke="${INK}" stroke-width="1.3" marker-end="url(#umCrowMany)"/>
    <path d="M 480 286 L 510 286 L 510 202 L 774 202 L 774 146 L 790 146" fill="none" stroke="${INK}" stroke-width="1.3" marker-end="url(#umCrowMany)"/>
    <path d="M 1008 118 L 1066 118" fill="none" stroke="${INK}" stroke-width="1.3" marker-end="url(#umCrowMany)"/>
    <path d="M 131 494 L 131 510 L 520 510 L 520 456 L 538 456" fill="none" stroke="${INK}" stroke-width="1.3"/>

    ${[eUsers, eRooms, eBookings, eContracts, ePrices, eReadings, eInvoices, eInvItems, ePayments, eCashflow, eTickets, eTasks, eSalaries].map((c) => c.svg).join('')}

    <rect x="270" y="396" width="210" height="96" rx="6" fill="${BG}" stroke="${INK}" stroke-width="1.3"/>
    <text x="375" y="418" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">TỔNG QUAN KHO DỮ LIỆU</text>
    <text x="375" y="438" text-anchor="middle" font-size="10" fill="${INK}">• 13 bảng PostgreSQL 16 (3NF)</text>
    <text x="375" y="456" text-anchor="middle" font-size="10" fill="${INK}">• 4 collections MongoDB 7</text>
    <text x="375" y="474" text-anchor="middle" font-size="10" fill="${INK}">• 2 buckets MinIO S3</text>
  `);

  return D;
}
