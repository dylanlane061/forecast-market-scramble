import Phaser from 'phaser';

import { BAYER4, PAL as P } from './palette';

/**
 * All the art, drawn in code as small pixel sprites and shown at 2x.
 * Bright mobile-game treatment: Resurrect 64 colours (palette.ts), two-to-three-tone
 * shading on every shape (light top-left, dark bottom-right), labels on the products, and a
 * 1-pixel warm plum-black outline round each sprite's opaque pixels when it is baked (so a
 * 14x18 sprite becomes 16x20). Tiles and backdrops listed in NO_OUTLINE stay as drawn.
 */

type Ctx = CanvasRenderingContext2D;

const NO_OUTLINE = new Set(['floor', 'shelf-side', 'shelf-side-r', 'shelf-set-milk', 'shelf-set-bread', 'cart-big', 'tv', 'store', 'px', 'flake', 'bigflake', 'sky', 'sky-tall', 'cloud']);

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = false;
  return [cv, c];
}

/** A 1-pixel outline round every opaque pixel, on a canvas 2 pixels bigger each way. */
function outlined(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const [cv, c] = canvas(w + 2, h + 2);
  const a = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 110;
  c.fillStyle = P.ink;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) c.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  c.drawImage(src, 1, 1);
  return cv;
}

function bake(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const [cv, c] = canvas(w, h);
  draw(c);
  scene.textures.addCanvas(key, NO_OUTLINE.has(key) ? cv : outlined(cv));
}

function r(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

/** A shaded block: base colour, a light edge top and left, a dark edge bottom and right. */
function box(c: Ctx, x: number, y: number, w: number, h: number, base: string, light?: string, dark?: string): void {
  r(c, x, y, w, h, base);
  if (light) (r(c, x, y, w, 1, light), r(c, x, y, 1, h, light));
  if (dark) (r(c, x, y + h - 1, w, 1, dark), r(c, x + w - 1, y, 1, h, dark));
}

/** The sunny sky: deep blue at the top fading to ice and nearly white at the horizon, with puffy clouds. */
function daySky(c: Ctx, w: number, h: number): void {
  const ramp = [P.sky, P.sky, P.ice, P.ice, P.white];
  for (let y = 0; y < h; y++) {
    const k = Math.min(0.999, y / h) * (ramp.length - 1);
    const i = Math.floor(k);
    for (let x = 0; x < w; x++) {
      const t = BAYER4[((y & 3) << 2) | (x & 3)];
      c.fillStyle = k - i > t ? ramp[i + 1] : ramp[i];
      c.fillRect(x, y, 1, 1);
    }
  }
  for (const [cx, cy, s] of [[18, 20, 1], [96, 12, 0.8], [70, 46, 1.2], [120, 70, 0.9], [10, 84, 0.8]] as const) {
    if (cy > h - 10) continue;
    cloud(c, cx, cy, s);
  }
}

function cloud(c: Ctx, x: number, y: number, s = 1): void {
  const puffs: [number, number, number][] = [[0, 4, 5], [6, 1, 7], [14, 3, 6], [20, 5, 4]];
  for (const [px, py, rad] of puffs) {
    const R = rad * s;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R) r(c, Math.round(x + px * s + i), Math.round(y + py * s + j), 1, 1, j > R * 0.35 ? P.mist : P.white);
  }
}

/** A 3x5 pixel font (N is 4x5) for labels on the art itself (MILK on the carton, BREAD on the bag). */
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101',
  N: '10011101101110011001', O: '111101101101111', P: '110101110100100', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010',
  W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  '0': '111101101101111', '1': '010110010010111', '4': '101101111001001', '5': '111100110001110',
  '9': '111101111001111', '%': '101001010100101', '!': '010010010000010', '?': '110001010000010',
  '/': '001001010100100', '.': '000000000000010', ' ': '000000000000000',
};

function tiny(c: Ctx, x: number, y: number, s: string, col: string): void {
  c.fillStyle = col;
  for (const ch of s) {
    const g = GLYPHS[ch] ?? GLYPHS[' '];
    const w = g.length / 5; // most glyphs are 3 wide; N needs 4 to read as N
    for (let i = 0; i < g.length; i++) if (g[i] === '1') c.fillRect(x + (i % w), y + Math.floor(i / w), 1, 1);
    x += w + 1;
  }
}

/* ---------- Items ---------- */

function milk(c: Ctx): void {
  // 22 x 26 gallon jug, as in the concept art: milky white plastic with rounded shoulders, a
  // blue cap, a carry handle with a hole through it, and a big blue MILK label.
  box(c, 7, 0, 6, 3, P.blue, P.sky, P.deep); // cap
  r(c, 7, 3, 6, 1, P.mist); // neck ring
  r(c, 5, 4, 10, 1, P.white); // shoulders, rounding out
  r(c, 3, 5, 13, 1, P.white);
  r(c, 2, 6, 15, 1, P.white);
  box(c, 1, 7, 20, 19, P.white, P.white, P.mist); // body
  r(c, 14, 4, 6, 9, P.white); // the handle, up on the right
  r(c, 19, 5, 1, 8, P.mist);
  r(c, 15, 5, 3, 5, P.steel); // and the hole through it
  r(c, 15, 9, 3, 1, P.heather);
  r(c, 19, 13, 2, 12, P.mist); // the shaded right side
  r(c, 3, 8, 1, 4, P.ice); // a glint on the plastic
  r(c, 4, 8, 2, 1, P.ice);
  r(c, 1, 13, 20, 9, P.blue); // label
  r(c, 1, 13, 20, 1, P.sky);
  r(c, 1, 21, 20, 1, P.deep);
  // MILK in white, hand-set so the M is a full 5 pixels wide and doesn't read as H.
  const word = ['100010101000101', '110110101000101', '101010101000110', '100010101000101', '100010101110101'];
  word.forEach((row, y) => [...row].forEach((on, x) => on === '1' && r(c, 3 + x, 15 + y, 1, 1, P.white)));
  r(c, 2, 24, 18, 1, P.mist); // the moulded base
}

/* ---------- People in the shelf view ---------- */

/** Green plaid flannel, like the sleeve reaching in on the right of the concept art. */
function plaid(c: Ctx, x: number, y: number, w: number, h: number): void {
  r(c, x, y, w, h, P.green);
  for (let i = 1; i < w; i += 4) r(c, x + i, y, 1, h, P.pine);
  for (let j = 2; j < h; j += 4) r(c, x, y + j, w, 1, P.pine);
  for (let i = 1; i < w; i += 4) for (let j = 2; j < h; j += 4) r(c, x + i, y + j, 1, 1, P.shadow);
  for (let i = 3; i < w; i += 8) r(c, x + i, y, 1, h, P.lime);
}

