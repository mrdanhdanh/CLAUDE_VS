/**
 * AI Thời Đại — procedural editorial illustrations (SVG 1600×900).
 * Every article gets a deterministic, self-contained SVG built from its id,
 * topic and source language. No external assets, no API keys, no hotlinking.
 */
import { escapeXml, hashHex } from './lib.mjs';
import { CATEGORIES, LANG_BADGES } from './sources.mjs';

const W = 1600;
const H = 900;

const PALETTES = {
  models: { bgA: '#150E36', bgB: '#4B37B8', light: '#F4EFE5', tint: '#CBBCFF', pop: '#FFB84D', deep: '#0C0722' },
  products: { bgA: '#04272E', bgB: '#0D8798', light: '#F4EFE5', tint: '#9EEDF2', pop: '#FFB84D', deep: '#02171B' },
  bigtech: { bgA: '#291705', bgB: '#B0620B', light: '#F8F0DF', tint: '#FFD08A', pop: '#FF6B4A', deep: '#160C02' },
  policy: { bgA: '#3A0B09', bgB: '#B3261E', light: '#F8EEE3', tint: '#FFC2B8', pop: '#FFD166', deep: '#1F0504' },
  society: { bgA: '#162209', bgB: '#4A6B1F', light: '#F4EFE5', tint: '#D3E89B', pop: '#FFB84D', deep: '#0B1204' },
};

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function halftone(prefix, x, y, width, height, color, opacity, step = 22, r = 2.4) {
  let out = '';
  for (let gy = y; gy < y + height; gy += step) {
    for (let gx = x; gx < x + width; gx += step) {
      out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${r}" fill="${color}" opacity="${opacity}"/>`;
    }
  }
  return out;
}

function orbitPoint(cx, cy, rx, ry, rotationDeg, t) {
  const a = (t * 360 * Math.PI) / 180;
  const x = Math.cos(a) * rx;
  const y = Math.sin(a) * ry;
  const rot = (rotationDeg * Math.PI) / 180;
  return {
    x: cx + x * Math.cos(rot) - y * Math.sin(rot),
    y: cy + x * Math.sin(rot) + y * Math.cos(rot),
  };
}

