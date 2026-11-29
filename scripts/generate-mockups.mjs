#!/usr/bin/env node
/**
 * Generates original, flat-vector apparel mockups (white garment, transparent background) for the customization editor.
 *
 *   node scripts/generate-mockups.mjs            fill every EMPTY customize/ folder of the apparel categories
 *   node scripts/generate-mockups.mjs --force    also overwrite folders that only contain generated mockups
 *   node scripts/generate-mockups.mjs --dry      list what would be generated, write nothing
 *   node scripts/generate-mockups.mjs --only=short-sleeve-v-neck-tshirt   one product (implies --force for it)
 *
 * Output per product: assets/<Category>/products/<product>/customize/{front,back,rightside,leftside}.png
 * (headwear such as beanies/chef hats and aprons get fewer views). The editor sorts these into front/back/right/left.
 * Folders that already hold pictures you added by hand are never touched (a `.generated` marker identifies ours).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.join(process.cwd(), 'assets');
const CATEGORIES = ['Tshirt&polos', 'Hoodies&jackets', 'Jerseys&sportswear', 'Uniforms&workwear', 'Caps&hats'];
const SIZE = 1000;
const MARKER = '.generated';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const DRY = args.includes('--dry');
const ONLY = args.find((a) => a.startsWith('--only='))?.slice(7).toLowerCase();
const PREVIEW = args.find((a) => a.startsWith('--out='))?.slice(6); // write <product>-<view>.png into this folder instead of assets/

/* ------------------------------------------------------------------ product -> garment spec */

function specFor(slug) {
  const s = slug.toLowerCase();
  const has = (re) => re.test(s);
  // headwear
  if (has(/chef-hat/)) return { kind: 'chefhat' };
  if (has(/swimming-cap/)) return { kind: 'beanie', cuff: false };
  if (has(/beanie/)) return { kind: 'beanie', cuff: true };
  if (has(/bucket-hat/)) return { kind: 'bucket' };
  if (has(/visor/)) return { kind: 'visor' };
  if (has(/(^|-)cap$|-hat$/)) return { kind: 'cap', trucker: has(/trucker/) };
  // workwear
  if (has(/waist-apron/)) return { kind: 'apron', waist: true };
  if (has(/apron/)) return { kind: 'apron' };
  if (has(/coverall/)) return { kind: 'coverall' };
  if (has(/abaya/)) return top({ sleeve: 'long', neck: 'v', hem: 965, hemW: 270, depthV: 300 });
  if (has(/lab-coat/)) return top({ sleeve: 'long', neck: 'lapel', hem: 960, hemW: 225, placket: 'buttons', pocket: 'hips', lapelDepth: 400 });
  if (has(/chef-coat/)) return top({ sleeve: 'long', neck: 'stand', hem: 900, placket: 'double' });
  if (has(/blazer/)) return top({ sleeve: 'long', neck: 'lapel', hem: 860, placket: 'blazer', pocket: 'hips', lapelDepth: 470 });
  if (has(/vest/)) return top({ sleeve: 'none', neck: has(/safety/) ? 'v' : 'stand', placket: 'zip', stripes: has(/safety/), quilted: has(/puffer/), depthV: 330 });
  // bottoms
  if (has(/shorts/)) return { kind: 'pants', length: 'shorts' };
  if (has(/leggings/)) return { kind: 'pants', length: 'long', slim: true, noFly: true };
  if (has(/joggers/)) return { kind: 'pants', length: 'long', cuffs: true, noFly: true };
  if (has(/trouser|pants/)) return { kind: 'pants', length: 'long', cargo: has(/cargo/) };
  // tops
  if (has(/hoodie/)) return top({ sleeve: has(/sleeveless/) ? 'none' : 'long', neck: 'hood', placket: has(/zip/) ? 'zip' : null, pocket: has(/zip/) ? 'split' : 'kangaroo', rib: true, hem: has(/crop/) ? 680 : 880, wide: has(/oversize/) ? 1.08 : 1, strings: !has(/stringless/) });
  if (has(/quarter-zip|quater-zip/)) return top({ sleeve: 'long', neck: 'stand', placket: 'quarterzip', rib: true });
  if (has(/sweatshirt/)) return top({ sleeve: 'long', neck: 'crew', rib: true, wide: has(/oversize/) ? 1.08 : 1 });
  if (has(/jacket|tracksuit/)) return top({ sleeve: 'long', neck: 'stand', placket: 'zip', rib: has(/bomber|varsity/), pocket: 'hips', piping: has(/piping|tracksuit/), quilted: false });
  if (has(/netball.*dress/)) return top({ sleeve: 'none', neck: 'scoop', hem: 940, hemW: 250 });
  if (has(/sleeveless-polo/)) return top({ sleeve: 'none', neck: 'polo', placket: 'polo' });
  if (has(/tank|bibs|basketball-jersey/)) return top({ sleeve: 'none', neck: 'scoop', wide: has(/muscle/) ? 1.04 : 1 });
  if (has(/polo|cricket-jersey/)) return top({ sleeve: has(/long-sleeve|full-sleeve/) ? 'long' : 'short', neck: 'polo', placket: has(/zipper/) ? 'polozip' : 'polo', pocket: has(/pocket/) ? 'chest' : null, tipped: has(/twin-tipped|ringer/) });
  if (has(/t-shirt|tshirt|jersey|scrub|tee|crop-top/) && !has(/baseball-jersey-shirt/)) {
    return top({
      sleeve: has(/long-sleeve/) ? 'long' : 'short',
      neck: has(/v-neck|scrub/) ? 'v' : 'crew',
      hem: has(/crop/) ? 650 : 880,
      pocket: has(/pocket/) || has(/scrub/) ? 'chest' : null,
      raglan: has(/raglan/), ringer: has(/ringer/), placket: has(/cycling/) ? 'quarterzip' : null,
      wide: has(/oversize|heavy-oversized/) ? 1.1 : has(/slim/) ? 0.93 : 1, curved: has(/curved-hem/),
    });
  }
  if (has(/shirt|housekeeping/)) return top({ sleeve: has(/formal|office/) ? 'long' : 'short', neck: 'shirt', placket: 'buttons', pocket: has(/pocket|security/) ? 'chest' : null, curved: true });
  return null; // not a garment (lanyards, badges, bags, bottles, balls ...)
}

