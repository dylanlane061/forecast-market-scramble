import Phaser from 'phaser';
import { C, FONT } from '../config';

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
    stroke: opts.stroke === false ? undefined : '#1a1c2c',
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
export function say(scene: Phaser.Scene, x: number, y: number, s: string, ms = 1600, color: string = '#1a1c2c'): void {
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
  const by = Phaser.Math.Clamp(y, h / 2 + 40, 470 - h / 2);
  const tx = Phaser.Math.Clamp(x, bx - w / 2 + 8, bx + w / 2 - 8);
  const g = scene.add.graphics();
  g.fillStyle(0x1a1c2c, 1).fillRoundedRect(bx - w / 2 - 2, by - h / 2 - 2, w + 4, h + 4, 5);
  g.fillTriangle(tx - 7, by + h / 2, tx + 7, by + h / 2, tx, by + h / 2 + 10);
  g.fillStyle(0xf4f4f4, 1).fillRoundedRect(bx - w / 2, by - h / 2, w, h, 4);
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