function star(cx, cy, outer, inner, points, fill, stroke, strokeWidth = 5, rotation = -90) {
  const pts = [];
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const a = ((rotation + (i * 180) / points) * Math.PI) / 180;
    pts.push(`${(cx + Math.cos(a) * radius).toFixed(1)},${(cy + Math.sin(a) * radius).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : ''}/>`;
}

function motifModels(p, rnd) {
  const cx = 1050;
  const cy = 452;
  const rotA = -22 + rnd() * 16;
  const rotB = 28 + rnd() * 14;
  const orbit1 = orbitPoint(cx, cy, 330, 118, rotA, 0.14 + rnd() * 0.1);
  const orbit2 = orbitPoint(cx, cy, 330, 118, rotA, 0.62 + rnd() * 0.08);
  const orbit3 = orbitPoint(cx, cy, 268, 92, rotB, 0.3 + rnd() * 0.1);
  const orbit4 = orbitPoint(cx, cy, 268, 92, rotB, 0.82 + rnd() * 0.08);
  const orb1 = 300 + rnd() * 24;
  return `
    <circle cx="${cx}" cy="${cy}" r="${orb1}" fill="${p.tint}"/>
    <circle cx="${cx}" cy="${cy}" r="${orb1}" fill="url(#${p.id}-dots)" opacity="0.5"/>
    <circle cx="${cx}" cy="${cy}" r="${orb1 + 20}" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.7"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, cx - 330, cy - 80, 660, 380, p.deep, 0.22, 24, 2.6)}
    </g>
    <g transform="rotate(${rotA} ${cx} ${cy})">
      <ellipse cx="${cx}" cy="${cy}" rx="362" ry="132" fill="none" stroke="${p.deep}" stroke-width="6"/>
      <ellipse cx="${cx}" cy="${cy}" rx="304" ry="104" fill="none" stroke="${p.deep}" stroke-width="2.5" stroke-dasharray="10 14" opacity="0.65"/>
    </g>
    <g transform="rotate(${rotB} ${cx} ${cy})">
      <ellipse cx="${cx}" cy="${cy}" rx="292" ry="104" fill="none" stroke="${p.light}" stroke-width="5" opacity="0.92"/>
    </g>
    <line x1="${orbit1.x.toFixed(1)}" y1="${orbit1.y.toFixed(1)}" x2="${orbit3.x.toFixed(1)}" y2="${orbit3.y.toFixed(1)}" stroke="${p.deep}" stroke-width="4" opacity="0.75"/>
    <line x1="${orbit2.x.toFixed(1)}" y1="${orbit2.y.toFixed(1)}" x2="${orbit4.x.toFixed(1)}" y2="${orbit4.y.toFixed(1)}" stroke="${p.deep}" stroke-width="4" opacity="0.75"/>
    <line x1="${orbit3.x.toFixed(1)}" y1="${orbit3.y.toFixed(1)}" x2="${orbit4.x.toFixed(1)}" y2="${orbit4.y.toFixed(1)}" stroke="${p.deep}" stroke-width="3" stroke-dasharray="8 10" opacity="0.6"/>
    <circle cx="${orbit1.x.toFixed(1)}" cy="${orbit1.y.toFixed(1)}" r="24" fill="${p.pop}" stroke="${p.deep}" stroke-width="6"/>
    <circle cx="${orbit2.x.toFixed(1)}" cy="${orbit2.y.toFixed(1)}" r="17" fill="${p.light}" stroke="${p.deep}" stroke-width="6"/>
    <circle cx="${orbit3.x.toFixed(1)}" cy="${orbit3.y.toFixed(1)}" r="19" fill="${p.deep}" stroke="${p.tint}" stroke-width="5"/>
    <circle cx="${orbit4.x.toFixed(1)}" cy="${orbit4.y.toFixed(1)}" r="14" fill="${p.pop}" stroke="${p.deep}" stroke-width="5"/>
    <circle cx="${cx}" cy="${cy}" r="128" fill="${p.deep}" stroke="${p.light}" stroke-width="6"/>
    <circle cx="${cx}" cy="${cy}" r="98" fill="url(#${p.id}-orb)"/>
    <circle cx="${cx}" cy="${cy}" r="98" fill="none" stroke="${p.deep}" stroke-width="5"/>
    <ellipse cx="${cx}" cy="${cy}" rx="44" ry="98" fill="none" stroke="${p.deep}" stroke-width="4" opacity="0.7"/>
    <line x1="${cx - 98}" y1="${cy}" x2="${cx + 98}" y2="${cy}" stroke="${p.deep}" stroke-width="4" opacity="0.7"/>
    <circle cx="${cx - 30}" cy="${cy - 34}" r="16" fill="${p.light}" opacity="0.9"/>
    <circle cx="${cx + 42}" cy="${cy + 26}" r="9" fill="${p.deep}"/>
    ${star(1388, 168, 42, 15, 8, p.pop, p.deep, 5, rnd() * 30)}
    ${star(752, 772, 26, 10, 4, p.light, null, 0, rnd() * 40)}
    <circle cx="1336" cy="742" r="20" fill="none" stroke="${p.light}" stroke-width="6"/>
    <circle cx="752" cy="190" r="10" fill="${p.pop}"/>
  `;
}

function motifProducts(p, rnd) {
  const cx = 1052;
  const cy = 452;
  const tiltA = -10 - rnd() * 5;
  const tiltB = 5 + rnd() * 4;
  const tiltC = -3 + rnd() * 3;
  const orb = 312 + rnd() * 16;
  return `
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="${p.pop}"/>
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="url(#${p.id}-dots)" opacity="0.35"/>
    <circle cx="${cx}" cy="${cy}" r="${orb + 20}" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.75"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, cx - 320, cy + 40, 640, 320, p.deep, 0.2, 24, 2.4)}
    </g>
    <g transform="rotate(${tiltA} 978 336)">
      <rect x="800" y="196" width="372" height="270" rx="22" fill="${p.tint}" stroke="${p.deep}" stroke-width="7"/>
      <rect x="800" y="196" width="372" height="54" rx="22" fill="${p.deep}" opacity="0.9"/>
      <circle cx="838" cy="223" r="8" fill="${p.light}"/>
      <circle cx="864" cy="223" r="8" fill="${p.light}" opacity="0.65"/>
      <circle cx="890" cy="223" r="8" fill="${p.light}" opacity="0.35"/>
      <rect x="836" y="292" width="196" height="20" rx="10" fill="${p.deep}" opacity="0.75"/>
      <rect x="836" y="330" width="128" height="20" rx="10" fill="${p.deep}" opacity="0.45"/>
    </g>
    <g transform="rotate(${tiltB} 1124 514)">
      <rect x="944" y="380" width="372" height="278" rx="22" fill="url(#${p.id}-card)" stroke="${p.deep}" stroke-width="7"/>
      <rect x="944" y="380" width="372" height="54" rx="22" fill="${p.deep}"/>
      <rect x="944" y="410" width="372" height="24" fill="${p.deep}"/>
      <circle cx="982" cy="407" r="8" fill="${p.light}"/>
      <circle cx="1008" cy="407" r="8" fill="${p.pop}"/>
      <circle cx="1034" cy="407" r="8" fill="${p.tint}"/>
      <rect x="982" y="468" width="148" height="18" rx="9" fill="${p.light}" opacity="0.92"/>
      <rect x="982" y="500" width="210" height="14" rx="7" fill="${p.light}" opacity="0.55"/>
      <rect x="982" y="524" width="170" height="14" rx="7" fill="${p.light}" opacity="0.4"/>
      <rect x="982" y="562" width="132" height="48" rx="24" fill="${p.pop}"/>
      <path d="M1006 586h58m-20-16 18 16-18 16" fill="none" stroke="${p.deep}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="1236" cy="576" r="34" fill="none" stroke="${p.tint}" stroke-width="8" opacity="0.85"/>
      <path d="M1236 556v40m-14-20h28" stroke="${p.tint}" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
    </g>
    <g transform="rotate(${tiltC} 1120 520)">
      <path d="M1228 600l84 30-36 15-8 38z" fill="${p.light}" stroke="${p.deep}" stroke-width="7" stroke-linejoin="round"/>
    </g>
    <circle cx="1370" cy="230" r="38" fill="${p.light}" stroke="${p.deep}" stroke-width="7"/>
    <path d="M1356 230h28m-14-14v28" stroke="${p.deep}" stroke-width="7" stroke-linecap="round"/>
    ${star(752, 200, 32, 11, 8, p.light, p.deep, 5, rnd() * 30)}
    ${star(778, 758, 22, 8, 4, p.pop, p.deep, 4, rnd() * 40)}
  `;
}

function motifBigTech(p, rnd) {
  const cx = 1050;
  const cy = 450;
  const orb = 315 + rnd() * 18;
  const bars = [118, 176, 240, 300, 372];
  const baseY = 704;
  let barsSvg = '';
  bars.forEach((height, i) => {
    const x = 790 + i * 76;
    const fill = i % 2 === 0 ? p.tint : p.deep;
    barsSvg += `<rect x="${x}" y="${baseY - height}" width="58" height="${height}" rx="10" fill="${fill}" stroke="${p.deep}" stroke-width="6"/>`;
    if (i === bars.length - 1) {
      barsSvg += `<line x1="${x + 8}" y1="${baseY - height + 22}" x2="${x + 50}" y2="${baseY - height + 22}" stroke="${p.light}" stroke-width="5" opacity="0.7"/>`;
    }
  });
  const pins = [];
  for (let i = 0; i < 6; i += 1) {
    const offset = 54 + i * 34;
    pins.push(`<line x1="${cx - 138 - 30}" y1="${cy - 110 + offset}" x2="${cx - 138}" y2="${cy - 110 + offset}" stroke="${p.deep}" stroke-width="9" stroke-linecap="round"/>`);
    pins.push(`<line x1="${cx + 138}" y1="${cy - 110 + offset}" x2="${cx + 138 + 30}" y2="${cy - 110 + offset}" stroke="${p.deep}" stroke-width="9" stroke-linecap="round"/>`);
    pins.push(`<line x1="${cx - 110 + offset}" y1="${cy - 138 - 30}" x2="${cx - 110 + offset}" y2="${cy - 138}" stroke="${p.deep}" stroke-width="9" stroke-linecap="round"/>`);
    pins.push(`<line x1="${cx - 110 + offset}" y1="${cy + 138}" x2="${cx - 110 + offset}" y2="${cy + 138 + 30}" stroke="${p.deep}" stroke-width="9" stroke-linecap="round"/>`);
  }
  return `
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="${p.light}"/>
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="url(#${p.id}-dots)" opacity="0.35"/>
    <circle cx="${cx}" cy="${cy}" r="${orb + 20}" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.65"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, cx - 320, cy - 320, 640, 300, p.deep, 0.16, 24, 2.4)}
      ${barsSvg}
      <path d="M786 344 L1020 250 L1180 300 L1316 160" fill="none" stroke="${p.pop}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M1272 156h56v56" fill="none" stroke="${p.pop}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    ${pins.join('')}
    <rect x="${cx - 140}" y="${cy - 140}" width="280" height="280" rx="30" fill="${p.deep}" stroke="${p.light}" stroke-width="7"/>
    <rect x="${cx - 102}" y="${cy - 102}" width="204" height="204" rx="16" fill="none" stroke="${p.pop}" stroke-width="6"/>
    <rect x="${cx - 58}" y="${cy - 58}" width="116" height="116" rx="22" fill="${p.pop}" stroke="${p.deep}" stroke-width="6"/>
    <rect x="${cx - 24}" y="${cy - 24}" width="48" height="48" rx="8" fill="${p.deep}"/>
    <path d="M${cx - 102} ${cy - 102}h42M${cx + 60} ${cy + 102}h42M${cx - 102} ${cy + 60}v42M${cx + 102} ${cy - 102}v42" stroke="${p.light}" stroke-width="6" fill="none" opacity="0.8"/>
    <circle cx="1360" cy="706" r="44" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
    <circle cx="1360" cy="706" r="20" fill="none" stroke="${p.deep}" stroke-width="6"/>
    <circle cx="750" cy="232" r="20" fill="${p.pop}" stroke="${p.deep}" stroke-width="5"/>
    ${star(1394, 196, 34, 12, 8, p.pop, p.deep, 5, rnd() * 30)}
  `;
}

function motifPolicy(p, rnd) {
  const cx = 1052;
  const cy = 452;
  const orb = 318 + rnd() * 16;
  const columns = [0, 1, 2].map((i) => {
    const x = 812 + i * 104;
    return `
      <rect x="${x}" y="300" width="68" height="336" rx="6" fill="${p.light}" stroke="${p.deep}" stroke-width="6"/>
      <line x1="${x + 22}" y1="326" x2="${x + 22}" y2="610" stroke="${p.deep}" stroke-width="4" opacity="0.35"/>
      <line x1="${x + 45}" y1="326" x2="${x + 45}" y2="610" stroke="${p.deep}" stroke-width="4" opacity="0.35"/>
      <rect x="${x - 12}" y="276" width="92" height="28" rx="5" fill="${p.light}" stroke="${p.deep}" stroke-width="6"/>
      <rect x="${x - 12}" y="628" width="92" height="26" rx="5" fill="${p.light}" stroke="${p.deep}" stroke-width="6"/>`;
  }).join('');
  const beamRot = -7 + rnd() * 14;
  const pivotX = 1212;
  const pivotY = 272;
  const panLeft = orbitPoint(pivotX, pivotY + 30, 92, 0, beamRot, 0.5);
  const panRight = orbitPoint(pivotX, pivotY + 30, 92, 0, beamRot, 0);
  return `
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="${p.pop}"/>
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="url(#${p.id}-dots)" opacity="0.38"/>
    <circle cx="${cx}" cy="${cy}" r="${orb + 20}" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.72"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, cx - 320, cy - 320, 640, 280, p.deep, 0.18, 24, 2.4)}
      <polygon points="806,276 1012,172 1218,276" fill="${p.deep}" stroke="${p.deep}" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="868,260 1012,196 1156,260" fill="none" stroke="${p.pop}" stroke-width="6" opacity="0.85"/>
      <rect x="774" y="658" width="506" height="30" rx="6" fill="${p.deep}"/>
      <rect x="758" y="694" width="538" height="28" rx="6" fill="${p.deep}"/>
      ${columns}
      <rect x="${pivotX - 7}" y="${pivotY - 14}" width="14" height="432" rx="7" fill="${p.deep}"/>
      <rect x="${pivotX - 56}" y="688" width="112" height="26" rx="13" fill="${p.deep}"/>
      <g transform="rotate(${beamRot.toFixed(1)} ${pivotX} ${pivotY})">
        <rect x="${pivotX - 108}" y="${pivotY - 7}" width="216" height="14" rx="7" fill="${p.deep}"/>
        <circle cx="${pivotX}" cy="${pivotY}" r="17" fill="${p.light}" stroke="${p.deep}" stroke-width="6"/>
      </g>
      <line x1="${panLeft.x.toFixed(1)}" y1="${pivotY + 8}" x2="${panLeft.x.toFixed(1)}" y2="${(pivotY + 96).toFixed(1)}" stroke="${p.deep}" stroke-width="5"/>
      <line x1="${panRight.x.toFixed(1)}" y1="${pivotY + 8}" x2="${panRight.x.toFixed(1)}" y2="${(pivotY + 96).toFixed(1)}" stroke="${p.deep}" stroke-width="5"/>
      <path d="M${(panLeft.x - 46).toFixed(1)} ${(pivotY + 100).toFixed(1)}h92a46 28 0 0 1-92 0z" fill="${p.light}" stroke="${p.deep}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M${(panRight.x - 46).toFixed(1)} ${(pivotY + 100).toFixed(1)}h92a46 28 0 0 1-92 0z" fill="${p.light}" stroke="${p.deep}" stroke-width="6" stroke-linejoin="round"/>
    </g>
    ${star(742, 192, 30, 11, 8, p.light, p.deep, 5, rnd() * 30)}
    <circle cx="1384" cy="720" r="24" fill="none" stroke="${p.light}" stroke-width="7"/>
    <circle cx="1384" cy="720" r="7" fill="${p.light}"/>
  `;
}

function motifSociety(p, rnd) {
  const cx = 1052;
  const cy = 452;
  const orb = 316 + rnd() * 18;
  const bob = rnd() * 14;
  return `
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="${p.tint}"/>
    <circle cx="${cx}" cy="${cy}" r="${orb}" fill="url(#${p.id}-dots)" opacity="0.5"/>
    <circle cx="${cx}" cy="${cy}" r="${orb + 20}" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.7"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, cx - 330, cy + 20, 660, 340, p.deep, 0.16, 24, 2.4)}
      <path d="M764 712c40-112 150-164 284-164s244 52 284 164z" fill="${p.deep}" opacity="0.92"/>
      <g>
        <circle cx="888" cy="${424 + bob}" r="66" fill="${p.light}" stroke="${p.deep}" stroke-width="7"/>
        <path d="M774 ${642} c4-88 46-130 114-130 s110 42 114 130z" fill="${p.bgB}" stroke="${p.deep}" stroke-width="7"/>
        <path d="M862 ${404 + bob} q26-34 54 0" fill="none" stroke="${p.deep}" stroke-width="8" stroke-linecap="round"/>
      </g>
      <g>
        <circle cx="1222" cy="${438 - bob}" r="66" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <path d="M1108 ${642} c4-88 46-130 114-130 s110 42 114 130z" fill="${p.light}" stroke="${p.deep}" stroke-width="7"/>
        <circle cx="1200" cy="${432 - bob}" r="8" fill="${p.deep}"/>
        <circle cx="1244" cy="${432 - bob}" r="8" fill="${p.deep}"/>
        <path d="M1202 ${466 - bob} q20 18 40 0" fill="none" stroke="${p.deep}" stroke-width="7" stroke-linecap="round"/>
      </g>
      <g>
        <circle cx="1052" cy="${388 + bob * 0.4}" r="74" fill="${p.deep}" stroke="${p.light}" stroke-width="7"/>
        <path d="M934 ${642} c5-96 50-142 118-142 s113 46 118 142z" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <circle cx="1028" cy="${384 + bob * 0.4}" r="9" fill="${p.light}"/>
        <circle cx="1076" cy="${384 + bob * 0.4}" r="9" fill="${p.light}"/>
        <path d="M1034 ${416 + bob * 0.4} q18 16 36 0" fill="none" stroke="${p.light}" stroke-width="7" stroke-linecap="round"/>
      </g>
      <g transform="rotate(-6 884 272)">
        <rect x="774" y="196" width="236" height="132" rx="30" fill="${p.light}" stroke="${p.deep}" stroke-width="7"/>
        <path d="M846 326l-8 46 48-42z" fill="${p.light}" stroke="${p.deep}" stroke-width="7" stroke-linejoin="round"/>
        <rect x="808" y="232" width="150" height="16" rx="8" fill="${p.deep}" opacity="0.85"/>
        <rect x="808" y="264" width="104" height="16" rx="8" fill="${p.deep}" opacity="0.45"/>
      </g>
      <g transform="rotate(5 1192 208)">
        <rect x="1092" y="134" width="196" height="116" rx="28" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <path d="M1206 248l10 44 34-40z" fill="${p.pop}" stroke="${p.deep}" stroke-width="7" stroke-linejoin="round"/>
        <circle cx="1150" cy="192" r="11" fill="${p.deep}"/>
        <circle cx="1190" cy="192" r="11" fill="${p.deep}"/>
        <circle cx="1230" cy="192" r="11" fill="${p.deep}"/>
      </g>
    </g>
    ${star(1392, 250, 34, 12, 8, p.light, p.deep, 5, rnd() * 30)}
    ${star(752, 742, 26, 10, 4, p.light, p.deep, 5, rnd() * 40)}
    <circle cx="1330" cy="742" r="18" fill="${p.pop}" stroke="${p.deep}" stroke-width="5"/>
  `;
}

/* --------------------------------------------------------------------------
   Subject-specific scenes — picked from the article's own words so the
   illustration shows what the story is actually about (not just its topic).
   -------------------------------------------------------------------------- */

function motifCrypto(p, rnd) {
  const cx = 1100;
  const cy = 420;
  const candles = [
    { x: 792, h: 120, up: true }, { x: 850, h: 170, up: false }, { x: 908, h: 96, up: true },
    { x: 966, h: 150, up: false },
  ];
  const baseY = 726;
  const candleSvg = candles.map((c) => {
    const fill = c.up ? p.deep : p.light;
    const top = baseY - c.h;
    return `<line x1="${c.x + 18}" y1="${top - 26}" x2="${c.x + 18}" y2="${baseY + 14}" stroke="${p.deep}" stroke-width="6" stroke-linecap="round"/>
      <rect x="${c.x}" y="${top}" width="36" height="${c.h}" rx="8" fill="${fill}" stroke="${p.deep}" stroke-width="6"/>`;
  }).join('');
  const tilt = -12 + rnd() * 8;
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.pop}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.32"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.72"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 120, 620, 220, p.deep, 0.16, 24, 2.4)}
      ${candleSvg}
      <path d="M772 330 L862 272 L944 312 L1020 236" fill="none" stroke="${p.light}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M980 232h48v46" fill="none" stroke="${p.light}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <g transform="rotate(${tilt.toFixed(1)} ${cx} ${cy})">
        <circle cx="${cx}" cy="${cy}" r="146" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
        <circle cx="${cx}" cy="${cy}" r="116" fill="none" stroke="${p.tint}" stroke-width="7" stroke-dasharray="12 12"/>
        <text x="${cx}" y="${cy + 62}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="184" font-weight="800" fill="${p.deep}">₿</text>
      </g>
      <circle cx="1238" cy="608" r="62" fill="${p.deep}" stroke="${p.light}" stroke-width="7"/>
      <text x="1238" y="634" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="78" font-weight="800" fill="${p.pop}">$</text>
    </g>
    ${star(1394, 190, 34, 12, 8, p.light, p.deep, 5, rnd() * 30)}
    <circle cx="752" cy="216" r="18" fill="${p.light}" stroke="${p.deep}" stroke-width="5"/>
    ${star(786, 764, 22, 8, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

function motifChip(p, rnd) {
  const cx = 1052;
  const cy = 452;
  const pins = [];
  for (let i = 0; i < 6; i += 1) {
    const offset = -110 + i * 44;
    pins.push(`<line x1="860" y1="${cy + offset}" x2="900" y2="${cy + offset}" stroke="${p.deep}" stroke-width="10" stroke-linecap="round"/>`);
    pins.push(`<line x1="1200" y1="${cy + offset}" x2="1240" y2="${cy + offset}" stroke="${p.deep}" stroke-width="10" stroke-linecap="round"/>`);
    pins.push(`<line x1="${cx + offset}" y1="258" x2="${cx + offset}" y2="300" stroke="${p.deep}" stroke-width="10" stroke-linecap="round"/>`);
    pins.push(`<line x1="${cx + offset}" y1="600" x2="${cx + offset}" y2="642" stroke="${p.deep}" stroke-width="10" stroke-linecap="round"/>`);
  }
  const traces = [
    ['M860 342 H818 V284 H800', 800, 284], ['M860 430 H776', 776, 430], ['M860 518 H820 V582 H786', 786, 582],
    ['M1240 342 H1284 V280 H1302', 1302, 280], ['M1240 430 H1326', 1326, 430], ['M1240 518 H1284 V584 H1310', 1310, 584],
    ['M942 258 V218 H890', 890, 218], ['M1162 258 V212 H1222', 1222, 212],
    ['M942 642 V682 H888', 888, 682], ['M1162 642 V686 H1226', 1226, 686],
  ].map(([d, ex, ey]) => `<path d="${d}" fill="none" stroke="${p.deep}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>
    <circle cx="${ex}" cy="${ey}" r="10" fill="${p.light}" stroke="${p.deep}" stroke-width="5"/>`).join('');
  return `
    <circle cx="${cx}" cy="${cy}" r="316" fill="${p.tint}"/>
    <circle cx="${cx}" cy="${cy}" r="316" fill="url(#${p.id}-dots)" opacity="0.42"/>
    <circle cx="${cx}" cy="${cy}" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.8"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, cx - 320, cy + 130, 640, 220, p.deep, 0.14, 24, 2.4)}
      ${traces}
      ${pins.join('')}
      <rect x="900" y="300" width="300" height="300" rx="30" fill="${p.deep}" stroke="${p.light}" stroke-width="8"/>
      <rect x="944" y="344" width="212" height="212" rx="18" fill="${p.bgB}" stroke="${p.tint}" stroke-width="5"/>
      <rect x="996" y="396" width="108" height="108" rx="16" fill="${p.pop}" stroke="${p.deep}" stroke-width="6"/>
      <text x="${cx}" y="472" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="56" font-weight="800" fill="${p.deep}">AI</text>
      <path d="M900 322h44M900 578h44M1156 322h44M1156 578h44" stroke="${p.pop}" stroke-width="8" stroke-linecap="round"/>
    </g>
    ${star(1388, 196, 32, 11, 8, p.pop, p.deep, 5, rnd() * 30)}
    ${star(766, 756, 22, 8, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

function motifRobot(p, rnd) {
  const bob = rnd() * 10;
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.tint}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.42"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.78"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 560, 600, 220, p.deep, 0.16, 24, 2.4)}
      <g transform="translate(0 ${bob.toFixed(1)})">
        <line x1="1052" y1="256" x2="1052" y2="182" stroke="${p.deep}" stroke-width="9" stroke-linecap="round"/>
        <circle cx="1052" cy="170" r="24" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <rect x="864" y="316" width="42" height="92" rx="16" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <rect x="1198" y="316" width="42" height="92" rx="16" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <rect x="900" y="246" width="304" height="230" rx="52" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
        <circle cx="978" cy="352" r="28" fill="${p.deep}"/>
        <circle cx="1126" cy="352" r="28" fill="${p.deep}"/>
        <circle cx="986" cy="342" r="9" fill="${p.light}"/>
        <circle cx="1134" cy="342" r="9" fill="${p.light}"/>
        <rect x="988" y="412" width="128" height="18" rx="9" fill="${p.deep}"/>
        <rect x="1022" y="476" width="60" height="40" fill="${p.deep}"/>
        <rect x="812" y="536" width="62" height="156" rx="30" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
        <rect x="1230" y="536" width="62" height="156" rx="30" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
        <rect x="888" y="520" width="328" height="240" rx="48" fill="${p.deep}" stroke="${p.light}" stroke-width="8"/>
        <rect x="958" y="562" width="188" height="116" rx="20" fill="${p.light}"/>
        <circle cx="1006" cy="620" r="16" fill="${p.pop}"/>
        <circle cx="1052" cy="620" r="16" fill="${p.bgB}"/>
        <circle cx="1098" cy="620" r="16" fill="${p.deep}"/>
      </g>
    </g>
    ${star(1392, 214, 32, 11, 8, p.pop, p.deep, 5, rnd() * 30)}
    <circle cx="752" cy="742" r="20" fill="none" stroke="${p.light}" stroke-width="6"/>
    ${star(752, 196, 24, 9, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

function motifHealth(p, rnd) {
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.pop}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.3"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.74"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 540, 600, 250, p.deep, 0.16, 24, 2.4)}
      <g transform="rotate(-18 870 262)">
        <rect x="790" y="232" width="160" height="62" rx="31" fill="${p.light}" stroke="${p.deep}" stroke-width="7"/>
        <path d="M870 232h0a31 31 0 0 1 0 62h-0z" fill="${p.tint}" stroke="${p.deep}" stroke-width="7"/>
        <line x1="870" y1="234" x2="870" y2="292" stroke="${p.deep}" stroke-width="7"/>
      </g>
      <rect x="892" y="256" width="320" height="320" rx="58" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
      <rect x="972" y="388" width="160" height="58" rx="14" fill="${p.bgB}" stroke="${p.deep}" stroke-width="7"/>
      <rect x="1023" y="337" width="58" height="160" rx="14" fill="${p.bgB}" stroke="${p.deep}" stroke-width="7"/>
      <path d="M772 676 H876 L918 612 L962 728 L1004 566 L1046 692 L1086 650 H1332" fill="none" stroke="${p.light}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="1004" cy="566" r="13" fill="${p.pop}" stroke="${p.deep}" stroke-width="5"/>
    </g>
    ${star(1392, 206, 34, 12, 8, p.light, p.deep, 5, rnd() * 30)}
    <path d="M748 300v44m-22-22h44" stroke="${p.light}" stroke-width="7" stroke-linecap="round"/>
    ${star(760, 752, 22, 8, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

function motifSecurity(p, rnd) {
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.tint}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.42"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.8"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 130, 620, 220, p.deep, 0.14, 24, 2.4)}
      <path d="M1052 170 L1256 244 V468 C1256 612 1162 706 1052 748 C942 706 848 612 848 468 V244 Z" fill="${p.deep}" stroke="${p.light}" stroke-width="8" stroke-linejoin="round"/>
      <path d="M1052 238 L1200 290 V466 C1200 568 1130 640 1052 678 C974 640 904 568 904 466 V290 Z" fill="${p.bgB}" stroke="${p.pop}" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="1052" cy="432" r="46" fill="${p.light}" stroke="${p.deep}" stroke-width="6"/>
      <path d="M1028 460 L1010 566 H1094 L1076 460 Z" fill="${p.light}" stroke="${p.deep}" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="1052" cy="432" r="22" fill="${p.pop}"/>
      <path d="M930 318v36M930 582v36M1174 318v36M1174 582v36" stroke="${p.tint}" stroke-width="7" stroke-linecap="round"/>
    </g>
    ${star(1394, 200, 32, 11, 8, p.pop, p.deep, 5, rnd() * 30)}
    <rect x="738" y="736" width="46" height="38" rx="8" fill="none" stroke="${p.light}" stroke-width="6"/>
    <path d="M748 736v-14a13 13 0 0 1 26 0v14" fill="none" stroke="${p.light}" stroke-width="6"/>
  `;
}

function motifMoney(p, rnd) {
  const bars = [92, 150, 214, 286];
  const barsSvg = bars.map((h, i) => {
    const x = 792 + i * 62;
    const fill = i % 2 === 0 ? p.light : p.deep;
    return `<rect x="${x}" y="${704 - h}" width="46" height="${h}" rx="10" fill="${fill}" stroke="${p.deep}" stroke-width="6"/>`;
  }).join('');
  const cx = 1118;
  const cy = 410;
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.pop}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.3"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.74"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 130, 620, 200, p.deep, 0.16, 24, 2.4)}
      ${barsSvg}
      <path d="M790 322 L880 268 L956 300 L1060 214" fill="none" stroke="${p.light}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M1020 210h44v44" fill="none" stroke="${p.light}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${cx}" cy="${cy}" r="136" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
      <circle cx="${cx}" cy="${cy}" r="108" fill="none" stroke="${p.tint}" stroke-width="7" stroke-dasharray="12 12"/>
      <text x="${cx}" y="${cy + 58}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="164" font-weight="800" fill="${p.deep}">$</text>
      <g>
        <rect x="1182" y="640" width="164" height="38" rx="19" fill="${p.deep}" stroke="${p.light}" stroke-width="5"/>
        <rect x="1182" y="604" width="164" height="38" rx="19" fill="${p.light}" stroke="${p.deep}" stroke-width="5"/>
        <rect x="1182" y="568" width="164" height="38" rx="19" fill="${p.deep}" stroke="${p.light}" stroke-width="5"/>
      </g>
    </g>
    ${star(1394, 196, 34, 12, 8, p.light, p.deep, 5, rnd() * 30)}
    ${star(752, 760, 22, 8, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

function motifChat(p, rnd) {
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.tint}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.42"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.78"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 560, 620, 220, p.deep, 0.15, 24, 2.4)}
      <g transform="rotate(-3 1030 340)">
        <rect x="836" y="212" width="380" height="244" rx="48" fill="${p.deep}" stroke="${p.light}" stroke-width="8"/>
        <path d="M920 450l-18 62 74-56z" fill="${p.deep}" stroke="${p.light}" stroke-width="8" stroke-linejoin="round"/>
        <rect x="882" y="270" width="222" height="22" rx="11" fill="${p.light}" opacity="0.92"/>
        <rect x="882" y="312" width="164" height="22" rx="11" fill="${p.tint}" opacity="0.82"/>
        <rect x="882" y="354" width="120" height="22" rx="11" fill="${p.pop}"/>
      </g>
      <g transform="rotate(3 1150 500)">
        <rect x="1004" y="392" width="312" height="204" rx="46" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
        <path d="M1204 592l44 54 8-58z" fill="${p.light}" stroke="${p.deep}" stroke-width="8" stroke-linejoin="round"/>
        <circle cx="1092" cy="494" r="19" fill="${p.deep}"/>
        <circle cx="1158" cy="494" r="19" fill="${p.bgB}"/>
        <circle cx="1224" cy="494" r="19" fill="${p.pop}" stroke="${p.deep}" stroke-width="5"/>
      </g>
    </g>
    ${star(1392, 200, 34, 12, 8, p.pop, p.deep, 5, rnd() * 30)}
    ${star(762, 236, 24, 9, 4, p.light, p.deep, 4, rnd() * 40)}
    <circle cx="766" cy="742" r="18" fill="${p.pop}" stroke="${p.deep}" stroke-width="5"/>
  `;
}

function motifMedia(p, rnd) {
  const waves = [26, 58, 40, 86, 52, 104, 68, 44, 78, 34, 60, 28];
  const waveSvg = waves.map((h, i) => `<rect x="${812 + i * 42}" y="${708 - h / 2}" width="22" height="${h}" rx="11" fill="${i % 2 === 0 ? p.light : p.deep}"/>`).join('');
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.tint}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.42"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.8"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 120, 620, 200, p.deep, 0.14, 24, 2.4)}
      <g transform="rotate(-6 1010 350)">
        <rect x="806" y="214" width="392" height="262" rx="26" fill="${p.deep}" stroke="${p.light}" stroke-width="7"/>
      </g>
      <g transform="rotate(4 1090 430)">
        <rect x="886" y="288" width="392" height="262" rx="26" fill="${p.light}" stroke="${p.deep}" stroke-width="8"/>
        <rect x="916" y="318" width="332" height="176" rx="16" fill="${p.bgB}"/>
        <circle cx="1206" cy="362" r="24" fill="${p.pop}"/>
        <polygon points="952,494 1040,392 1118,494" fill="${p.pop}"/>
        <polygon points="1060,494 1148,410 1226,494" fill="${p.tint}"/>
        <circle cx="1052" cy="406" r="46" fill="${p.pop}" stroke="${p.deep}" stroke-width="7"/>
        <polygon points="1040,386 1078,406 1040,426" fill="${p.deep}"/>
      </g>
      ${waveSvg}
    </g>
    ${star(1394, 196, 34, 12, 8, p.pop, p.deep, 5, rnd() * 30)}
    ${star(756, 232, 24, 9, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

function motifEducation(p, rnd) {
  const linesLeft = [0, 1, 2].map((i) => `<rect x="866" y="${412 + i * 34}" width="${i === 2 ? 110 : 164}" height="14" rx="7" fill="${p.deep}" opacity="${0.55 - i * 0.1}"/>`).join('');
  const linesRight = [0, 1, 2].map((i) => `<rect x="1084" y="${412 + i * 34}" width="${i === 2 ? 104 : 158}" height="14" rx="7" fill="${p.deep}" opacity="${0.55 - i * 0.1}"/>`).join('');
  return `
    <circle cx="1052" cy="452" r="316" fill="${p.pop}"/>
    <circle cx="1052" cy="452" r="316" fill="url(#${p.id}-dots)" opacity="0.3"/>
    <circle cx="1052" cy="452" r="336" fill="none" stroke="${p.light}" stroke-width="3" stroke-dasharray="4 16" opacity="0.74"/>
    <g clip-path="url(#${p.id}-disc)">
      ${halftone(`${p.id}-ht`, 760, 600, 620, 180, p.deep, 0.16, 24, 2.4)}
      <path d="M1052 612 C982 572 892 572 818 592 V364 C892 344 982 344 1052 384 Z" fill="${p.light}" stroke="${p.deep}" stroke-width="8" stroke-linejoin="round"/>
      <path d="M1052 612 C1122 572 1212 572 1286 592 V364 C1212 344 1122 344 1052 384 Z" fill="${p.light}" stroke="${p.deep}" stroke-width="8" stroke-linejoin="round"/>
      ${linesLeft}
      ${linesRight}
      <polygon points="1052,164 1262,238 1052,312 842,238" fill="${p.deep}" stroke="${p.light}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M956 274 V338 C956 382 1148 382 1148 338 V274" fill="${p.deep}" stroke="${p.light}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M1256 240 L1288 336" fill="none" stroke="${p.light}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="1289" cy="346" r="14" fill="${p.light}" stroke="${p.deep}" stroke-width="5"/>
    </g>
    ${star(1394, 202, 34, 12, 8, p.light, p.deep, 5, rnd() * 30)}
    ${star(752, 748, 22, 8, 4, p.light, p.deep, 4, rnd() * 40)}
  `;
}

/* --------------------------------------------------------------------------
   Subject analysis — keywords decide the scene + on-image chips.
   -------------------------------------------------------------------------- */

const SUBJECT_RULES = [
  {
    scene: 'crypto',
    label: 'Tài sản số & tiền mã hoá',
    keywords: ['BITCOIN', 'BLOCKCHAIN', 'BIẾN ĐỘNG GIÁ'],
    re: /bitcoin|satoshi|ethereum|blockchain|tiền mã hoá|tiền mã hóa|tiền ảo|tiền kỹ thuật số|tiền thuật toán|stablecoin|binance|coinbase|ví (?:điện tử|kỹ thuật số)|khai thác tiền|đào coin|\bcrypto\b|\bnft\b|\bdefi\b/i,
  },
  {
    scene: 'chip',
    label: 'Chip & hạ tầng tính toán',
    keywords: ['CHIP AI', 'BÁN DẪN', 'HẠ TẦNG'],
    re: /bán dẫn|vi mạch|vi xử lý|chip|\bgpu\b|\bhbm\b|wafer|photonic|nvidia|tsmc|semiconductor|data ?center|trung tâm dữ liệu|máy chủ|\bserver\b|hạ tầng tính toán|điện toán lượng tử|máy tính lượng tử|\bquantum\b/i,
  },
  {
    scene: 'robot',
    label: 'Robot & máy móc tự hành',
    keywords: ['ROBOT', 'TỰ HÀNH', 'PHẦN CỨNG'],
    re: /robot|humanoid|máy người|tự hành|xe tự lái|robotaxi|\bdrone\b|máy bay không người lái|robotics|cánh tay máy|máy móc/i,
  },
  {
    scene: 'health',
    label: 'Y tế & chăm sóc sức khoẻ',
    keywords: ['Y TẾ', 'CHẨN ĐOÁN', 'SỨC KHOẺ'],
    re: /y tế|sức khỏe|sức khoẻ|bác sĩ|bệnh viện|thuốc|dược|ung thư|chẩn đoán|lâm sàng|y sinh|gien|gene|medical|health|doctor|hospital|drug|diagnos|clinical|biotech|bệnh nhân/i,
  },
  {
    scene: 'security',
    label: 'An ninh mạng & quyền riêng tư',
    keywords: ['AN NINH MẠNG', 'BẢO MẬT', 'QUYỀN RIÊNG TƯ'],
    re: /bảo mật|an ninh mạng|an ninh|tấn công|hack|lừa đảo|mã độc|phishing|deepfake|dữ liệu cá nhân|quyền riêng tư|rò rỉ|tống tiền|cyber|security|privacy|malware|ransomware|tội phạm mạng|lỗ hổng/i,
  },
  {
    scene: 'law',
    label: 'Chính sách & pháp lý',
    keywords: ['QUY ĐỊNH', 'LUẬT CHƠI', 'GIÁM SÁT'],
    re: /luật|dự luật|quy định|nghị định|quốc hội|chính phủ|chính quyền|cơ quan (?:quản lý|liên bang|có thẩm quyền|lập pháp)|liên minh châu âu|nghị viện|tòa án|vụ kiện|kiện|regulat|legislation|lawsuit|court|ruling|\bban(?:ned)?\b|\bcấm\b|đạo luật|hiến pháp|chính sách|giám sát|thanh tra|quy tắc|quy chuẩn|dự thảo|hạ viện|thượng viện|nghị sĩ|liên bang|antitrust|bản quyền|copyright|điều tra|thanh tra/i,
  },
  {
    scene: 'money',
    label: 'Vốn đầu tư & thị trường',
    keywords: ['GỌI VỐN', 'ĐẦU TƯ', 'THỊ TRƯỜNG'],
    re: /gọi vốn|kêu gọi|huy động vốn|đầu tư|tài trợ|định giá|thương vụ|mua lại|sáp nhập|thâu tóm|cổ phiếu|doanh thu|tỷ đô|tỉ đô|triệu đô|funding|investment|valuation|acquisition|acquire|\bipo\b|billion|million|raises?\b|revenue|market cap|vốn hoá|vốn hóa|nhà đầu tư/i,
  },
  {
    scene: 'chat',
    label: 'Trợ lý AI & hội thoại',
    keywords: ['TRỢ LÝ AI', 'HỘI THOẠI', 'TÁC NHÂN'],
    re: /chatbot|trợ lý|trò chuyện|hội thoại|chatgpt|gemini|claude|\bgpt\b|copilot|assistant|tác nhân|\bagents?\b|agentic|giao diện trò chuyện/i,
  },
  {
    scene: 'media',
    label: 'Nội dung số & sáng tạo',
    keywords: ['SÁNG TẠO', 'HÌNH ẢNH', 'ÂM THANH'],
    re: /tạo ảnh|tạo video|tạo nhạc|âm thanh|giọng nói|text-to-|image|video|audio|voice|music|phim|sáng tạo|đồ họa|đồ hoạ|render|streaming|phát sóng|phát trực tuyến|streamer|truyền hình|broadcast|livestream|khán giả|người xem|quảng cáo|nội dung số|hình ảnh|video ngắn/i,
  },
  {
    scene: 'education',
    label: 'Giáo dục & đào tạo',
    keywords: ['GIÁO DỤC', 'ĐÀO TẠO', 'HỌC TẬP'],
    re: /giáo dục|trường học|sinh viên|học sinh|đại học|đào tạo|bài giảng|education|school|student|university|học tập|giảng viên|giáo viên/i,
  },
  {
    scene: 'models',
    label: 'Mô hình & nghiên cứu',
    keywords: ['MÔ HÌNH AI', 'NGHIÊN CỨU', 'BENCHMARK'],
    re: /mô hình ngôn ngữ|mô hình|\bllm\b|nghiên cứu|benchmark|toán học|suy luận|huấn luyện|thuật toán|model|research|reasoning|training|neural|transformer|thử nghiệm/i,
  },
  {
    scene: 'society',
    label: 'Xã hội & con người',
    keywords: ['XÃ HỘI', 'CON NGƯỜI', 'ĐỜI SỐNG'],
    re: /cộng đồng|người dùng|xã hội|văn hoá|văn hóa|nghệ thuật|công việc|việc làm|đời sống|con người|tâm lý|tôn giáo|lao động|society|culture|people|human|work|job|giáo viên|học sinh|bệnh nhân/i,
  },
];

const CATEGORY_SCENE = { models: 'models', products: 'products', bigtech: 'bigtech', policy: 'law', society: 'society' };
const CATEGORY_CHIPS = {
  models: ['MÔ HÌNH AI', 'NGHIÊN CỨU', 'BENCHMARK'],
  products: ['SẢN PHẨM', 'ỨNG DỤNG', 'RA MẮT'],
  bigtech: ['BIG TECH', 'THỊ TRƯỜNG', 'HẠ TẦNG'],
  policy: ['CHÍNH SÁCH', 'PHÁP LÝ', 'AN TOÀN'],
  society: ['XÃ HỘI', 'CON NGƯỜI', 'VĂN HOÁ'],
};

function countHits(re, text) {
  if (!text) return 0;
  const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
  const global = new RegExp(re.source, flags);
  return (text.match(global) || []).length;
}

/**
 * Pick the scene and caption chips that best describe what the story is about.
 * Title hits weigh most, then the dek, then the body (capped so long articles
 * do not drown the headline's subject).
 */
export function analyzeSubject({ title = '', dek = '', text = '', category = 'products' } = {}) {
  const titleLow = String(title || '').toLowerCase();
  const dekLow = String(dek || '').toLowerCase();
  const bodyLow = String(text || '').toLowerCase().slice(0, 7000);
  let best = null;
  let bestScore = 0;
  for (const rule of SUBJECT_RULES) {
    const score = countHits(rule.re, titleLow) * 4
      + countHits(rule.re, dekLow) * 2
      + Math.min(countHits(rule.re, bodyLow), 6);
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }
  if (best && bestScore >= 2) {
    return { scene: best.scene, label: best.label, keywords: best.keywords.slice(0, 2) };
  }
  const cat = CATEGORIES.find((item) => item.id === category) || CATEGORIES[1];
  return {
    scene: CATEGORY_SCENE[cat.id] || 'products',
    label: cat.name,
    keywords: (CATEGORY_CHIPS[cat.id] || CATEGORY_CHIPS.products).slice(0, 2),
  };
}

const MOTIFS = {
  models: motifModels,
  products: motifProducts,
  bigtech: motifBigTech,
  policy: motifPolicy,
  law: motifPolicy,
  society: motifSociety,
  crypto: motifCrypto,
  chip: motifChip,
  robot: motifRobot,
  health: motifHealth,
  security: motifSecurity,
  money: motifMoney,
  chat: motifChat,
  media: motifMedia,
  education: motifEducation,
};

function fitText(text, maxLength, fontPx) {
  const maxUnits = Math.floor((1180 - 64 * 2 - 48) / fontPx);
  if (text.length <= maxUnits) return text;
  return `${text.slice(0, Math.max(4, maxUnits - 1)).trimEnd()}…`;
}

/**
 * Build an editable SVG string for one article. The scene follows the
 * article's subject (crypto, chip, health…) and falls back to its topic.
 */
export function buildIllustration({ id, title = '', dek = '', text = '', category = 'products', lang = 'en', subject = null }) {
  const cat = CATEGORIES.find((item) => item.id === category) || CATEGORIES[1];
  const base = PALETTES[cat.id] || PALETTES.products;
  const prefix = `il${hashHex(`${id}|${title}|${cat.id}`, 8)}`;
  const p = { ...base, id: prefix };
  const info = subject || analyzeSubject({ title, dek, text, category: cat.id });
  const scene = MOTIFS[info.scene] ? info.scene : (CATEGORY_SCENE[cat.id] || 'products');
  const rnd = mulberry32(parseInt(hashHex(`${id}|${title}`, 8), 16));
  const badge = LANG_BADGES[lang] || 'EN → VI';
  const badgeText = `MINH HỌA TỰ ĐỘNG · ${badge}`;
  const cjkChars = (badge.match(/[\u3000-\u9fff\uac00-\ud7af]/g) || []).length;
  const badgeWidth = Math.round(62 + (badgeText.length - cjkChars) * 12.2 + cjkChars * 23);
  const motif = (MOTIFS[scene] || MOTIFS.products)(p, rnd);
  const categoryLine = fitText(cat.short || cat.name, 11, 100);
  // On-image subject chips: scene label first, then up to two topic keywords.
  const chipTexts = [info.label, ...(info.keywords || []).slice(0, 2)].filter(Boolean).map((t) => fitText(String(t).toUpperCase(), 30, 21));
  const chipSvg = chipTexts.map((label, index) => {
    const width = Math.round(52 + label.length * 14.2);
    const y = 160 + index * 62;
    return `<rect x="64" y="${y}" width="${width}" height="46" rx="23" fill="none" stroke="${p.light}" stroke-width="2.5" opacity="0.72"/>
      <circle cx="90" cy="${y + 23}" r="6" fill="${p.pop}"/>
      <text x="106" y="${y + 31}" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="1.4" fill="${p.light}">${escapeXml(label)}</text>`;
  }).join('\n    ');
  const focusLine = fitText(`TRỌNG TÂM · ${info.label.toUpperCase()}`, 46, 19);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${prefix}-title ${prefix}-desc">
  <title id="${prefix}-title">Minh họa cho bài viết: ${escapeXml(info.label)}</title>
  <desc id="${prefix}-desc">Hình minh họa biên tập tự tạo bởi AI Thời Đại cho chủ đề ${escapeXml(info.label)}, ngôn ngữ nguồn ${escapeXml(badge)}.</desc>
  <defs>
    <linearGradient id="${prefix}-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bgB}"/>
      <stop offset="1" stop-color="${p.bgA}"/>
    </linearGradient>
    <radialGradient id="${prefix}-glow" cx="0.78" cy="0.36" r="0.72">
      <stop offset="0" stop-color="${p.tint}" stop-opacity="0.3"/>
      <stop offset="1" stop-color="${p.deep}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${prefix}-orb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.pop}"/>
      <stop offset="1" stop-color="${p.light}"/>
    </linearGradient>
    <linearGradient id="${prefix}-card" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.light}"/>
      <stop offset="1" stop-color="${p.tint}"/>
    </linearGradient>
    <pattern id="${prefix}-dots" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
      <circle cx="6" cy="6" r="2.6" fill="${p.deep}" opacity="0.32"/>
    </pattern>
    <clipPath id="${prefix}-disc">
      <circle cx="1050" cy="452" r="338"/>
    </clipPath>
    <filter id="${prefix}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed="${Math.floor(rnd() * 90) + 1}" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.11"/></feComponentTransfer>
    </filter>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#${prefix}-bg)"/>
  <rect width="${W}" height="${H}" fill="url(#${prefix}-glow)"/>
  ${halftone(`${prefix}-bgdots`, 0, 0, W, H, p.light, 0.06, 28, 2)}

  <!-- Left editorial column -->
  <g>
    <rect x="64" y="66" width="${badgeWidth}" height="54" rx="27" fill="${p.light}" opacity="0.96"/>
    <text x="${64 + 28}" y="101" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="1.2" fill="${p.deep}">${escapeXml(badgeText)}</text>
    ${chipSvg}
    <line x1="64" y1="470" x2="164" y2="470" stroke="${p.light}" stroke-width="6"/>
    <text x="64" y="518" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="5" fill="${p.tint}">CHUYÊN MỤC</text>
    <text x="58" y="638" font-family="Georgia, 'Times New Roman', serif" font-size="100" font-weight="700" letter-spacing="-2" fill="${p.light}">${escapeXml(categoryLine)}</text>
    <text x="64" y="710" font-family="Georgia, 'Times New Roman', serif" font-size="46" font-weight="700" fill="${p.light}">AI Thời Đại</text>
    <text x="64" y="748" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="19" font-weight="600" letter-spacing="3.4" fill="${p.tint}">NHẬT BÁO TRÍ TUỆ NHÂN TẠO</text>
    <line x1="64" y1="782" x2="640" y2="782" stroke="${p.light}" stroke-width="2" opacity="0.4"/>
    <text x="64" y="820" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="1.6" fill="${p.light}" opacity="0.86">${escapeXml(focusLine)}</text>
  </g>

  <!-- Topic motif -->
  ${motif}

  <!-- Print registration marks + grain -->
  <g stroke="${p.light}" stroke-width="2.5" opacity="0.65">
    <path d="M1510 44h30m-15-15v30M44 836h30m-15-15v30M1510 836h30m-15-15v30"/>
  </g>
  <rect width="${W}" height="${H}" filter="url(#${prefix}-grain)" opacity="0.55"/>
</svg>
`;
}
