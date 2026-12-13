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

/** A word that pops up, wobbles and floats away. */
export function pop(scene: Phaser.Scene, x: number, y: number, s: string, color: string = C.gold, size: Size = 8): void {
  const t = txt(scene, x, y, s, size, color, { align: 'center' }).setDepth(900);
  t.setScale(0.3);
  scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.Out' });
  scene.tweens.add({ targets: t, y: y - 26, alpha: 0, delay: 500, duration: 500, onComplete: () => t.destroy() });
}

/** A speech bubble that sits near a speaker for a moment. */
export function say(scene: Phaser.Scene, x: number, y: number, s: string, ms = 1600, color: string = '#1a1c2c'): void {
  const maxW = 150;
  const t = scene.add
    .text(0, 0, s, { fontFamily: FONT, fontSize: '8px', color, wordWrap: { width: maxW }, lineSpacing: 4, align: 'center' })
    .setOrigin(0.5);
  const w = t.width + 10;
  const h = t.height + 8;
  const bx = Phaser.Math.Clamp(x, w / 2 + 2, 270 - w / 2 - 2);
  const by = Math.max(h / 2 + 40, y);
  const g = scene.add.graphics();
  g.fillStyle(0x1a1c2c, 1).fillRoundedRect(bx - w / 2 - 1, by - h / 2 - 1, w + 2, h + 2, 4);
  g.fillStyle(0xf4f4f4, 1).fillRoundedRect(bx - w / 2, by - h / 2, w, h, 3);
  t.setPosition(bx, by);
  const box = scene.add.container(0, 0, [g, t]).setDepth(950);
  box.setAlpha(0);
  scene.tweens.add({ targets: box, alpha: 1, duration: 80 });
  scene.time.delayedCall(ms, () => scene.tweens.add({ targets: box, alpha: 0, duration: 200, onComplete: () => box.destroy() }));
}