/** A purple knit cardigan sleeve or body, with ribbing. */
function knit(c: Ctx, x: number, y: number, w: number, h: number): void {
  box(c, x, y, w, h, P.violet, P.lilac, P.plum);
  for (let i = x + 3; i < x + w - 1; i += 4) r(c, i, y + 1, 1, h - 2, P.plum);
}

function churchLady(c: Ctx): void {
  // 30 x 44: the concept art's grandmother. Grey curls up in a bun, big glasses, pearls, a
  // purple cardigan over a brown skirt, and the look of someone who was here first.
  box(c, 11, 0, 8, 4, P.mist, P.white, P.steel); // the bun
  r(c, 16, 1, 1, 1, P.pink); // a hairpin
  box(c, 7, 3, 16, 7, P.steel, P.mist, P.heather); // hair
  r(c, 5, 6, 4, 10, P.steel); // curls
  r(c, 21, 6, 4, 10, P.steel);
  for (const [x, y] of [[5, 7], [7, 10], [5, 13], [22, 7], [24, 10], [22, 13]] as const) r(c, x, y, 2, 1, P.mist);
  box(c, 9, 7, 12, 11, P.skin, P.peach, P.tan); // face
  r(c, 10, 9, 3, 1, P.heather); // one brow up, one brow down
  r(c, 17, 8, 3, 1, P.heather);
  r(c, 9, 10, 5, 3, P.ink); // big glasses
  r(c, 16, 10, 5, 3, P.ink);
  r(c, 10, 11, 3, 1, P.ice);
  r(c, 17, 11, 3, 1, P.ice);
  r(c, 14, 11, 2, 1, P.ink);
  r(c, 10, 14, 2, 1, P.rose); // rouge
  r(c, 18, 14, 2, 1, P.rose);
  r(c, 13, 15, 4, 1, P.pink); // pursed lips
  r(c, 12, 18, 6, 1, P.tan); // neck
  knit(c, 5, 19, 20, 17); // cardigan
  r(c, 12, 19, 6, 4, P.white); // blouse collar
  r(c, 10, 19, 10, 1, P.white); // pearls
  for (let x = 10; x < 20; x += 2) r(c, x, 20, 1, 1, P.mist);
  r(c, 14, 23, 2, 13, P.plum); // button band
  for (const y of [25, 29, 33]) r(c, 14, y, 1, 1, P.lemon);
  knit(c, 1, 20, 5, 14); // arms
  knit(c, 24, 20, 5, 14);
  box(c, 1, 34, 5, 3, P.skin, P.peach, P.tan); // hands
  box(c, 24, 34, 5, 3, P.skin, P.peach, P.tan);
  box(c, 7, 36, 16, 6, P.brown, P.rust, P.mauve); // skirt
  r(c, 10, 42, 3, 2, P.ink); // sensible shoes
  r(c, 17, 42, 3, 2, P.ink);
}

function cartRammer(c: Ctx): void {
  // 30 x 44: trucker cap, wraparound shades, a mustache, and the concept art's green plaid
  // flannel with the sleeves rolled up.
  box(c, 6, 0, 18, 6, P.red, P.rose, P.crimson);
  r(c, 9, 1, 12, 3, P.white); // the cap's front panel
  r(c, 12, 2, 6, 1, P.red);
  r(c, 4, 6, 22, 2, P.crimson); // bill
  box(c, 7, 8, 16, 12, P.skin, P.peach, P.tan); // face
  r(c, 6, 8, 1, 6, P.brown); // sideburns
  r(c, 23, 8, 1, 6, P.brown);
  r(c, 7, 10, 16, 3, P.ink); // shades
  r(c, 9, 11, 4, 1, P.ice);
  r(c, 17, 11, 4, 1, P.ice);
  r(c, 9, 15, 12, 3, P.brown); // mustache
  r(c, 10, 15, 4, 1, P.rust);
  r(c, 12, 18, 6, 1, P.crimson);
  for (const [x, y] of [[9, 18], [20, 18], [11, 19], [18, 19]] as const) r(c, x, y, 1, 1, P.dusk); // stubble
  r(c, 11, 20, 8, 1, P.tan); // neck
  plaid(c, 3, 21, 24, 23); // flannel
  r(c, 13, 21, 4, 3, P.skin); // open collar
  r(c, 14, 24, 2, 1, P.brown);
  plaid(c, 0, 22, 4, 9); // rolled sleeves, then big hairy forearms
  plaid(c, 26, 22, 4, 9);
  r(c, 0, 30, 4, 2, P.lime);
  r(c, 26, 30, 4, 2, P.lime);
  box(c, 0, 32, 4, 10, P.skin, P.peach, P.tan);
  box(c, 26, 32, 4, 10, P.skin, P.peach, P.tan);
  for (const y of [34, 37, 40]) (r(c, 1, y, 1, 1, P.brown), r(c, 28, y, 1, 1, P.brown));
}

function hand(c: Ctx, sleeve: (c: Ctx, x: number, y: number, w: number, h: number) => void, cuff: string, forearm: number, hairy: boolean): void {
  // 48 x 14, reaching right, fingers spread to grab; the sleeve runs off the left edge.
  const s = 30 - forearm;
  sleeve(c, 0, 2, s, 10);
  r(c, s, 1, 3, 12, cuff);
  if (forearm) box(c, s + 3, 3, forearm - 3, 8, P.skin, P.peach, P.tan);
  box(c, 30, 2, 9, 10, P.skin, P.peach, P.tan); // the back of the hand
  r(c, 33, 0, 5, 2, P.skin); // thumb
  r(c, 37, 0, 2, 1, P.peach);
  r(c, 39, 2, 7, 2, P.skin); // fingers, reaching
  r(c, 39, 5, 8, 2, P.skin);
  r(c, 39, 8, 7, 2, P.skin);
  r(c, 39, 4, 6, 1, P.tan);
  r(c, 39, 7, 7, 1, P.tan);
  r(c, 39, 10, 6, 1, P.tan);
  for (const [x, y] of [[45, 2], [46, 5], [45, 8]] as const) r(c, x, y, 1, 1, P.peach); // nails
  if (hairy) for (const [x, y] of [[s + 5, 4], [s + 8, 7], [s + 11, 5], [s + 14, 8], [32, 4]] as const) r(c, x, y, 1, 1, P.brown);
}

/* ---------- Shelf view set ---------- */

/** The shelves' top edges in shelfSet, in its own pixels (the scene shows it at 2x). */
export const SET_LIPS = [83, 120, 157];
export const SET_COLS = [23, 52, 83, 112];