function top(o) {
  return { kind: 'top', sleeve: 'short', neck: 'crew', hem: 880, hemW: null, placket: null, pocket: null, rib: false, wide: 1, ...o };
}

/* ------------------------------------------------------------------ drawing helpers */

const INK = '#c4c4c4'; // outline
const SEAM = '#dadada'; // seams, folds
const SHADE = '#ececec'; // inside of garment
const MIRROR = `transform="translate(${SIZE},0) scale(-1,1)"`;

const defs = `
<defs>
  <linearGradient id="gH" gradientUnits="userSpaceOnUse" x1="500" y1="0" x2="780" y2="0">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f8f8f8"/><stop offset="1" stop-color="#ececec"/>
  </linearGradient>
  <linearGradient id="gS" gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="680" y2="0">
    <stop offset="0" stop-color="#e9e9e9"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#f1f1f1"/>
  </linearGradient>
  <linearGradient id="gV" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="700">
    <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ededed"/>
  </linearGradient>
  <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>`;

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${defs}${body}</svg>`;
const shape = (d, fill = 'url(#gH)', extra = '') => `<path d="${d}" fill="${fill}" ${/stroke=/.test(extra) ? '' : `stroke="${INK}" `}stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const line = (d, color = SEAM, w = 2.5, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dash = (d) => line(d, '#d0d0d0', 2, 'stroke-dasharray="7 6"');
const both = (inner) => `<g>${inner}</g><g ${MIRROR}>${inner}</g>`;
const shadow = (cx, cy, rx, ry = 22) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".07" filter="url(#soft)"/>`;
const button = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f4f4" stroke="${INK}" stroke-width="2"/>`;
const zip = (y1, y2, x = 500) => `${line(`M${x} ${y1} L${x} ${y2}`, '#b9b9b9', 4)}${line(`M${x} ${y1} L${x} ${y2}`, '#e2e2e2', 1.5, 'stroke-dasharray="2 4"')}<rect x="${x - 6}" y="${y1 + 4}" width="12" height="26" rx="4" fill="#d9d9d9" stroke="#aaa" stroke-width="2"/>`;

/* ------------------------------------------------------------------ tops (tees, polos, shirts, hoodies, jackets ...) */

/** Right half of the garment outline (x >= 500), from the neck at the centre line round to the hem at the centre line. */
function topHalf(o, view) {
  const w = o.wide;
  const X = (dx) => 500 + dx * w;
  const neckX = o.neck === 'scoop' ? 615 : o.neck === 'hood' ? 590 : 578;
  const neckY = 138;
  const front = view === 'front';
  const depth = !front ? (o.neck === 'scoop' ? 190 : 158)
    : o.neck === 'v' ? (o.depthV ?? 290) : o.neck === 'scoop' ? 270 : o.neck === 'lapel' ? 200 : o.neck === 'stand' ? 182 : o.neck === 'polo' || o.neck === 'shirt' ? 196 : 212;
  const neck = o.neck === 'v' && front ? `M500 ${depth} L${neckX} ${neckY}` : `M500 ${depth} C${500 + 50} ${depth}, ${neckX - 4} ${depth - 35}, ${neckX} ${neckY}`;
  const hem = o.hem;
  const hemX = 500 + (o.hemW ?? 192) * w;
  const armY = 360;
  const armX = X(180);
  let arm;
  if (o.sleeve === 'none') {
    const strap = o.neck === 'scoop' ? 660 : X(205);
    arm = `L${strap} ${neckY + 12} C${strap + 4} 250, ${armX + 18} 330, ${armX} ${armY + 30}`;
  } else if (o.sleeve === 'short') {
    arm = `L${X(205)} 172 C${X(260)} 200, ${X(320)} 290, ${X(355)} 345 L${X(280)} 398 C${X(260)} 380, ${X(222)} 366, ${armX} ${armY}`;
  } else {
    arm = `L${X(205)} 172 C${X(255)} 205, ${X(290)} 330, ${X(305)} 470 L${X(330)} 780 L${X(255)} 790 L${X(220)} 470 C${X(205)} 420, ${X(195)} 390, ${armX} ${armY}`;
  }
  const curve = o.curved ? 26 : 8;
  return `${neck} ${arm} C${armX - 4} 520, ${hemX - 6} ${hem - 220}, ${hemX} ${hem} Q${(hemX + 500) / 2 + 30} ${hem + curve}, 500 ${hem + curve}`;
}

function sleeveDetails(o) {
  const w = o.wide;
  const X = (dx) => 500 + dx * w;
  let out = '';
  if (o.sleeve === 'short') {
    out += line(`M${X(343)} 353 L${X(272)} 403`, o.ringer || o.tipped ? '#bdbdbd' : SEAM, o.ringer || o.tipped ? 10 : 2.5);
    out += o.raglan ? line(`M${X(80)} 190 C${X(130)} 260, ${X(160)} 320, ${X(180)} 360`) : line(`M${X(205)} 175 C${X(200)} 240, ${X(190)} 310, ${X(180)} 358`);
  } else if (o.sleeve === 'long') {
    out += o.raglan ? line(`M${X(80)} 190 C${X(130)} 260, ${X(160)} 320, ${X(180)} 360`) : line(`M${X(205)} 175 C${X(200)} 240, ${X(190)} 310, ${X(180)} 358`);
    out += line(`M${X(328)} ${o.rib ? 735 : 760} L${X(256)} ${o.rib ? 745 : 770}`, SEAM, 2.5);
    if (o.rib) for (let i = 0; i < 5; i++) out += line(`M${X(262 + i * 14)} ${749 - i * 1.4} L${X(264 + i * 14)} ${786 - i * 1.4}`, '#e4e4e4', 1.5);
    out += line(`M${X(265)} 520 C${X(275)} 560, ${X(272)} 600, ${X(282)} 640`, '#e6e6e6', 2); // fold
  }
  if (o.piping) out += line(o.sleeve === 'long' ? `M${X(215)} 182 C${X(265)} 230, ${X(300)} 380, ${X(318)} 776` : '', '#c8c8c8', 6);
  return out;
}

function hemDetails(o) {
  const hemX = 500 + (o.hemW ?? 192) * o.wide;
  const curve = o.curved ? 26 : 8;
  if (o.rib) {
    let r = line(`M${hemX - 3} ${o.hem - 42} Q${(hemX + 500) / 2 + 30} ${o.hem - 42 + curve}, 500 ${o.hem - 42 + curve}`);
    for (let x = 512; x < hemX - 6; x += 18) r += line(`M${x} ${o.hem - 36 + curve * (1 - (x - 500) / (hemX - 500))} L${x} ${o.hem - 4 + curve * (1 - (x - 500) / (hemX - 500))}`, '#e6e6e6', 1.5);
    return r;
  }
  return dash(`M${hemX - 3} ${o.hem - 24} Q${(hemX + 500) / 2 + 30} ${o.hem - 24 + curve}, 500 ${o.hem - 24 + curve}`);
}

function topFront(o) {
  const half = topHalf(o, 'front');
  let body = '';
  // garment body: fill both halves (no centre seam), then outline each half
  body += both(shape(`${half} Z`, 'url(#gH)', 'stroke="none"'));
  body += both(line(half, INK, 3));
  body += both(sleeveDetails(o) + hemDetails(o) + line('M640 420 C650 520, 640 640, 655 760', '#efefef', 3));

  // neck / collar
  const n = o.neck;
  if (n === 'crew' || n === 'v' || n === 'scoop') {
    const nx = n === 'scoop' ? 615 : 578;
    const d = n === 'v' ? (o.depthV ?? 290) : n === 'scoop' ? 270 : 212;
    const frontCurve = n === 'v' ? `L500 ${d} L${1000 - nx} 138` : `C${nx - 4} ${d - 35}, 550 ${d}, 500 ${d} C450 ${d}, ${1000 - nx + 4} ${d - 35}, ${1000 - nx} 138`;
    body += shape(`M${1000 - nx} 138 Q500 172 ${nx} 138 ${frontCurve} Z`, SHADE); // inside back of the neck
    const band = n === 'v' ? `M${1000 - nx + 14} 140 L500 ${d - 22} L${nx - 14} 140` : `M${1000 - nx + 14} 140 C${1000 - nx + 18} ${d - 52}, 450 ${d - 18}, 500 ${d - 18} C550 ${d - 18}, ${nx - 18} ${d - 52}, ${nx - 14} 140`;
    body += line(band, o.ringer ? '#bdbdbd' : SEAM, o.ringer ? 14 : 2.5);
  } else if (n === 'polo' || n === 'shirt') {
    body += shape('M420 138 Q500 100 580 138 Q500 170 420 138 Z', SHADE);
    body += both(shape(`M500 ${n === 'shirt' ? 200 : 196} L582 134 L${n === 'shirt' ? 628 : 618} 168 L${n === 'shirt' ? 566 : 556} ${n === 'shirt' ? 268 : 252} Z`, '#fbfbfb'));
    if (o.tipped) body += both(line('M512 210 L584 150', '#bdbdbd', 4) + line('M524 222 L592 160', '#bdbdbd', 4));
  } else if (n === 'stand') {
    body += shape('M418 140 L424 98 Q500 84 576 98 L582 140 C562 176, 532 184, 500 184 C468 184, 438 176, 418 140 Z', '#fbfbfb');
    body += shape('M424 98 Q500 84 576 98 Q500 118 424 98 Z', SHADE);
  } else if (n === 'hood') {
    body += shape('M380 182 C380 110, 440 88, 500 88 C560 88, 620 110, 620 182 C600 232, 548 258, 500 268 C452 258, 400 232, 380 182 Z', '#fbfbfb');
    body += shape('M420 172 C432 132, 568 132, 580 172 C566 212, 530 234, 500 244 C470 234, 434 212, 420 172 Z', SHADE);
    if (o.strings) body += both(line('M522 246 C526 300, 524 340, 528 390', '#cfcfcf', 4) + `<rect x="522" y="388" width="12" height="20" rx="3" fill="#e6e6e6" stroke="#bbb" stroke-width="2"/>`);
  } else if (n === 'lapel') {
    const d = o.lapelDepth ?? 450;
    body += shape(`M420 138 Q500 112 580 138 L500 ${d} Z`, SHADE);
    body += both(shape(`M500 ${d} L578 136 L612 176 L586 250 L622 268 L540 ${d - 40} Z`, '#fbfbfb'));
  }

  // plackets & closures
  const p = o.placket;
  if (p === 'polo') { body += shape('M484 200 L516 200 L516 372 L484 372 Z', '#fbfbfb'); body += button(500, 250) + button(500, 320); }
  if (p === 'polozip') body += zip(200, 360);
  if (p === 'buttons') { const top0 = o.neck === 'lapel' ? (o.lapelDepth ?? 400) + 20 : 210; body += line(`M486 ${top0} L486 ${o.hem}`) + line(`M514 ${top0} L514 ${o.hem}`); for (let y = top0 + 30; y < o.hem - 30; y += 92) body += button(500, y); }
  if (p === 'double') for (let y = 260; y < 700; y += 105) body += button(440, y, 9) + button(560, y, 9);
  if (p === 'blazer') body += button(512, 560, 10) + button(512, 650, 10) + line('M500 470 L500 860');
  if (p === 'zip') body += zip(o.neck === 'stand' ? 100 : o.neck === 'hood' ? 250 : 200, o.hem + (o.curved ? 26 : 8));
  if (p === 'quarterzip') body += zip(o.neck === 'stand' ? 100 : 205, 400);

  // pockets
  const pk = o.pocket;
  if (pk === 'chest') body += shape('M560 300 L650 300 L650 392 Q605 408 560 392 Z', 'none') + dash('M566 312 L644 312');
  if (pk === 'kangaroo') body += shape(`M372 ${o.hem - 70} L398 ${o.hem - 250} Q500 ${o.hem - 268} 602 ${o.hem - 250} L628 ${o.hem - 70}`, 'none');
  if (pk === 'split') body += both(line(`M548 ${o.hem - 230} C560 ${o.hem - 200}, 590 ${o.hem - 120}, 640 ${o.hem - 80}`, INK, 3));
  if (pk === 'hips') body += both(line(`M560 ${o.hem - 230} L640 ${o.hem - 245}`, INK, 3));

  // extras
  if (o.stripes) body += reflective(half);
  if (o.quilted) for (let y = 250; y < o.hem - 30; y += 80) body += both(line(`M512 ${y} Q600 ${y + 10} 676 ${y}`, '#e2e2e2', 2.5));
  if (o.piping && o.sleeve !== 'long') body += both(line('M590 150 L680 860', '#c8c8c8', 6));
  return svg(shadow(500, o.hem + 34, 220 * o.wide) + body);
}

function reflective(half) {
  const id = 'clip' + Math.random().toString(36).slice(2, 8);
  const bands = '<rect x="300" y="590" width="400" height="34" fill="#dedede"/><rect x="300" y="690" width="400" height="34" fill="#dedede"/><rect x="545" y="140" width="34" height="460" fill="#dedede"/><rect x="421" y="140" width="34" height="460" fill="#dedede"/>';
  return `<clipPath id="${id}"><path d="${half} Z"/><path d="${half} Z" ${MIRROR}/></clipPath><g clip-path="url(#${id})" opacity=".9">${bands}</g>`;
}

function topBack(o) {
  const b = { ...o, neck: o.neck === 'v' || o.neck === 'lapel' ? 'crew' : o.neck };
  const half = topHalf(b, 'back');
  let body = both(shape(`${half} Z`, 'url(#gH)', 'stroke="none"')) + both(line(half, INK, 3));
  body += both(sleeveDetails(o) + hemDetails(o) + line('M640 420 C650 520, 640 640, 655 760', '#efefef', 3));
  if (o.neck === 'hood') {
    body += shape('M396 150 C372 260, 420 352, 500 366 C580 352, 628 260, 604 150 Q500 118 396 150 Z', '#fbfbfb');
    body += line('M500 132 L500 364');
  } else if (o.neck === 'polo' || o.neck === 'shirt' || o.neck === 'lapel') {
    body += shape('M416 140 Q500 120 584 140 L588 172 Q500 190 412 172 Z', '#fbfbfb');
    if (o.neck === 'shirt') body += line('M390 230 Q500 250 610 230');
  } else if (o.neck === 'stand') {
    body += shape('M418 140 L424 98 Q500 88 576 98 L582 140 Q500 160 418 140 Z', '#fbfbfb');
  } else {
    body += line(`M${o.neck === 'scoop' ? 400 : 434} 144 Q500 ${o.neck === 'scoop' ? 176 : 148} ${o.neck === 'scoop' ? 600 : 566} 144`, SEAM, 2.5);
  }
  if (o.stripes) body += reflective(half);
  if (o.quilted) for (let y = 250; y < o.hem - 30; y += 80) body += both(line(`M506 ${y} Q600 ${y + 10} 676 ${y}`, '#e2e2e2', 2.5));
  return svg(shadow(500, o.hem + 34, 220 * o.wide) + body);
}

/** Right-side profile (the garment front faces right); the left view is its mirror image. */
function topSide(o) {
  const w = 0.94 + (o.wide - 1);
  const X = (x) => 500 + (x - 500) * w;
  const hem = o.hem;
  let body = '';
  if (o.neck === 'hood') body += shape(`M${X(430)} 146 C${X(330)} 150, ${X(318)} 330, ${X(372)} 372 L${X(398)} 240 Z`, '#f6f6f6');
  const torso = `M${X(430)} 142 C${X(395)} 152, ${X(378)} 200, ${X(374)} 270 C${X(370)} 450, ${X(374)} 700, ${X(380)} ${hem} Q${X(500)} ${hem + 12} ${X(625)} ${hem} C${X(628)} 700, ${X(632)} 450, ${X(628)} 300 C${X(626)} 240, ${X(600)} 200, ${X(566)} ${o.neck === 'v' || o.neck === 'lapel' ? 200 : 178} Z`;
  body += shape(torso, 'url(#gS)');
  body += line(`M${X(430)} 142 Q${X(500)} 140 ${X(566)} ${o.neck === 'v' || o.neck === 'lapel' ? 200 : 178}`, SEAM, o.ringer ? 12 : 3);
  if (o.neck === 'polo' || o.neck === 'shirt' || o.neck === 'stand' || o.neck === 'lapel') body += shape(`M${X(426)} 146 L${X(432)} 104 L${X(548)} 140 L${X(572)} 186 Z`, '#fbfbfb');
  if (o.sleeve === 'short') {
    body += shape(`M${X(438)} 162 C${X(520)} 146, ${X(582)} 186, ${X(588)} 252 L${X(594)} 358 L${X(468)} 378 C${X(452)} 320, ${X(444)} 250, ${X(438)} 162 Z`, '#fdfdfd');
    body += line(`M${X(470)} 362 L${X(592)} 343`, o.ringer || o.tipped ? '#bdbdbd' : SEAM, o.ringer || o.tipped ? 10 : 2.5);
  } else if (o.sleeve === 'long') {
    body += shape(`M${X(438)} 162 C${X(520)} 146, ${X(582)} 186, ${X(588)} 252 L${X(578)} 790 L${X(478)} 796 C${X(466)} 600, ${X(450)} 380, ${X(438)} 162 Z`, '#fdfdfd');
    body += line(`M${X(479)} ${o.rib ? 748 : 770} L${X(579)} ${o.rib ? 744 : 766}`);
    body += line(`M${X(520)} 430 C${X(540)} 470, ${X(530)} 520, ${X(548)} 560`, '#e4e4e4', 2);
    if (o.piping) body += line(`M${X(470)} 170 C${X(500)} 300, ${X(512)} 600, ${X(528)} 790`, '#c8c8c8', 6);
  } else {
    body += shape(`M${X(500)} 200 C${X(560)} 210, ${X(570)} 330, ${X(548)} 400 C${X(520)} 420, ${X(470)} 410, ${X(458)} 370 C${X(448)} 300, ${X(460)} 210, ${X(500)} 200 Z`, SHADE);
  }
  body += o.rib ? line(`M${X(380)} ${hem - 42} Q${X(500)} ${hem - 30} ${X(625)} ${hem - 42}`) : dash(`M${X(380)} ${hem - 24} Q${X(500)} ${hem - 12} ${X(625)} ${hem - 24}`);
  if (o.placket === 'zip' || o.placket === 'buttons') body += line(`M${X(624)} 200 L${X(624)} ${hem}`, '#cfcfcf', 4);
  if (o.stripes) body += `<rect x="${X(374)}" y="590" width="${X(628) - X(374)}" height="34" fill="#dedede" opacity=".9"/><rect x="${X(374)}" y="690" width="${X(628) - X(374)}" height="34" fill="#dedede" opacity=".9"/>`;
  return svg(shadow(500, hem + 34, 150) + body);
}

/* ------------------------------------------------------------------ bottoms */

function pantsHalf(o) {
  const long = o.length === 'long';
  const legOut = o.slim ? 640 : 662;
  const legIn = o.slim ? 540 : 528;
  const end = long ? 930 : 560;
  return `M500 120 L690 120 L${o.slim ? 698 : 706} 380 L${long ? legOut : 712} ${end} L${long ? legIn : 520} ${end} L505 ${long ? 455 : 450} L500 ${long ? 455 : 450}`;
}

function pantsFront(o, back = false) {
  const half = pantsHalf(o);
  const long = o.length === 'long';
  const end = long ? 930 : 560;
  let b = both(shape(`${half} Z`, 'url(#gH)', 'stroke="none"')) + both(line(half, INK, 3));
  b += both(line('M500 176 L690 176'));
  if (o.cuffs) b += both(line(`M${o.slim ? 638 : 660} ${end - 46} L${o.slim ? 541 : 529} ${end - 46}`));
  else b += both(dash(`M${long ? 662 : 711} ${end - 22} L${long ? 529 : 521} ${end - 22}`));
  b += both(line(`M600 ${long ? 480 : 380} C596 ${long ? 640 : 450}, 604 ${long ? 780 : 500}, 600 ${end}`, '#ececec', 3)); // crease
  if (!back) {
    if (!o.noFly) b += line('M500 180 L500 330 Q505 360 530 340 L530 180', SEAM, 2.5);
    if (!o.noFly) b += both(line('M612 176 C640 240, 680 260, 700 270', INK, 3));
    if (o.cargo) b += both(shape('M640 470 L700 470 L698 590 L640 590 Z', 'none') + line('M640 492 L700 492'));
  } else {
    b += both(line('M500 176 L690 220', SEAM, 2.5) + shape('M550 250 L650 236 L654 330 L604 350 L556 336 Z', 'none'));
  }
  if (o.cuffs || o.noFly) b += line('M500 128 L500 172', '#d2d2d2', 3);
  b += `<rect x="440" y="150" width="120" height="10" rx="4" fill="none" stroke="${o.noFly ? 'none' : '#e4e4e4'}" stroke-width="0"/>`;
  return svg(shadow(500, end + 28, 200) + b);
}

function pantsSide(o) {
  const long = o.length === 'long';
  const end = long ? 930 : 560;
  let b = shape(`M420 120 L590 120 L612 400 L${long ? 586 : 620} ${end} L${long ? 448 : 420} ${end} L404 400 Z`, 'url(#gS)');
  b += line('M420 176 L590 176') + line(`M505 176 L${long ? 515 : 518} ${end}`, SEAM, 2.5);
  if (o.cargo) b += shape('M478 470 L558 470 L556 600 L480 600 Z', 'none') + line('M478 494 L558 494');
  if (o.cuffs) b += line(`M449 ${end - 46} L587 ${end - 46}`);
  return svg(shadow(510, end + 28, 120) + b);
}

/* ------------------------------------------------------------------ coverall, apron */

function coverall(view) {
  const top_ = top({ sleeve: 'long', neck: view === 'front' ? 'shirt' : 'shirt', placket: null, hem: 470 });
  const pants = view === 'side' ? pantsSide({ length: 'long', cargo: true }) : pantsFront({ length: 'long', cargo: true, noFly: true }, view === 'back');
  const upper = view === 'front' ? topFront(top_) : view === 'back' ? topBack(top_) : topSide(top_);
  const inner = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<defs>[\s\S]*?<\/defs>/, '');
  let extra = view === 'front' ? zip(196, 450) + line('M300 470 L700 470', INK, 3) : '';
  const legs = `<g transform="translate(0,440) scale(1,0.58) translate(0,-120)">${inner(pants).replace(/<ellipse[^>]*\/>/g, '')}</g>${shadow(500, 925, 200)}`; // waist at y=440, hem at ~910
  return svg(legs + inner(upper).replace(/<ellipse[^>]*\/>/g, '') + extra); // one shadow (the trousers')
}

