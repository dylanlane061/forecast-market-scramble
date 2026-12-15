import Phaser from 'phaser';
import { C, FONT, TITLE_FONT } from '../config';

const INK = 0x2e222f;

export type Size = 8 | 16 | 24;

/** Pixel text. Press Start 2P only stays crisp at 8, 16 or 24 px. */
export function txt(
  scene: Phaser.Scene,
  x: number,
  y: number,
  s: string,
  size: Size = 8,
  color: string = C.text,
  opts: { wrap?: number; align?: 'left' | 'center' | 'right'; stroke?: boolean } = {},
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, s, {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    align: opts.align ?? 'left',
    lineSpacing: Math.round(size * 0.5),
    wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
    stroke: opts.stroke === false ? undefined : C.ink,
    strokeThickness: opts.stroke === false ? 0 : size >= 16 ? 4 : 3,
  });
  if (opts.align === 'center') t.setOrigin(0.5, 0);
  if (opts.align === 'right') t.setOrigin(1, 0);
  return t;
}

/** A word that pops up big, holds long enough to read, then floats away. */
export function pop(scene: Phaser.Scene, x: number, y: number, s: string, color: string = C.gold, size: Size = 16): void {
  const t = txt(scene, x, y, s, size, color, { align: 'center', wrap: 250 }).setDepth(900);
  t.x = Phaser.Math.Clamp(x, t.width / 2 + 4, 270 - t.width / 2 - 4);
  t.setScale(0.3);
  scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.Out' });
  scene.tweens.add({ targets: t, y: y - 30, alpha: 0, delay: 1000, duration: 600, onComplete: () => t.destroy() });
}

/** The speech bubble on screen, if any. A new line replaces it, so they never pile up. */
const bubbles = new WeakMap<Phaser.Scene, Phaser.GameObjects.Container>();

/** A speech bubble with a tail, near a speaker, big enough to read and up long enough to read it. */
export function say(scene: Phaser.Scene, x: number, y: number, s: string, ms = 1600, color: string = C.ink): void {
  bubbles.get(scene)?.destroy();
  const hold = Math.max(2400, ms * 1.6);
  const maxW = 236;
  const size = s.length <= 40 ? 16 : 8;
  const t = scene.add
    .text(0, 0, s, { fontFamily: FONT, fontSize: `${size}px`, color, wordWrap: { width: maxW }, lineSpacing: size / 2, align: 'center' })
    .setOrigin(0.5);
  const w = t.width + 12;
  const h = t.height + 10;
  const bx = Phaser.Math.Clamp(x, w / 2 + 3, 270 - w / 2 - 3);
  const by = Phaser.Math.Clamp(y, h / 2 + 74, 470 - h / 2); // never over the HUD and ticker
  const tx = Phaser.Math.Clamp(x, bx - w / 2 + 8, bx + w / 2 - 8);
  const g = scene.add.graphics();
  g.fillStyle(INK, 1).fillRoundedRect(bx - w / 2 - 2, by - h / 2 - 2, w + 4, h + 4, 5);
  g.fillTriangle(tx - 7, by + h / 2, tx + 7, by + h / 2, tx, by + h / 2 + 10);
  g.fillStyle(0xffffff, 1).fillRoundedRect(bx - w / 2, by - h / 2, w, h, 4);
  g.fillTriangle(tx - 4, by + h / 2 - 1, tx + 4, by + h / 2 - 1, tx, by + h / 2 + 6);
  t.setPosition(bx, by);
  const box = scene.add.container(0, 0, [g, t]).setDepth(950);
  bubbles.set(scene, box);
  box.setScale(0.6);
  scene.tweens.add({ targets: box, scale: 1, duration: 120, ease: 'Back.Out' });
  box.setPosition(bx * 0.4, by * 0.4); // keeps the pop-in centred on the bubble
  scene.tweens.add({ targets: box, x: 0, y: 0, duration: 120, ease: 'Back.Out' });
  scene.time.delayedCall(hold, () => {
    if (!box.active) return;
    scene.tweens.add({ targets: box, alpha: 0, duration: 250, onComplete: () => box.destroy() });
  });
}

/** A big chunky title in Pixelify Sans, with a thick outline and a drop shadow, like a mobile game logo. */
export function title(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color: string = C.text): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, s, {
    fontFamily: TITLE_FONT,
    fontStyle: 'bold',
    fontSize: `${size}px`,
    color,
    align: 'center',
    stroke: C.ink,
    strokeThickness: Math.max(4, Math.round(size / 6)),
    padding: { x: 4, y: 4 },
  });
  t.setShadow(0, Math.max(2, Math.round(size / 12)), C.ink, 0, true, true);
  // Never wider than the screen, even if the title font is slow and the fallback is wider.
  const fit = (): void => {
    let px = size;
    t.setFontSize(px);
    while (t.width > 258 && px > 12) t.setFontSize((px -= 2));
  };
  fit();
  document.fonts?.ready.then(() => t.active && fit());
  return t.setOrigin(0.5, 0);
}

/** A rounded panel with a dark outline and a drop shadow under it. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number, edge = 0xffffff): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(INK, 1).fillRoundedRect(x - 2, y + 2, w + 4, h + 4, 8); // drop shadow
  g.fillStyle(INK, 1).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 8);
  g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h, 6);
  g.fillStyle(edge, 0.35).fillRoundedRect(x + 3, y + 2, w - 6, 3, 1); // a shine along the top
  return g;
}

/** A chunky candy-style button: a coloured top over a darker lip. Returns the parts so they can pulse. */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  label: string,
  fill: number,
  lip: number,
  size: Size = 16,
): Phaser.GameObjects.Container {
  const h = size + 18;
  const g = scene.add.graphics();
  g.fillStyle(INK, 1).fillRoundedRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 8, 10);
  g.fillStyle(lip, 1).fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 8);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 8);
  g.fillStyle(0xffffff, 0.4).fillRoundedRect(-w / 2 + 5, -h / 2 + 3, w - 10, 3, 1);
  const t = txt(scene, 0, -size / 2, label, size, C.text, { align: 'center' });
  return scene.add.container(x, y, [g, t]);
}