function shelfSet(c: Ctx, milk: boolean): void {
  // 135 x 240, shown at 2x: the whole backdrop of the grab, as in the concept art. A tiled
  // store wall, shelving peeking out either side, the case itself (a white dairy cooler for
  // milk, a wooden rack for bread) with three shelves, and the checkerboard floor in front.
  r(c, 0, 0, 135, 240, P.peach);
  for (let y = 26; y < 48; y += 6) for (let x = (y / 6) % 2 ? -4 : 0; x < 135; x += 8) r(c, x, y, 7, 5, P.skin);
  // Shelving either side of the case.
  const goods = [P.amber, P.orange, P.sky, P.lime, P.pink, P.gold, P.red, P.ice];
  for (const sx of [0, 130]) {
    r(c, sx, 44, 5, 126, P.steel);
    for (let y = 46, i = sx; y < 160; y += 14, i++) {
      r(c, sx, y, 5, 9, P.mist);
      r(c, sx + 1, y + 2, 3, 7, goods[i % 8]);
      r(c, sx + 1, y + 2, 1, 1, P.white);
      r(c, sx, y + 9, 5, 2, P.white);
      r(c, sx, y + 11, 5, 1, P.heather);
    }
  }
  // The hanging sign: a cream plate with a teal border. The scene writes on it.
  r(c, 17, 34, 102, 13, P.teal);
  r(c, 18, 35, 100, 11, P.white);
  r(c, 18, 45, 100, 1, P.mist);
  for (const [x, y] of [[17, 34], [118, 34], [17, 46], [118, 46]] as const) r(c, x, y, 1, 1, P.skin);
  const K = milk
    ? { body: P.white, shade: P.mist, edge: P.steel, back: P.mist, glow: P.ice, lip: P.white, lip2: P.mist, under: P.steel, kick: P.navy, slat: P.heather, tag: P.gold }
    : { body: P.tan, shade: P.rust, edge: P.brown, back: P.peach, glow: P.butter, lip: P.butter, lip2: P.tan, under: P.rust, kick: P.brown, slat: P.rust, tag: P.red };
  // The case: outline, canopy, side posts, back.
  r(c, 5, 48, 126, 122, P.ink);
  r(c, 6, 49, 124, 7, K.body);
  r(c, 6, 54, 124, 1, K.shade);
  r(c, 6, 55, 124, 1, K.edge);
  r(c, 5, 48, 1, 1, P.peach);
  r(c, 130, 48, 1, 1, P.peach);
  r(c, 6, 49, 1, 1, P.ink);
  r(c, 129, 49, 1, 1, P.ink);
  r(c, 6, 56, 5, 105, K.body);
  r(c, 10, 56, 1, 105, K.shade);
  r(c, 125, 56, 5, 105, K.body);
  r(c, 125, 56, 1, 105, K.shade);
  r(c, 129, 56, 1, 105, K.edge);
  r(c, 11, 56, 114, 105, K.back);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 114; x++) if (BAYER4[((y & 3) << 2) | (x & 3)] < 1 - y / 10) r(c, 11 + x, 56 + y, 1, 1, K.glow);
  if (milk) {
    r(c, 14, 56, 108, 2, P.white); // the light strip along the top of the cooler
    r(c, 14, 58, 108, 1, P.ice);
  } else {
    for (let y = 64; y < 157; y += 6) r(c, 11, y, 114, 1, P.butter); // wood grain on the back boards
  }
  // Three shelves, each with a price tag under every column.
  for (const y of SET_LIPS) {
    r(c, 11, y, 114, 1, K.lip);
    r(c, 11, y + 1, 114, 2, K.lip2);
    r(c, 11, y + 3, 114, 1, K.under);
    if (y < 157) r(c, 11, y + 4, 114, 1, K.edge);
    for (const tx of SET_COLS) (r(c, tx - 3, y + 1, 6, 2, K.tag), r(c, tx - 2, y + 1, 2, 1, P.white));
  }
  // The kick plate with its vent, and the base trim.
  r(c, 6, 161, 124, 5, K.kick);
  r(c, 8, 162, 120, 1, K.slat);
  r(c, 8, 164, 120, 1, K.slat);
  r(c, 6, 166, 124, 3, K.body);
  r(c, 6, 168, 124, 1, K.shade);
  // The floor in front: the same big checkerboard as the aisle.
  for (let y = 170; y < 240; y++) for (let x = 0; x < 135; x++) r(c, x, y, 1, 1, (Math.floor(x / 10) + Math.floor((y - 170) / 10)) % 2 ? P.skin : P.peach);
  r(c, 4, 170, 128, 1, P.taupe); // the case's shadow
}

function cartBig(c: Ctx): void {
  // 110 x 50, shown at 2x: your own cart in the foreground, as in the concept art. The basket
  // widens toward you and the wires are see-through, so what you toss in shows inside it.
  const L = (y: number): number => Math.round(12 - y * 0.32);
  for (let y = 0; y < 36; y++) {
    const a = L(y);
    const b = 109 - a;
    for (let k = 1; k < 12; k++) r(c, Math.round(a + ((b - a) * k) / 12), y, 1, 1, P.steel); // wires
    if (y % 6 === 5) r(c, a + 2, y, b - a - 3, 1, P.steel);
    r(c, a - 1, y, 1, 1, P.ink); // the side rails
    r(c, a, y, 2, 1, P.mist);
    r(c, a, y, 1, 1, P.white);
    r(c, b - 1, y, 2, 1, P.steel);
    r(c, b + 1, y, 1, 1, P.ink);
  }
  r(c, L(0), 0, 109 - 2 * L(0) + 1, 1, P.white); // the far rim
  r(c, L(0), 1, 109 - 2 * L(0) + 1, 1, P.steel);
  // The red handle across the front.
  r(c, 0, 35, 110, 1, P.ink);
  r(c, 0, 36, 110, 5, P.red);
  r(c, 0, 36, 110, 1, P.rose);
  r(c, 0, 40, 110, 1, P.crimson);
  r(c, 0, 41, 110, 1, P.ink);
  r(c, 46, 37, 18, 3, P.steel); // the plastic badge in the middle
  r(c, 46, 37, 18, 1, P.white);
  // Below the handle, the folded child seat.
  for (let y = 42; y < 50; y++) for (let x = 4; x < 106; x += 7) r(c, x, y, 1, 1, P.steel);
  r(c, 4, 45, 102, 1, P.steel);
  r(c, 2, 42, 2, 8, P.mist);
  r(c, 106, 42, 2, 8, P.steel);
}

