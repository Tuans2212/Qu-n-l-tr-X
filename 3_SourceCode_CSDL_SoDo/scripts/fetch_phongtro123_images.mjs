import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'backend', 'seed_assets', 'rooms');

const ROOM_CODES = [
  'P101', 'P102', 'P103', 'P104', 'P105', 'P106',
  'P201', 'P202', 'P203', 'P204', 'P205', 'P206', 'P207',
  'P301', 'P302', 'P303', 'P304', 'P305', 'P306', 'P307',
  'P401', 'P402', 'P403', 'P404', 'P405', 'P406',
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SOURCE_PAGES = [
  'https://phongtro123.com/tinh-thanh/ho-chi-minh',
  'https://phongtro123.com/tinh-thanh/ho-chi-minh?page=2',
  'https://phongtro123.com/tinh-thanh/ho-chi-minh?page=3',
];

function detectImageFormat(buf) {
  if (!buf || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return { ext: 'png', contentType: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', contentType: 'image/webp' };
  }
  return null;
}

function normalizeCandidateUrls(html) {
  const regex = /https:\/\/pt123\.cdn\.static123\.com\/images\/thumbs\/[^"'\s<>\\]+\.(?:jpg|jpeg|png|webp)/gi;
  const raw = html.match(regex) || [];
  const byAssetKey = new Map();
  for (const url of raw) {
    const clean = url.trim();
    // Skip very small thumbnails like 100x100 or 160x160 or avatars
    if (/\/(?:50x50|100x100|150x150|160x120|200x150)\//i.test(clean)) continue;
    // Key ignoring size segment so we keep the largest size for each unique photo
    const assetKey = clean.replace(/\/images\/thumbs\/\d+x\d+\/fit\//i, '/images/thumbs/SIZE/');
    const isLarge = /\/(?:900x600|750x500|600x400|450x300)\//i.test(clean);
    const score = /900x600/i.test(clean) ? 4 : /750x500/i.test(clean) ? 3 : /600x400/i.test(clean) ? 2 : isLarge ? 1 : 0;
    const prev = byAssetKey.get(assetKey);
    if (!prev || score > prev.score) {
      byAssetKey.set(assetKey, { url: clean, score });
    }
  }
  return [...byAssetKey.values()].sort((a, b) => b.score - a.score).map((x) => x.url);
}

async function fetchPageUrls(pageUrl) {
  const res = await fetch(pageUrl, {
    headers: {
      'User-Agent': UA,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${pageUrl}`);
  const html = await res.text();
  return normalizeCandidateUrls(html);
}

async function downloadImage(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': 'https://phongtro123.com/',
      'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    },
  });
  if (!res.ok) return null;
  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  if (buf.length < 5120) return null;
  const fmt = detectImageFormat(buf);
  if (!fmt) return null;
  return { buf, ...fmt };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const candidateSet = new Set();
  for (const pageUrl of SOURCE_PAGES) {
    try {
      const urls = await fetchPageUrls(pageUrl);
      console.log(`[Fetch] ${pageUrl} -> ${urls.length} candidate URLs`);
      for (const u of urls) candidateSet.add(u);
    } catch (err) {
      console.warn(`[Warn] Could not fetch ${pageUrl}: ${err.message}`);
    }
    if (candidateSet.size >= 60) break;
  }

  const candidates = [...candidateSet];
  console.log(`[Total] Unique candidate URLs: ${candidates.length}`);
  if (candidates.length < 20) {
    throw new Error(`Only found ${candidates.length} candidate images from phongtro123.com`);
  }

  const manifest = {};
  let idx = 0;
  const seenHashes = new Set();
  const { createHash } = await import('crypto');

  for (const code of ROOM_CODES) {
    let saved = false;
    while (idx < candidates.length && !saved) {
      const url = candidates[idx++];
      try {
        const img = await downloadImage(url);
        if (!img) continue;
        const hash = createHash('sha1').update(img.buf).digest('hex');
        if (seenHashes.has(hash)) continue;
        seenHashes.add(hash);

        const fileName = `room_${code}.${img.ext}`;
        const fullPath = path.join(OUT_DIR, fileName);
        fs.writeFileSync(fullPath, img.buf);
        manifest[code] = {
          file: fileName,
          content_type: img.contentType,
          size_bytes: img.buf.length,
          source_url: url,
        };
        console.log(`[OK] ${code} -> ${fileName} (${Math.round(img.buf.length / 1024)} KB)`);
        saved = true;
      } catch (err) {
        console.warn(`[Skip] ${url}: ${err.message}`);
      }
    }
    if (!saved) {
      throw new Error(`Could not download a unique valid image for ${code}`);
    }
  }

  const manifestPath = path.join(OUT_DIR, 'sources.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[Done] Saved ${Object.keys(manifest).length} room images and manifest at ${manifestPath}`);
}

main().catch((err) => {
  console.error('[Fatal]', err.message);
  process.exit(1);
});