function apron(o) {
  let b;
  if (o.waist) {
    b = shape('M310 330 L690 330 L700 760 Q500 776 300 760 Z', 'url(#gV)');
    b += shape('M310 330 L690 330 L690 362 L310 362 Z', '#fbfbfb');
    b += line('M310 346 C250 350, 220 360, 200 420', INK, 6) + line('M690 346 C750 350, 780 360, 800 420', INK, 6);
    b += shape('M380 520 L620 520 L620 640 L380 640 Z', 'none') + line('M500 520 L500 640');
    return svg(shadow(500, 790, 200) + b);
  }
  b = line('M420 190 C420 100, 470 70, 500 70 C530 70, 580 100, 580 190', INK, 8);
  b += shape('M410 190 L590 190 L600 420 C620 440, 650 450, 680 452 L690 920 Q500 938 310 920 L320 452 C350 450, 380 440, 400 420 Z', 'url(#gV)');
  b += line('M322 454 C260 460, 230 470, 200 520', INK, 6) + line('M678 454 C740 460, 770 470, 800 520', INK, 6);
  b += shape('M380 600 L620 600 L620 730 L380 730 Z', 'none') + line('M500 600 L500 730');
  b += dash('M318 900 Q500 916 682 900');
  return svg(shadow(500, 950, 210) + b);
}