function arm(c: Ctx): void {
  // 30 x 36: your left arm reaching up from the bottom of the screen to grip the cart, in the
  // khaki jacket of the concept art. The right arm is the same sprite flipped.
  for (let y = 10; y < 36; y++) {
    const x = Math.round(16 - (y - 10) * 0.55);
    r(c, x, y, 11, 1, P.taupe);
    r(c, x, y, 2, 1, P.peach);
    r(c, x + 9, y, 2, 1, P.dusk);
  }
  for (const y of [19, 27]) r(c, Math.round(16 - (y - 10) * 0.55) + 3, y, 5, 1, P.dusk); // creases
  r(c, 15, 10, 12, 2, P.dusk); // the cuff
  box(c, 16, 1, 12, 9, P.skin, P.peach, P.tan); // the back of the hand
  for (const x of [17, 20, 23, 26]) r(c, x, 0, 2, 1, P.skin); // knuckles over the handle
  for (const x of [19, 22, 25]) r(c, x, 1, 1, 3, P.tan);
  r(c, 13, 4, 3, 5, P.skin); // thumb
  r(c, 13, 8, 3, 1, P.tan);
}

/* ---------- Top-down aisle ---------- */

/** A wire cart basket from above: chrome rim, the floor showing through the wires. */
function wireBasket(c: Ctx, x: number, y: number, w: number, h: number): void {
  box(c, x, y, w, h, P.steel, P.white, P.slate);
  r(c, x + 1, y + 1, w - 2, h - 2, P.peach);
  for (let k = x + 3; k < x + w - 1; k += 3) r(c, k, y + 1, 1, h - 2, P.mist);
  for (let k = y + 3; k < y + h - 1; k += 3) r(c, x + 1, k, w - 2, 1, P.mist);
}

/** Groceries piled in a basket: a gallon of milk, a loaf, a box and a lettuce. */
function haul(c: Ctx, x: number, y: number): void {
  box(c, x, y + 1, 5, 6, P.white, P.white, P.mist); // milk
  r(c, x + 1, y, 2, 1, P.blue);
  r(c, x, y + 3, 5, 2, P.sky);
  box(c, x + 7, y + 1, 8, 5, P.tan, P.butter, P.rust); // a loaf
  r(c, x + 7, y + 3, 8, 1, P.white);
  box(c, x + 10, y + 8, 6, 6, P.red, P.rose, P.crimson); // a box of something
  box(c, x + 2, y + 8, 6, 5, P.lime, P.lemon, P.green); // a lettuce
  r(c, x + 4, y + 9, 1, 3, P.green);
}

function cartMe(c: Ctx, step: number): void {
  // 22 x 40: you, from behind and above, pushing a wire cart up the aisle (concept art:
  // brown hair, khaki jacket, jeans). Two frames, so your legs walk.
  wireBasket(c, 1, 0, 20, 17);
  haul(c, 3, 2);
  r(c, 0, 17, 22, 2, P.red); // the handle
  r(c, 0, 17, 22, 1, P.rose);
  box(c, 3, 19, 3, 6, P.taupe, P.peach, P.dusk); // arms
  box(c, 16, 19, 3, 6, P.taupe, P.peach, P.dusk);
  box(c, 3, 16, 3, 3, P.skin, P.peach, P.tan); // hands on the handle
  box(c, 16, 16, 3, 3, P.skin, P.peach, P.tan);
  box(c, 3, 24, 16, 9, P.taupe, P.peach, P.dusk); // shoulders and the back of the jacket
  r(c, 10, 27, 2, 6, P.dusk);
  r(c, 6, 22, 1, 2, P.skin); // ears
  r(c, 15, 22, 1, 2, P.skin);
  r(c, 7, 26, 8, 2, P.dusk); // collar
  r(c, 8, 19, 6, 1, P.brown); // the back of your head, round
  r(c, 7, 20, 8, 6, P.brown);
  r(c, 8, 26, 6, 1, P.mauve);
  r(c, 14, 21, 1, 5, P.mauve);
  r(c, 9, 20, 3, 1, P.rust); // the light in your hair
  r(c, 8, 21, 1, 2, P.rust);
  r(c, 11, 21, 1, 1, P.tan);
  const [l, rr] = step ? [4, 5] : [5, 4];
  box(c, 6, 33, 4, l, P.deep, P.blue, P.navy); // jeans
  box(c, 12, 33, 4, rr, P.deep, P.blue, P.navy);
  r(c, 6, 33 + l, 4, 2, P.shadow); // shoes
  r(c, 12, 33 + rr, 4, 2, P.shadow);
}

function cartThem(c: Ctx, shirt: string, light: string, dark: string, hair: string): void {
  // 22 x 40: a shopper coming the other way, head first, pushing their cart at you.
  r(c, 6, 0, 10, 2, hair);
  box(c, 6, 2, 10, 8, P.skin, P.peach, P.tan); // face
  r(c, 6, 1, 10, 2, hair); // fringe
  r(c, 5, 2, 1, 5, hair);
  r(c, 16, 2, 1, 5, hair);
  r(c, 7, 4, 3, 1, P.ink); // brows, set
  r(c, 12, 4, 3, 1, P.ink);
  r(c, 8, 5, 2, 2, P.ink);
  r(c, 12, 5, 2, 2, P.ink);
  r(c, 8, 5, 1, 1, P.white);
  r(c, 12, 5, 1, 1, P.white);
  r(c, 9, 8, 4, 1, P.ink); // gritted teeth
  r(c, 10, 8, 2, 1, P.white);
  r(c, 9, 10, 4, 1, P.tan); // neck
  box(c, 3, 10, 16, 8, shirt, light, dark);
  box(c, 2, 13, 3, 6, shirt, light, dark); // arms
  box(c, 17, 13, 3, 6, shirt, light, dark);
  r(c, 0, 19, 22, 2, P.red); // their handle
  r(c, 0, 19, 22, 1, P.rose);
  box(c, 2, 18, 3, 3, P.skin, P.peach, P.tan); // hands
  box(c, 17, 18, 3, 3, P.skin, P.peach, P.tan);
  wireBasket(c, 1, 21, 20, 19);
  haul(c, 3, 23);
  box(c, 4, 37, 5, 2, P.amber, P.butter, P.rust); // and a bag of chips on top
}

