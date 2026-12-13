import Phaser from 'phaser';

/**
 * All the art, drawn in code as small pixel sprites and shown at 2x.
 * Simple on purpose: chunky shapes, bold colours, no outlines anyone will grade.
 */

type Ctx = CanvasRenderingContext2D;

function bake(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  draw(c);
  scene.textures.addCanvas(key, cv);
}

function r(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

const INK = '#1a1626';

/* ---------- Items ---------- */

function milk(c: Ctx): void {
  // 14 x 18 gallon jug
  r(c, 4, 0, 6, 3, '#2e6be0'); // cap
  r(c, 3, 3, 8, 2, INK);
  r(c, 4, 3, 6, 2, '#f4f4ff');
  r(c, 1, 5, 12, 13, INK);
  r(c, 2, 5, 10, 12, '#f4f4ff');
  r(c, 9, 6, 3, 4, INK); // handle hole
  r(c, 10, 7, 1, 2, '#d8d8ea');
  r(c, 2, 9, 10, 5, '#2e6be0'); // label
  r(c, 3, 10, 3, 1, '#ffffff');
  r(c, 3, 12, 6, 1, '#8fd3ff');
  r(c, 2, 16, 10, 1, '#c9c9dd');
}

function bread(c: Ctx): void {
  // 18 x 14 bagged loaf
  r(c, 1, 3, 16, 11, INK);
  r(c, 2, 2, 14, 11, INK);
  r(c, 2, 3, 14, 10, '#e8b06a');
  r(c, 3, 2, 12, 2, '#c98640');
  r(c, 2, 6, 14, 4, '#ffffff'); // bag label
  r(c, 4, 7, 2, 2, '#ff5a4a');
  r(c, 7, 7, 2, 2, '#ffd35a');
  r(c, 10, 7, 2, 2, '#2e6be0');
  r(c, 15, 0, 3, 4, '#ffd35a'); // twist tie
}

/* ---------- People, from behind and the side (shelf view) ---------- */

function playerBack(c: Ctx): void {
  // 24 x 30: you, from behind. Red flannel, camo cap on backwards, hair poking out.
  r(c, 7, 0, 10, 3, '#4b6b3a');
  r(c, 6, 2, 12, 3, '#4b6b3a');
  r(c, 9, 1, 2, 1, '#6e8f4e');
  r(c, 5, 5, 14, 8, '#5a3a22'); // hair
  r(c, 4, 7, 2, 4, '#e7b48b'); // ears
  r(c, 18, 7, 2, 4, '#e7b48b');
  r(c, 8, 13, 8, 2, '#e7b48b'); // neck
  r(c, 2, 15, 20, 15, '#c8342c'); // flannel
  for (let x = 2; x < 22; x += 4) r(c, x, 15, 1, 15, '#8a1f1b');
  for (let y = 18; y < 30; y += 4) r(c, 2, y, 20, 1, '#8a1f1b');
  r(c, 0, 16, 3, 10, '#c8342c'); // arms
  r(c, 21, 16, 3, 10, '#c8342c');
  r(c, 0, 26, 3, 3, '#e7b48b');
  r(c, 21, 26, 3, 3, '#e7b48b');
}

function churchLady(c: Ctx): void {
  // 28 x 40: enormous hat, pearls, purple suit, pointed finger of judgment.
  r(c, 0, 6, 28, 3, '#9b3fbf'); // brim
  r(c, 6, 0, 16, 7, '#9b3fbf');
  r(c, 8, 1, 3, 3, '#ffd35a'); // hat flower
  r(c, 17, 2, 3, 3, '#ff9bd2');
  r(c, 8, 9, 12, 10, '#c98a5e'); // face
  r(c, 6, 9, 3, 8, '#e8e2f0'); // curls
  r(c, 19, 9, 3, 8, '#e8e2f0');
  r(c, 10, 12, 2, 2, INK);
  r(c, 16, 12, 2, 2, INK);
  r(c, 11, 16, 6, 1, '#8a1f1b'); // pursed lips
  r(c, 9, 19, 10, 2, '#ffffff'); // pearls
  for (let x = 9; x < 19; x += 2) r(c, x, 20, 1, 1, '#c9c9dd');
  r(c, 4, 21, 20, 19, '#6a2a96'); // suit
  r(c, 13, 21, 2, 19, '#4a1a70');
  r(c, 0, 23, 5, 10, '#6a2a96');
  r(c, 23, 23, 5, 10, '#6a2a96');
}

function cartRammer(c: Ctx): void {
  // 28 x 40: trucker cap, wraparound shades, mustache, sleeveless camo.
  r(c, 5, 0, 18, 6, '#ff5a4a');
  r(c, 5, 0, 18, 2, '#ffffff');
  r(c, 3, 5, 22, 2, '#ff5a4a'); // bill
  r(c, 6, 7, 16, 12, '#e7a77b'); // face
  r(c, 6, 9, 16, 3, INK); // shades
  r(c, 8, 10, 4, 1, '#8fd3ff');
  r(c, 16, 10, 4, 1, '#8fd3ff');
  r(c, 8, 14, 12, 3, '#5a3a22'); // mustache
  r(c, 10, 17, 8, 1, '#8a1f1b');
  r(c, 3, 19, 22, 21, '#5d6b3a'); // camo vest
  r(c, 6, 23, 5, 4, '#3d4a24');
  r(c, 15, 28, 6, 5, '#7a8a4e');
  r(c, 8, 33, 5, 4, '#3d4a24');
  r(c, 0, 19, 4, 14, '#e7a77b'); // big arms
  r(c, 24, 19, 4, 14, '#e7a77b');
}

function hand(c: Ctx, sleeve: string, cuff: string, skin: string): void {
  // 40 x 10, reaching right. Sleeve runs off the left edge.
  r(c, 0, 1, 26, 8, sleeve);
  r(c, 24, 0, 3, 10, cuff);
  r(c, 27, 2, 9, 6, skin);
  r(c, 34, 1, 5, 2, skin); // fingers
  r(c, 35, 4, 5, 2, skin);
  r(c, 34, 7, 4, 2, skin);
  r(c, 29, 0, 3, 2, skin); // thumb
}

/* ---------- Shelf view set ---------- */

function shelf(c: Ctx, w: number, h: number): void {
  r(c, 0, 0, w, h, '#2a2f4a');
  // back panel pegboard
  r(c, 4, 4, w - 8, h - 8, '#3a405f');
  for (let y = 8; y < h - 8; y += 6) for (let x = 8; x < w - 8; x += 6) r(c, x, y, 1, 1, '#2a2f4a');
  // three shelf boards
  for (const y of [56, 92, 128]) {
    r(c, 2, y, w - 4, 4, '#c9c9dd');
    r(c, 2, y + 4, w - 4, 2, '#7a7f9a');
    r(c, 10, y + 6, 18, 4, '#ffd35a'); // price tag
    r(c, w - 30, y + 6, 18, 4, '#ff5a4a');
  }
  // sign on top
  r(c, 0, 0, w, 16, '#1a1626');
}

function cartFront(c: Ctx): void {
  // 34 x 26: the cart, seen from behind, beside you.
  r(c, 0, 2, 34, 2, '#c9c9dd');
  for (let x = 1; x < 34; x += 4) r(c, x, 4, 1, 14, '#9aa0b8');
  for (let y = 6; y < 18; y += 4) r(c, 1, y, 32, 1, '#9aa0b8');
  r(c, 0, 4, 2, 14, '#c9c9dd');
  r(c, 32, 4, 2, 14, '#c9c9dd');
  r(c, 0, 18, 34, 2, '#c9c9dd');
  r(c, 2, 20, 2, 4, '#7a7f9a');
  r(c, 30, 20, 2, 4, '#7a7f9a');
  r(c, 1, 23, 5, 3, INK);
  r(c, 28, 23, 5, 3, INK);
}

function warn(c: Ctx): void {
  // 16 x 16 warning sign
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(8, 0);
  c.lineTo(16, 15);
  c.lineTo(0, 15);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffd35a';
  c.beginPath();
  c.moveTo(8, 2);
  c.lineTo(14, 14);
  c.lineTo(2, 14);
  c.closePath();
  c.fill();
  r(c, 7, 5, 2, 5, INK);
  r(c, 7, 11, 2, 2, INK);
}

/* ---------- Top-down aisle ---------- */

function cartTop(c: Ctx, shirt: string, hair: string, faceDown: boolean): void {
  // 16 x 26. faceDown: shopper behind the cart at the top (coming toward you).
  const cy = faceDown ? 10 : 0;
  r(c, 1, cy, 14, 16, '#9aa0b8');
  r(c, 2, cy + 1, 12, 14, '#5a6078');
  for (let x = 4; x < 14; x += 3) r(c, x, cy + 1, 1, 14, '#9aa0b8');
  for (let y = cy + 4; y < cy + 15; y += 3) r(c, 2, y, 12, 1, '#9aa0b8');
  const py = faceDown ? 0 : 16;
  r(c, 2, py + 3, 12, 7, shirt); // shoulders
  r(c, 4, py + 1, 8, 7, hair); // head from above
  r(c, 3, faceDown ? py + 8 : py + 1, 10, 2, '#c9c9dd'); // handle
}

function grandma(c: Ctx): void {
  // 18 x 28 mobility scooter, flag on a pole, basket of coupons.
  r(c, 8, 0, 1, 8, '#c9c9dd');
  r(c, 9, 0, 6, 4, '#ff5a4a');
  r(c, 2, 6, 14, 6, '#c9c9dd'); // basket
  r(c, 3, 7, 3, 2, '#8ff0a0');
  r(c, 7, 8, 4, 2, '#ffd35a');
  r(c, 1, 12, 16, 16, '#e0402e'); // scooter
  r(c, 0, 14, 2, 5, INK);
  r(c, 16, 14, 2, 5, INK);
  r(c, 0, 22, 2, 5, INK);
  r(c, 16, 22, 2, 5, INK);
  r(c, 4, 15, 10, 8, '#7d5ba6'); // cardigan
  r(c, 5, 17, 8, 6, '#e8e2f0'); // white hair bun from above
  r(c, 7, 18, 4, 4, '#ffffff');
}

function puddle(c: Ctx): void {
  c.fillStyle = '#f4f4ff';
  c.beginPath();
  c.ellipse(12, 7, 11, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c9e6ff';
  c.beginPath();
  c.ellipse(9, 6, 5, 2, 0, 0, Math.PI * 2);
  c.fill();
  r(c, 15, 2, 7, 4, '#2e6be0'); // the jug that caused it
  r(c, 17, 1, 3, 1, '#2e6be0');
}

function coupon(c: Ctx): void {
  r(c, 0, 0, 16, 10, INK);
  r(c, 1, 1, 14, 8, '#8ff0a0');
  for (let x = 1; x < 15; x += 2) r(c, x, 1, 1, 1, INK);
  r(c, 3, 3, 10, 1, '#2e6b3a');
  r(c, 3, 5, 6, 1, '#2e6b3a');
}

function snackCakes(c: Ctx): void {
  r(c, 0, 0, 16, 12, INK);
  r(c, 1, 1, 14, 10, '#4fa3e8');
  r(c, 3, 3, 4, 4, '#f6e2b8'); // the face on the box. Not anyone in particular.
  r(c, 4, 4, 1, 1, INK);
  r(c, 9, 3, 5, 2, '#ffffff');
  r(c, 9, 6, 5, 2, '#ffd35a');
}

function floorTile(c: Ctx): void {
  r(c, 0, 0, 32, 32, '#d8d4c4');
  r(c, 0, 0, 16, 16, '#c4bfae');
  r(c, 16, 16, 16, 16, '#c4bfae');
  r(c, 3, 21, 2, 1, '#b0aa96'); // scuffs
  r(c, 22, 6, 3, 1, '#b0aa96');
}

function shelfTop(c: Ctx): void {
  // 34 x 64 strip of shelving seen from above, packed with stuff.
  r(c, 0, 0, 34, 64, '#4a5070');
  r(c, 2, 0, 30, 64, '#6a7090');
  const cols = ['#ff5a4a', '#ffd35a', '#2e6be0', '#8ff0a0', '#ff9bd2', '#f4f4ff', '#e8b06a'];
  let i = 0;
  for (let y = 2; y < 62; y += 6) {
    for (let x = 4; x < 30; x += 7) {
      r(c, x, y, 5, 4, cols[(i * 5 + y) % cols.length]);
      i++;
    }
  }
}

/* ---------- Intro set ---------- */

function weatherman(c: Ctx): void {
  // 40 x 44 bust: blow-dried hair, sweat, loosened tie, haunted eyes.
  r(c, 8, 0, 24, 6, '#3a2a1a');
  r(c, 6, 3, 28, 6, '#3a2a1a');
  r(c, 9, 6, 22, 18, '#f0c09a');
  r(c, 7, 11, 3, 6, '#f0c09a');
  r(c, 30, 11, 3, 6, '#f0c09a');
  r(c, 12, 11, 5, 4, '#ffffff');
  r(c, 23, 11, 5, 4, '#ffffff');
  r(c, 14, 12, 2, 2, INK);
  r(c, 25, 12, 2, 2, INK);
  r(c, 11, 9, 7, 1, '#3a2a1a'); // worried brows
  r(c, 22, 9, 7, 1, '#3a2a1a');
  r(c, 15, 19, 10, 3, INK); // open mouth
  r(c, 16, 20, 8, 1, '#ff5a4a');
  r(c, 31, 7, 2, 3, '#8fd3ff'); // sweat
  r(c, 5, 14, 2, 3, '#8fd3ff');
  r(c, 0, 26, 40, 18, '#2a3a6a'); // suit
  r(c, 14, 24, 12, 8, '#ffffff'); // collar
  r(c, 18, 26, 5, 18, '#ff5a4a'); // tie, askew
  r(c, 20, 24, 4, 3, '#c8342c');
}

function tvFrame(c: Ctx, w: number, h: number): void {
  r(c, 0, 0, w, h, '#2a1f18');
  r(c, 4, 4, w - 8, h - 8, '#5a4030');
  r(c, 8, 8, w - 16, h - 24, INK);
  r(c, w - 22, h - 13, 6, 6, '#c9c9dd');
  r(c, w - 34, h - 13, 6, 6, '#c9c9dd');
}

function car(c: Ctx, body: string): void {
  // 40 x 18, side view, facing right.
  r(c, 10, 0, 18, 7, body);
  r(c, 12, 1, 6, 5, '#8fd3ff');
  r(c, 20, 1, 6, 5, '#8fd3ff');
  r(c, 0, 6, 40, 7, body);
  r(c, 37, 7, 3, 2, '#ffd35a'); // headlight
  r(c, 0, 7, 2, 2, '#ff5a4a');
  r(c, 4, 12, 9, 6, INK);
  r(c, 27, 12, 9, 6, INK);
  r(c, 6, 14, 5, 2, '#9aa0b8');
  r(c, 29, 14, 5, 2, '#9aa0b8');
}

function runner(c: Ctx, frame: number, shirt: string): void {
  // 10 x 16 tiny panicking person, two frames.
  r(c, 3, 0, 4, 4, '#e7b48b');
  r(c, 2, 4, 6, 6, shirt);
  r(c, frame ? 0 : 8, 3, 2, 3, '#e7b48b'); // flailing arms
  r(c, frame ? 8 : 0, 6, 2, 3, '#e7b48b');
  r(c, 2, 10, 6, 2, '#2a3a6a');
  if (frame) {
    r(c, 1, 12, 2, 4, '#2a3a6a');
    r(c, 7, 12, 2, 3, '#2a3a6a');
  } else {
    r(c, 3, 12, 2, 4, '#2a3a6a');
    r(c, 5, 12, 2, 3, '#2a3a6a');
  }
}

function store(c: Ctx): void {
  // 120 x 90 storefront.
  r(c, 0, 10, 120, 80, '#8a6a4a');
  r(c, 0, 10, 120, 4, '#5a4030');
  r(c, 0, 0, 120, 22, '#1a1626'); // sign board
  r(c, 4, 64, 34, 26, '#8fd3ff'); // windows
  r(c, 82, 64, 34, 26, '#8fd3ff');
  r(c, 44, 56, 32, 34, '#1a1626'); // door frame
  r(c, 46, 58, 13, 32, '#c9e6ff');
  r(c, 61, 58, 13, 32, '#c9e6ff');
  r(c, 8, 70, 26, 6, '#ffd35a'); // OPEN-ish posters
  r(c, 86, 70, 26, 6, '#ff5a4a');
}

function flame(c: Ctx, f: number): void {
  // 8 x 12
  r(c, 1, 6, 6, 6, '#ff5a4a');
  r(c, 2, f ? 2 : 3, 4, 6, '#ff8a2a');
  r(c, 3, f ? 0 : 1, 2, 4, '#ffd35a');
  r(c, 0, 11, 8, 1, '#5a4030');
}

function flake(c: Ctx): void {
  r(c, 1, 0, 1, 3, '#ffffff');
  r(c, 0, 1, 3, 1, '#ffffff');
}

function bigFlake(c: Ctx): void {
  // 15 x 15 for the forecast map
  const col = '#ffffff';
  r(c, 7, 0, 1, 15, col);
  r(c, 0, 7, 15, 1, col);
  for (let i = 0; i < 15; i++) r(c, i, i, 1, 1, col);
  for (let i = 0; i < 15; i++) r(c, 14 - i, i, 1, 1, col);
}

export function bakeAll(scene: Phaser.Scene): void {
  bake(scene, 'milk', 14, 18, milk);
  bake(scene, 'bread', 18, 14, bread);
  bake(scene, 'player-back', 24, 30, playerBack);
  bake(scene, 'church-lady', 28, 40, churchLady);
  bake(scene, 'cart-rammer', 28, 40, cartRammer);
  bake(scene, 'hand-lady', 40, 10, (c) => hand(c, '#6a2a96', '#ffffff', '#c98a5e'));
  bake(scene, 'hand-rammer', 40, 10, (c) => hand(c, '#5d6b3a', '#3d4a24', '#e7a77b'));
  bake(scene, 'shelf', 262, 164, (c) => shelf(c, 262, 164));
  bake(scene, 'cart-front', 34, 26, cartFront);
  bake(scene, 'warn', 16, 16, warn);
  bake(scene, 'cart-me', 16, 26, (c) => cartTop(c, '#c8342c', '#4b6b3a', false));
  bake(scene, 'cart-them', 16, 26, (c) => cartTop(c, '#2e6be0', '#3a2a1a', true));
  bake(scene, 'cart-them2', 16, 26, (c) => cartTop(c, '#5d6b3a', '#ff5a4a', true));
  bake(scene, 'grandma', 18, 28, grandma);
  bake(scene, 'puddle', 24, 14, puddle);
  bake(scene, 'coupon', 16, 10, coupon);
  bake(scene, 'snack', 16, 12, snackCakes);
  bake(scene, 'floor', 32, 32, floorTile);
  bake(scene, 'shelf-top', 34, 64, shelfTop);
  bake(scene, 'weatherman', 40, 44, weatherman);
  bake(scene, 'tv', 240, 200, (c) => tvFrame(c, 240, 200));
  bake(scene, 'car-me', 40, 18, (c) => car(c, '#2e6be0'));
  bake(scene, 'car-a', 40, 18, (c) => car(c, '#ff5a4a'));
  bake(scene, 'car-b', 40, 18, (c) => car(c, '#8ff0a0'));
  bake(scene, 'car-c', 40, 18, (c) => car(c, '#ffd35a'));
  bake(scene, 'car-d', 40, 18, (c) => car(c, '#c9c9dd'));
  bake(scene, 'run0', 10, 16, (c) => runner(c, 0, '#ff5a4a'));
  bake(scene, 'run1', 10, 16, (c) => runner(c, 1, '#ff5a4a'));
  bake(scene, 'runB0', 10, 16, (c) => runner(c, 0, '#ffd35a'));
  bake(scene, 'runB1', 10, 16, (c) => runner(c, 1, '#ffd35a'));
  bake(scene, 'me0', 10, 16, (c) => runner(c, 0, '#c8342c'));
  bake(scene, 'me1', 10, 16, (c) => runner(c, 1, '#c8342c'));
  bake(scene, 'store', 120, 90, store);
  bake(scene, 'flame0', 8, 12, (c) => flame(c, 0));
  bake(scene, 'flame1', 8, 12, (c) => flame(c, 1));
  bake(scene, 'flake', 3, 3, flake);
  bake(scene, 'bigflake', 15, 15, bigFlake);
  bake(scene, 'px', 1, 1, (c) => r(c, 0, 0, 1, 1, '#ffffff'));

  const a = scene.anims;
  const two = (key: string, k0: string, k1: string, fps: number): void => {
    if (!a.exists(key)) a.create({ key, frames: [{ key: k0 }, { key: k1 }], frameRate: fps, repeat: -1 });
  };
  two('run-a', 'run0', 'run1', 10);
  two('run-b', 'runB0', 'runB1', 12);
  two('run-me', 'me0', 'me1', 12);
  two('burn', 'flame0', 'flame1', 6);
}