/* ------------------------------------------------------------------ headwear */

function cap(view, o) {
  let b = '';
  if (view === 'front') {
    b += shape('M268 590 C262 320, 390 222, 500 222 C610 222, 738 320, 732 590 Z', 'url(#gV)');
    b += line('M500 226 C440 300, 410 450, 400 590') + line('M500 226 C560 300, 590 450, 600 590');
    b += shape('M236 586 Q500 540 764 586 Q776 672 500 690 Q224 672 236 586 Z', '#f7f7f7');
    b += dash('M262 602 Q500 566 738 602');
    b += `<circle cx="500" cy="226" r="11" fill="#f2f2f2" stroke="${INK}" stroke-width="2.5"/>`;
    return svg(shadow(500, 700, 250) + b);
  }
  if (view === 'back') {
    b += shape('M268 610 C262 330, 390 232, 500 232 C610 232, 738 330, 732 610 Z', 'url(#gV)');
    b += line('M500 236 L500 520') + line('M500 236 C440 310, 400 450, 386 606') + line('M500 236 C560 310, 600 450, 614 606');
    b += shape('M420 612 Q420 520 500 516 Q580 520 580 612 Z', SHADE);
    b += shape('M404 556 L596 556 L596 586 L404 586 Z', '#f6f6f6') + `<rect x="474" y="552" width="22" height="38" rx="4" fill="#e3e3e3" stroke="#b8b8b8" stroke-width="2"/>`;
    b += `<circle cx="500" cy="236" r="11" fill="#f2f2f2" stroke="${INK}" stroke-width="2.5"/>`;
    if (o.trucker) for (let x = 300; x < 720; x += 28) for (let y = 330; y < 600; y += 28) b += `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#e2e2e2" stroke-width="1.5"/>`;
    return svg(shadow(500, 640, 250) + b);
  }
  b += shape('M300 600 C292 360, 400 262, 530 262 C640 262, 700 380, 700 600 Z', 'url(#gS)');
  b += line('M530 266 C470 330, 440 460, 440 600') + line('M530 266 C600 340, 620 470, 620 600');
  b += `<circle cx="470" cy="380" r="7" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
  b += shape('M680 586 Q820 584 900 640 Q830 664 690 626 Z', '#f6f6f6');
  b += dash('M300 590 Q500 610 700 590');
  return svg(shadow(560, 650, 260) + b);
}

function beanie(view, o) {
  let b = shape('M300 660 C296 360, 396 238, 500 238 C604 238, 704 360, 700 660 Z', 'url(#gV)');
  if (o.cuff) {
    b += shape('M292 560 Q500 540 708 560 L712 690 Q500 712 288 690 Z', '#fbfbfb');
    for (let x = 314; x < 700; x += 22) b += line(`M${x} 566 L${x} 692`, '#e6e6e6', 2);
  } else b += dash('M306 640 Q500 662 694 640');
  for (let x = 360; x < 660; x += 42) b += line(`M${x} 290 C${x - 4} 380, ${x} 470, ${x} ${o.cuff ? 548 : 640}`, '#efefef', 2);
  return svg(shadow(500, 712, 220) + b);
}

function bucket(view) {
  let b = shape('M366 520 L386 316 Q500 282 614 316 L634 520 Z', 'url(#gV)');
  b += line('M372 470 Q500 452 628 470') + line('M386 316 Q500 330 614 316');
  b += shape('M366 512 L214 640 Q500 716 786 640 L634 512 Q500 532 366 512 Z', '#f7f7f7');
  b += dash('M240 632 Q500 700 760 632');
  return svg(shadow(500, 700, 280) + b);
}

function visor(view) {
  if (view === 'back') return svg(shadow(500, 560, 220) + shape('M300 470 Q500 420 700 470 L700 530 Q500 482 300 530 Z', '#fbfbfb') + `<rect x="470" y="452" width="60" height="40" rx="6" fill="#e3e3e3" stroke="#b8b8b8" stroke-width="2"/>`);
  if (view === 'side') return svg(shadow(560, 600, 240) + shape('M320 470 Q480 440 660 470 L660 530 Q480 500 320 530 Z', '#fbfbfb') + shape('M640 500 Q800 500 880 560 Q800 580 650 548 Z', '#f6f6f6'));
  let b = shape('M300 450 Q500 400 700 450 L700 520 Q500 470 300 520 Z', '#fbfbfb');
  b += shape('M236 510 Q500 466 764 510 Q776 600 500 618 Q224 600 236 510 Z', '#f7f7f7') + dash('M262 526 Q500 490 738 526');
  return svg(shadow(500, 630, 250) + b);
}

function chefhat() {
  let b = shape('M340 580 C240 560, 236 390, 330 366 C326 262, 446 228, 500 276 C556 228, 676 262, 672 366 C766 390, 760 560, 660 580 Z', 'url(#gV)');
  b += line('M420 330 C430 420, 420 500, 430 570', '#ebebeb', 3) + line('M580 330 C570 420, 580 500, 570 570', '#ebebeb', 3) + line('M500 300 L500 570', '#ebebeb', 3);
  b += shape('M336 566 L664 566 L664 720 L336 720 Z', '#fbfbfb') + dash('M340 590 L660 590') + dash('M340 698 L660 698');
  return svg(shadow(500, 740, 200) + b);
}

/* ------------------------------------------------------------------ views per spec */

function render(spec) {
  const mirror = (s) => s.replace(/<\/defs>/, `</defs><g ${MIRROR}>`).replace(/<\/svg>$/, '</g></svg>');
  switch (spec.kind) {
    case 'top': { const side = topSide(spec); return { front: topFront(spec), back: topBack(spec), rightside: side, leftside: mirror(side) }; }
    case 'pants': { const side = pantsSide(spec); return { front: pantsFront(spec), back: pantsFront(spec, true), rightside: side, leftside: mirror(side) }; }
    case 'coverall': { const side = coverall('side'); return { front: coverall('front'), back: coverall('back'), rightside: side, leftside: mirror(side) }; }
    case 'apron': return { front: apron(spec) };
    case 'cap': { const side = cap('side', spec); return { front: cap('front', spec), back: cap('back', spec), rightside: side, leftside: mirror(side) }; }
    case 'visor': { const side = visor('side'); return { front: visor('front'), back: visor('back'), rightside: side, leftside: mirror(side) }; }
    case 'beanie': return { front: beanie('front', spec), back: beanie('back', spec) };
    case 'bucket': return { front: bucket('front'), back: bucket('back') };
    case 'chefhat': return { front: chefhat(), back: chefhat() };
    default: return {};
  }
}

/* ------------------------------------------------------------------ main */

const IMG = /\.(png|jpe?g|webp|gif|avif)$/i;
let made = 0, skippedOwn = 0, notGarment = [];
for (const cat of CATEGORIES) {
  const dir = path.join(ROOT, cat, 'products');
  if (!fs.existsSync(dir)) continue;
  for (const prod of fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
    if (ONLY && prod.toLowerCase() !== ONLY) continue;
    const spec = specFor(prod);
    if (!spec) { notGarment.push(`${cat}/${prod}`); continue; }
    const out = path.join(dir, prod, 'customize');
    const existing = fs.existsSync(out) ? fs.readdirSync(out).filter((f) => IMG.test(f)) : [];
    const ours = fs.existsSync(path.join(out, MARKER));
    if (existing.length && !ours && !PREVIEW) { skippedOwn++; continue; } // pictures added by hand: never overwrite
    if (existing.length && ours && !FORCE && !ONLY) continue;
    const views = render(spec);
    if (DRY) { console.log(`${cat}/${prod}: ${spec.kind}${spec.kind === 'top' ? ` (${spec.sleeve} sleeve, ${spec.neck})` : ''} -> ${Object.keys(views).join(', ')}`); made++; continue; }
    if (PREVIEW) { fs.mkdirSync(PREVIEW, { recursive: true }); for (const [name, s] of Object.entries(views)) await sharp(Buffer.from(s)).png().toFile(path.join(PREVIEW, `${prod}-${name}.png`)); made++; continue; }
    fs.mkdirSync(out, { recursive: true });
    for (const f of existing) fs.rmSync(path.join(out, f)); // only reached for our own generated files
    for (const [name, s] of Object.entries(views)) await sharp(Buffer.from(s)).png({ compressionLevel: 9 }).toFile(path.join(out, `${name}.png`));
    fs.writeFileSync(path.join(out, MARKER), 'Mockups generated by scripts/generate-mockups.mjs. Delete this file (or add your own pictures) to keep the script from regenerating this folder.\n');
    made++;
  }
}
console.log(`${DRY ? 'Would generate' : 'Generated'} mockups for ${made} products; ${skippedOwn} folders with your own pictures left untouched; ${notGarment.length} non-garment products skipped.`);
if (args.includes('--verbose')) console.log('Skipped (not garments):\n  ' + notGarment.join('\n  '));