function grandma(c: Ctx): void {
  // 28 x 40: Grandma on her red mobility scooter, as in the concept art, coming down the
  // aisle at her own pace. Grey bun, big glasses, purple cardigan, a basket of coupons.
  r(c, 23, 0, 1, 14, P.steel); // the safety flag
  r(c, 24, 0, 3, 3, P.orange);
  r(c, 24, 2, 3, 1, P.rust);
  box(c, 7, 2, 14, 9, P.navy, P.deep, P.ink); // seat back
  box(c, 3, 12, 22, 22, P.red, P.rose, P.crimson); // scooter
  r(c, 1, 14, 2, 7, P.ink); // wheels
  r(c, 25, 14, 2, 7, P.ink);
  r(c, 1, 28, 2, 7, P.ink);
  r(c, 25, 28, 2, 7, P.ink);
  knit(c, 7, 11, 14, 13); // cardigan
  r(c, 13, 13, 2, 10, P.plum);
  for (const y of [15, 18, 21]) r(c, 13, y, 1, 1, P.lemon);
  box(c, 9, 2, 10, 7, P.steel, P.mist, P.heather); // hair
  box(c, 12, 0, 4, 3, P.mist, P.white, P.steel); // bun
  box(c, 10, 4, 8, 7, P.skin, P.peach, P.tan); // face
  r(c, 9, 4, 1, 5, P.steel);
  r(c, 18, 4, 1, 5, P.steel);
  r(c, 10, 6, 3, 2, P.ice); // big glasses
  r(c, 15, 6, 3, 2, P.ice);
  r(c, 13, 6, 2, 1, P.ink);
  r(c, 11, 7, 1, 1, P.ink);
  r(c, 16, 7, 1, 1, P.ink);
  r(c, 12, 9, 4, 1, P.crimson); // a smile that knows things
  knit(c, 5, 15, 3, 9); // arms, out to the handlebar
  knit(c, 20, 15, 3, 9);
  r(c, 5, 24, 18, 2, P.slate); // handlebar
  r(c, 5, 24, 18, 1, P.steel);
  r(c, 5, 23, 3, 2, P.skin);
  r(c, 20, 23, 3, 2, P.skin);
  r(c, 13, 26, 2, 2, P.slate);
  wireBasket(c, 8, 27, 12, 7); // front basket, full of coupons
  box(c, 10, 28, 4, 3, P.lemon, P.white, P.gold);
  box(c, 14, 29, 4, 3, P.lime, P.lemon, P.green);
  box(c, 5, 34, 18, 4, P.red, P.rose, P.crimson); // front, with its headlight
  r(c, 12, 35, 4, 2, P.lemon);
  r(c, 13, 35, 2, 1, P.white);
  r(c, 6, 38, 4, 2, P.ink);
  r(c, 18, 38, 4, 2, P.ink);
}

/** An orange traffic cone, w (odd) wide at the base, with a white stripe. */
function cone(c: Ctx, x: number, y: number, w: number): void {
  const h = w + 4;
  const mid = x + (w - 1) / 2;
  for (let k = 0; k < h - 2; k++) {
    const half = Math.min((w - 1) / 2, Math.floor(k / 2));
    const stripe = k === Math.floor((h - 2) / 2) || k === Math.floor((h - 2) / 2) + 1;
    r(c, mid - half, y + k, half * 2 + 1, 1, stripe ? P.white : P.orange);
    r(c, mid + half, y + k, 1, 1, stripe ? P.mist : P.rust);
  }
  r(c, x - 1, y + h - 2, w + 2, 2, P.orange); // the base
  r(c, x - 1, y + h - 1, w + 2, 1, P.rust);
}

function puddle(c: Ctx): void {
  // 30 x 22: a big splash of spilled milk with drops round it, and two cones nobody reads.
  const rows: [number, number][] = [[9, 6], [6, 12], [4, 17], [3, 20], [4, 21], [3, 22], [4, 20], [6, 17], [5, 15], [8, 8]];
  rows.forEach(([x, w], y) => r(c, x, y + 9, w, 1, P.white));
  r(c, 5, 16, 18, 1, P.mist);
  r(c, 7, 17, 14, 1, P.mist);
  r(c, 9, 18, 6, 1, P.mist);
  r(c, 7, 11, 6, 1, P.ice); // gloss
  r(c, 8, 12, 3, 1, P.ice);
  for (const [x, y] of [[1, 12], [26, 17], [22, 20], [2, 19]] as const) r(c, x, y, 2, 2, P.white); // drops
  cone(c, 23, 0, 7);
  cone(c, 0, 2, 5);
}

function floorTile(c: Ctx): void {
  // 20 x 20, shown at 2x: the concept art's big checkerboard of cream and salmon tiles, with
  // a soft shine on the salmon ones and a few scuffs from the carts that came before.
  for (const [x, y, salmon] of [[0, 0, false], [10, 0, true], [0, 10, true], [10, 10, false]] as const) {
    r(c, x, y, 10, 10, salmon ? P.skin : P.peach);
    if (salmon) (r(c, x, y, 10, 1, P.peach), r(c, x, y, 1, 10, P.peach), r(c, x + 2, y + 2, 2, 1, P.peach));
  }
  r(c, 14, 15, 2, 1, P.tan);
  r(c, 4, 6, 1, 1, P.skin);
  r(c, 15, 4, 1, 1, P.skin);
}

/** Small goods on a gondola bay, 15 wide and 9 tall, in front view. */
function bayGoods(R: (x: number, y: number, w: number, h: number, col: string) => void, kind: number, y: number): void {
  if (kind === 0) for (const x of [2, 7, 12]) (R(x, y + 2, 4, 7, P.white), R(x + 3, y + 3, 1, 6, P.mist), R(x + 1, y, 2, 2, P.blue), R(x, y + 5, 4, 2, P.sky)); // gallons
  if (kind === 1) for (const x of [2, 6, 10, 14]) for (const dy of [1, 5]) (R(x, y + dy, 3, 4, [P.red, P.blue, P.green][(x + dy) % 3]), R(x, y + dy + 1, 3, 1, P.white)); // cans
  if (kind === 2) for (const x of [2, 6, 10, 14]) (R(x, y + 1, 3, 8, [P.orange, P.pink, P.sky, P.lime][(x >> 2) % 4]), R(x, y + 3, 3, 2, P.white)); // cereal
  if (kind === 3) for (const [x, dy] of [[2, 5], [5, 5], [8, 5], [11, 5], [14, 5], [3, 2], [6, 2], [9, 2], [12, 2]] as const) (R(x, y + dy, 3, 3, P.red), R(x, y + dy, 1, 1, P.rose), R(x + 1, y + dy, 1, 1, P.green)); // tomatoes
  if (kind === 4) for (const x of [2, 7, 12]) (R(x, y + 3, 5, 6, P.tan), R(x, y + 3, 5, 1, P.butter), R(x, y + 6, 5, 1, P.white)); // bread
  if (kind === 5) for (const x of [2, 6, 10, 14]) (R(x, y + 2, 3, 7, x % 4 ? P.amber : P.orange), R(x + 1, y, 1, 2, P.green), R(x, y + 2, 1, 1, P.lemon)); // juice
  if (kind === 6) for (const [x, dy] of [[2, 4], [7, 4], [12, 4], [4, 1], [9, 1]] as const) (R(x, y + dy, 4, 4, P.lime), R(x + 1, y + dy + 1, 2, 2, P.green), R(x, y + dy, 1, 1, P.lemon)); // lettuce
  if (kind === 7) for (const x of [2, 6, 10, 14]) (R(x, y + 3, 3, 6, P.crimson), R(x, y + 2, 3, 1, P.gold), R(x, y + 5, 3, 1, P.white)); // jars
}

function shelfSide(c: Ctx, flip: boolean): void {
  // 23 x 120, shown at 2x: a gondola of shelving seen from above, as in the concept art.
  // Eight stocked bays with a light shelf edge and price tags facing the aisle, end caps, then
  // a gap where a cross aisle lets the floor show through. The aisle is on the right (or the
  // left, flipped), and each side stocks its bays in a different order.
  const R = (x: number, y: number, w: number, h: number, col: string): void => r(c, flip ? 23 - x - w : x, y, w, h, col);
  R(0, 0, 23, 104, P.steel);
  R(0, 0, 2, 104, P.heather);
  R(0, 0, 23, 3, P.mist); // top end cap
  R(0, 0, 23, 1, P.white);
  R(0, 3, 23, 1, P.heather);
  const order = flip ? [5, 3, 0, 7, 2, 6, 1, 4] : [0, 1, 3, 2, 4, 5, 6, 7];
  for (let b = 0; b < 8; b++) {
    const y = 4 + b * 12;
    R(2, y, 15, 9, P.mist);
    bayGoods(R, order[b], y);
    R(2, y + 9, 15, 2, P.white); // shelf board
    R(2, y + 11, 15, 1, P.steel);
    R(17, y + 3, 2, 3, P.gold); // price tag on the edge
    R(17, y + 3, 1, 1, P.white);
  }
  R(17, 4, 2, 96, P.white); // the shelf edge facing the aisle
  for (let b = 0; b < 8; b++) (R(17, 7 + b * 12, 2, 3, P.gold), R(17, 7 + b * 12, 1, 1, P.lemon));
  R(19, 4, 2, 96, P.steel); // upright
  R(21, 0, 2, 104, P.heather); // the kick at its foot
  R(0, 100, 23, 4, P.mist); // bottom end cap
  R(0, 103, 23, 1, P.heather);
  // 104 to 119 stays empty: the cross aisle.
}

function bread(c: Ctx): void {
  // 22 x 16 loaf: a golden domed crust with score marks, and a BREAD label round its middle.
  r(c, 5, 0, 12, 1, P.tan);
  r(c, 2, 1, 18, 1, P.tan);
  r(c, 1, 2, 20, 1, P.tan);
  r(c, 0, 3, 22, 11, P.tan);
  r(c, 6, 1, 10, 1, P.butter); // the shine on top
  r(c, 3, 2, 14, 1, P.butter);
  r(c, 21, 3, 1, 11, P.rust);
  for (const s of [4, 10, 16]) (r(c, s, 3, 2, 1, P.peach), r(c, s + 1, 4, 2, 1, P.peach), r(c, s + 2, 5, 1, 1, P.butter));
  r(c, 0, 7, 22, 7, P.white); // label
  r(c, 0, 13, 22, 1, P.mist);
  tiny(c, 2, 8, 'BREAD', P.red);
  r(c, 1, 14, 20, 1, P.rust);
  r(c, 3, 15, 16, 1, P.brown);
}

function warn(c: Ctx): void {
  // 16 x 16 warning sign
  c.fillStyle = P.ink;
  c.beginPath();
  c.moveTo(8, 0);
  c.lineTo(16, 15);
  c.lineTo(0, 15);
  c.closePath();
  c.fill();
  c.fillStyle = P.gold;
  c.beginPath();
  c.moveTo(8, 2);
  c.lineTo(14, 14);
  c.lineTo(2, 14);
  c.closePath();
  c.fill();
  r(c, 3, 13, 11, 1, P.amber);
  r(c, 7, 5, 2, 5, P.ink);
  r(c, 7, 11, 2, 2, P.ink);
}

function coupon(c: Ctx): void {
  // 18 x 11, 50% OFF, cut out along the dotted line.
  box(c, 0, 0, 18, 11, P.lemon, P.white, P.gold);
  for (let x = 1; x < 18; x += 2) {
    r(c, x, 0, 1, 1, P.ink);
    r(c, x, 10, 1, 1, P.ink);
  }
  tiny(c, 3, 3, '50%', P.red);
}

function snackCakes(c: Ctx): void {
  // 18 x 13 box of SNAX. Not anyone's brand in particular.
  box(c, 0, 0, 18, 13, P.pink, P.rose, P.crimson);
  r(c, 0, 0, 18, 3, P.lemon);
  tiny(c, 2, 5, 'SNAX', P.white);
  r(c, 0, 11, 18, 2, P.gold);
}

/* ---------- HUD icons ---------- */

function iconMilk(c: Ctx): void {
  // 10 x 12: a tiny gallon jug for the HUD count.
  r(c, 3, 0, 4, 2, P.blue);
  r(c, 4, 0, 2, 1, P.sky);
  box(c, 0, 2, 10, 10, P.white, P.white, P.mist);
  r(c, 0, 5, 10, 3, P.sky);
}

function iconBread(c: Ctx): void {
  // 12 x 9: a tiny loaf for the HUD count.
  r(c, 1, 0, 10, 1, P.butter);
  r(c, 0, 1, 12, 8, P.butter);
  r(c, 0, 6, 12, 3, P.tan);
  r(c, 2, 1, 4, 1, P.peach);
}

/* ---------- Intro set ---------- */

function weatherman(c: Ctx): void {
  // 40 x 44 bust: blow-dried hair, sweat, loosened tie, haunted eyes.
  r(c, 8, 0, 24, 6, P.brown);
  r(c, 6, 3, 28, 6, P.brown);
  r(c, 10, 1, 12, 2, P.rust); // the hair spray shine
  box(c, 9, 6, 22, 18, P.skin, P.peach, P.tan);
  r(c, 7, 11, 3, 6, P.skin);
  r(c, 30, 11, 3, 6, P.tan);
  r(c, 12, 11, 5, 4, P.white);
  r(c, 23, 11, 5, 4, P.white);
  r(c, 14, 12, 2, 2, P.ink);
  r(c, 25, 12, 2, 2, P.ink);
  r(c, 11, 9, 7, 1, P.brown); // worried brows
  r(c, 22, 9, 7, 1, P.brown);
  r(c, 11, 17, 3, 1, P.rose); // flushed
  r(c, 26, 17, 3, 1, P.rose);
  r(c, 15, 19, 10, 3, P.ink); // open mouth
  r(c, 16, 21, 8, 1, P.red);
  r(c, 31, 7, 2, 3, P.ice); // sweat
  r(c, 5, 14, 2, 3, P.ice);
  box(c, 0, 26, 40, 18, P.blue, P.sky, P.deep); // suit
  r(c, 14, 24, 12, 8, P.white); // collar
  r(c, 18, 26, 5, 18, P.red); // tie, askew
  r(c, 21, 27, 2, 17, P.crimson);
  r(c, 20, 24, 4, 3, P.crimson);
}

function tvFrame(c: Ctx, w: number, h: number): void {
  // A chunky toy-like TV. Bezel only: the screen area stays clear so the broadcast shows through.
  r(c, 0, 0, w, h, P.ink);
  r(c, 3, 3, w - 6, h - 6, P.violet);
  r(c, 3, 3, w - 6, 3, P.lilac);
  r(c, 3, h - 6, w - 6, 3, P.plum);
  c.clearRect(8, 8, w - 16, h - 24);
  for (const kx of [w - 22, w - 34]) (r(c, kx, h - 13, 6, 6, P.gold), r(c, kx, h - 13, 6, 2, P.lemon));
  for (let x = 12; x < 52; x += 4) r(c, x, h - 12, 2, 4, P.plum); // speaker grille
}

function arMap(c: Ctx): void {
  // 44 x 40, the state, roughly. The river side is jagged; the south-west corner steps in.
  const jag = [0, 1, 2, 1, 0, -1, 0, 2, 3, 2, 1, 0, 1, 2, 1, 0, -1, -2, -1, 0];
  for (let y = 0; y < 40; y++) {
    const left = y > 30 ? 6 : 0;
    const right = 38 + jag[Math.floor(y / 2)];
    r(c, left, y, right - left, 1, P.lime);
    r(c, right - 2, y, 2, 1, P.green);
  }
  // The radar return: a white core with a dithered blue edge, right over everybody.
  for (let y = 4; y < 36; y++) {
    for (let x = 4; x < 38; x++) {
      const d = Math.hypot((x - 20) / 15, (y - 19) / 13);
      const t = BAYER4[((y & 3) << 2) | (x & 3)];
      if (d < 0.55) r(c, x, y, 1, 1, P.white);
      else if (d < 1 && t > (d - 0.55) / 0.45) r(c, x, y, 1, 1, d < 0.75 ? P.ice : P.sky);
    }
  }
  r(c, 13, 18, 2, 2, P.red); // you are here
}

function car(c: Ctx, body: string, light: string, dark: string): void {
  // 24 x 12 side view, facing right, shown at 2x.
  r(c, 7, 0, 10, 5, body);
  r(c, 7, 0, 10, 1, light);
  r(c, 8, 1, 4, 3, P.ice);
  r(c, 13, 1, 3, 3, P.ice);
  r(c, 8, 1, 1, 2, P.white);
  r(c, 1, 4, 22, 5, body);
  r(c, 0, 5, 24, 4, body);
  r(c, 1, 4, 22, 1, light);
  r(c, 0, 8, 24, 1, dark);
  r(c, 12, 5, 1, 3, dark);
  r(c, 22, 5, 2, 2, P.lemon); // headlight
  r(c, 0, 5, 1, 2, P.red);
  r(c, 3, 8, 5, 4, P.ink);
  r(c, 16, 8, 5, 4, P.ink);
  r(c, 5, 9, 1, 2, P.mist);
  r(c, 18, 9, 1, 2, P.mist);
}

function lotCart(c: Ctx): void {
  // 14 x 10 shopping cart, side view, abandoned at a jaunty angle.
  r(c, 3, 0, 11, 6, P.steel);
  r(c, 4, 1, 9, 4, P.mist);
  for (const x of [6, 9, 12]) r(c, x, 1, 1, 4, P.steel);
  r(c, 0, 0, 3, 1, P.orange);
  r(c, 2, 1, 1, 3, P.steel);
  r(c, 4, 6, 9, 1, P.steel);
  r(c, 4, 8, 2, 2, P.orange);
  r(c, 11, 8, 2, 2, P.orange);
}

function runner(c: Ctx, frame: number, shirt: string, dark: string): void {
  // 10 x 16 tiny panicking person, two frames.
  r(c, 3, 0, 4, 4, P.skin);
  r(c, 3, 0, 4, 1, P.brown);
  r(c, 2, 4, 6, 6, shirt);
  r(c, 2, 9, 6, 1, dark);
  r(c, frame ? 0 : 8, 3, 2, 3, P.skin); // flailing arms
  r(c, frame ? 8 : 0, 6, 2, 3, P.skin);
  r(c, 2, 10, 6, 2, P.blue);
  if (frame) {
    r(c, 1, 12, 2, 4, P.blue);
    r(c, 7, 12, 2, 3, P.blue);
  } else {
    r(c, 3, 12, 2, 4, P.blue);
    r(c, 5, 12, 2, 3, P.blue);
  }
}

function store(c: Ctx): void {
  // 66 x 56 cheerful teal supermarket, shown at 2x. The name goes on the sign board in real text.
  box(c, 0, 0, 66, 12, P.navy, P.deep, P.ink); // sign board
  for (const sx of [3, 61]) r(c, sx, 5, 2, 2, P.lemon); // little stars
  // Striped awning with a scalloped edge.
  for (let x = 0; x < 66; x += 6) (r(c, x, 12, 3, 5, P.red), r(c, x + 3, 12, 3, 5, P.white));
  for (let x = 0; x < 66; x += 3) r(c, x + 1, 17, 1, 1, x % 6 ? P.white : P.red);
  r(c, 0, 12, 66, 1, P.crimson);
  // Teal siding.
  r(c, 0, 18, 66, 38, P.aqua);
  for (let y = 21; y < 54; y += 4) r(c, 0, y, 66, 1, P.teal);
  r(c, 0, 18, 66, 1, P.mint);
  for (const wx of [2, 42]) {
    box(c, wx, 26, 22, 22, P.white, P.white, P.mist); // window frame
    r(c, wx + 1, 27, 20, 20, P.ice); // glass, full of panicking silhouettes
    for (const [px, h] of [[3, 9], [8, 11], [13, 8], [17, 10]]) {
      r(c, wx + px, 47 - h, 3, h, P.deep);
      r(c, wx + px, 45 - h, 3, 2, P.deep);
    }
    r(c, wx + 2, 36, 1, 3, P.white); // glints
    r(c, wx + 3, 35, 1, 2, P.white);
  }
  box(c, 3, 27, 20, 7, P.lemon, P.white, P.gold); // PANIC SALE
  tiny(c, 3, 28, 'PANIC', P.red);
  box(c, 43, 27, 20, 12, P.white, P.white, P.mist); // NO MILK
  tiny(c, 49, 28, 'NO', P.red);
  tiny(c, 46, 33, 'MILK', P.blue);
  box(c, 24, 19, 18, 7, P.green, P.lime, P.pine); // OPEN
  tiny(c, 25, 20, 'OPEN', P.white);
  box(c, 24, 28, 18, 28, P.white, P.white, P.mist); // doors, jammed with people
  r(c, 25, 30, 7, 26, P.ice);
  r(c, 34, 30, 7, 26, P.ice);
  for (const px of [26, 29, 35, 38]) (r(c, px, 42, 3, 14, P.deep), r(c, px, 39, 3, 3, P.deep));
  r(c, 0, 54, 66, 2, P.steel);
}

function sun(c: Ctx): void {
  // 24 x 24 a big happy sun in sunglasses. It is 36 degrees and sunny.
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    for (let d = 9; d < 12; d++) r(c, Math.round(12 + Math.cos(a) * d - 0.5), Math.round(12 + Math.sin(a) * d - 0.5), 1, 1, P.amber);
  }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const d = Math.hypot(x - 11.5, y - 11.5);
    if (d < 7.5) r(c, x, y, 1, 1, d < 5.5 && x + y < 22 ? P.lemon : P.gold);
  }
  r(c, 6, 9, 5, 3, P.ink); // shades
  r(c, 13, 9, 5, 3, P.ink);
  r(c, 11, 9, 2, 1, P.ink);
  r(c, 7, 10, 1, 1, P.white);
  r(c, 14, 10, 1, 1, P.white);
  r(c, 9, 15, 6, 1, P.brown); // grin
  r(c, 8, 14, 1, 1, P.brown);
  r(c, 15, 14, 1, 1, P.brown);
}

function flame(c: Ctx, f: number): void {
  // 8 x 12
  r(c, 1, 6, 6, 6, P.orange);
  r(c, 2, f ? 2 : 3, 4, 6, P.amber);
  r(c, 3, f ? 0 : 1, 2, 4, P.lemon);
  r(c, 0, 11, 8, 1, P.slate);
}

function flake(c: Ctx): void {
  r(c, 1, 0, 1, 3, P.white);
  r(c, 0, 1, 3, 1, P.white);
}

function bigFlake(c: Ctx): void {
  // 15 x 15 for the forecast map
  const col = P.white;
  r(c, 7, 0, 1, 15, col);
  r(c, 0, 7, 15, 1, col);
  for (let i = 0; i < 15; i++) r(c, i, i, 1, 1, col);
  for (let i = 0; i < 15; i++) r(c, 14 - i, i, 1, 1, col);
  r(c, 6, 6, 3, 3, P.ice);
}

export function bakeAll(scene: Phaser.Scene): void {
  bake(scene, 'milk', 22, 26, milk);
  bake(scene, 'bread', 22, 16, bread);
  bake(scene, 'church-lady', 30, 44, churchLady);
  bake(scene, 'cart-rammer', 30, 44, cartRammer);
  bake(scene, 'hand-lady', 48, 14, (c) => hand(c, knit, P.lilac, 0, false));
  bake(scene, 'hand-rammer', 48, 14, (c) => hand(c, plaid, P.lime, 9, true));
  bake(scene, 'shelf-set-milk', 135, 240, (c) => shelfSet(c, true));
  bake(scene, 'shelf-set-bread', 135, 240, (c) => shelfSet(c, false));
  bake(scene, 'cart-big', 110, 50, cartBig);
  bake(scene, 'arm', 30, 36, arm);
  bake(scene, 'warn', 16, 16, warn);
  bake(scene, 'cart-me', 22, 40, (c) => cartMe(c, 0));
  bake(scene, 'cart-me1', 22, 40, (c) => cartMe(c, 1));
  bake(scene, 'cart-them', 22, 40, (c) => cartThem(c, P.aqua, P.mint, P.teal, P.brown));
  bake(scene, 'cart-them2', 22, 40, (c) => cartThem(c, P.pink, P.rose, P.crimson, P.gold));
  bake(scene, 'grandma', 28, 40, grandma);
  bake(scene, 'puddle', 30, 22, puddle);
  bake(scene, 'coupon', 18, 11, coupon);
  bake(scene, 'icon-milk', 10, 12, iconMilk);
  bake(scene, 'icon-bread', 12, 9, iconBread);
  bake(scene, 'snack', 18, 13, snackCakes);
  bake(scene, 'floor', 20, 20, floorTile);
  bake(scene, 'shelf-side', 23, 120, (c) => shelfSide(c, false));
  bake(scene, 'shelf-side-r', 23, 120, (c) => shelfSide(c, true));
  bake(scene, 'armap', 44, 40, arMap);
  bake(scene, 'lot-cart', 14, 10, lotCart);
  bake(scene, 'weatherman', 40, 44, weatherman);
  bake(scene, 'tv', 240, 200, (c) => tvFrame(c, 240, 200));
  bake(scene, 'car-me', 24, 12, (c) => car(c, P.red, P.rose, P.crimson));
  bake(scene, 'car-a', 24, 12, (c) => car(c, P.orange, P.amber, P.rust));
  bake(scene, 'car-b', 24, 12, (c) => car(c, P.green, P.lime, P.pine));
  bake(scene, 'car-c', 24, 12, (c) => car(c, P.gold, P.lemon, P.amber));
  bake(scene, 'car-d', 24, 12, (c) => car(c, P.violet, P.lilac, P.plum));
  bake(scene, 'car-e', 24, 12, (c) => car(c, P.white, P.white, P.mist));
  bake(scene, 'run0', 10, 16, (c) => runner(c, 0, P.orange, P.rust));
  bake(scene, 'run1', 10, 16, (c) => runner(c, 1, P.orange, P.rust));
  bake(scene, 'runB0', 10, 16, (c) => runner(c, 0, P.pink, P.crimson));
  bake(scene, 'runB1', 10, 16, (c) => runner(c, 1, P.pink, P.crimson));
  bake(scene, 'me0', 10, 16, (c) => runner(c, 0, P.red, P.crimson));
  bake(scene, 'me1', 10, 16, (c) => runner(c, 1, P.red, P.crimson));
  bake(scene, 'store', 66, 56, store);
  bake(scene, 'sun', 24, 24, sun);
  bake(scene, 'flame0', 8, 12, (c) => flame(c, 0));
  bake(scene, 'flame1', 8, 12, (c) => flame(c, 1));
  bake(scene, 'flake', 3, 3, flake);
  bake(scene, 'bigflake', 15, 15, bigFlake);
  bake(scene, 'sky', 135, 150, (c) => daySky(c, 135, 150));
  bake(scene, 'sky-tall', 135, 240, (c) => daySky(c, 135, 240));
  bake(scene, 'px', 1, 1, (c) => r(c, 0, 0, 1, 1, P.white));

  const a = scene.anims;
  const two = (key: string, k0: string, k1: string, fps: number): void => {
    if (!a.exists(key)) a.create({ key, frames: [{ key: k0 }, { key: k1 }], frameRate: fps, repeat: -1 });
  };
  two('run-a', 'run0', 'run1', 10);
  two('run-b', 'runB0', 'runB1', 12);
  two('run-me', 'me0', 'me1', 12);
  two('burn', 'flame0', 'flame1', 6);
}
