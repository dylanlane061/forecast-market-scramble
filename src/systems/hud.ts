import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, TITLE_FONT, W } from '../config';
import { TICKER } from './lines';
import { run } from './run';
import { txt } from './text';

/** The HUD bar's height, and the bottom of the news ticker under it. Gameplay starts below. */
export const HUD_BAR = 50;
export const HUD_H = 68;

const PAUSE = { x: 242, y: 12, size: 24 };

/**
 * The top of the screen, laid out like the concept art: milk and bread counts on the left,
 * a big snow countdown in the middle, the score and a pause button on the right, and the
 * news ticker in a red band underneath.
 */
export class Hud {
  private ticker: Phaser.GameObjects.Text;
  private ticker2: Phaser.GameObjects.Text;
  private clock: Phaser.GameObjects.Text;
  private score: Phaser.GameObjects.Text;
  private milk: Phaser.GameObjects.Text;
  private bread: Phaser.GameObjects.Text;
  private breaking?: Phaser.GameObjects.Text;
  private band: Phaser.GameObjects.Rectangle;

  constructor(private scene: Phaser.Scene) {
    const d = 800;
    // The teal bar, with a lighter lip and a dark edge, like the mockups.
    scene.add.rectangle(0, 0, W, HUD_BAR, hex(PAL.ink)).setOrigin(0).setDepth(d);
    scene.add.rectangle(0, 0, W, HUD_BAR - 2, hex(PAL.aqua)).setOrigin(0).setDepth(d);
    scene.add.rectangle(0, 0, W, HUD_BAR - 5, hex(PAL.teal)).setOrigin(0).setDepth(d);

    // Counts, left.
    scene.add.image(11, 15, 'icon-milk').setDepth(d + 1);
    scene.add.image(11, 33, 'icon-bread').setDepth(d + 1);
    this.milk = txt(scene, 22, 11, '', 8, C.text).setDepth(d + 1);
    this.bread = txt(scene, 22, 29, '', 8, C.text).setDepth(d + 1);

    // The snow countdown, centre: the one number that matters.
    txt(scene, 142, 4, 'SNOW IN', 8, PAL.foam, { align: 'center', stroke: false }).setDepth(d + 1);
    this.clock = scene.add
      .text(142, 12, '', {
        fontFamily: TITLE_FONT,
        fontStyle: 'bold',
        fontSize: '24px',
        color: C.gold,
        stroke: C.ink,
        strokeThickness: 4,
        padding: { x: 2, y: 2 },
      })
      .setOrigin(0.5, 0)
      .setDepth(d + 1);

    // Score, right, beside the pause button.
    txt(scene, 234, 11, 'SCORE', 8, PAL.foam, { align: 'right', stroke: false }).setDepth(d + 1);
    this.score = txt(scene, 234, 25, '', 8, C.text, { align: 'right' }).setDepth(d + 1);
    this.pauseButton(d + 1);

    // The news ticker, in its own band under the bar, with a NEWS tag the crawl slides under.
    this.band = scene.add.rectangle(0, HUD_BAR, W, HUD_H - HUD_BAR - 2, hex(PAL.red)).setOrigin(0).setDepth(d);
    scene.add.rectangle(0, HUD_H - 2, W, 2, hex(PAL.ink)).setOrigin(0).setDepth(d);
    this.ticker = txt(scene, W, HUD_BAR + 4, TICKER, 8, PAL.lemon, { stroke: false }).setDepth(d + 1);
    this.ticker2 = txt(scene, W, HUD_BAR + 4, TICKER, 8, PAL.lemon, { stroke: false }).setDepth(d + 1);
    this.ticker2.x = this.ticker.x + this.ticker.width;
    scene.add.rectangle(0, HUD_BAR, 40, HUD_H - HUD_BAR - 2, hex(PAL.ink)).setOrigin(0).setDepth(d + 2);
    txt(scene, 20, HUD_BAR + 4, 'NEWS', 8, C.text, { align: 'center', stroke: false }).setDepth(d + 3);

    // P or Esc pauses too.
    const kb = scene.input.keyboard;
    kb?.on('keydown-P', () => this.pause());
    kb?.on('keydown-ESC', () => this.pause());
    this.update(0);
  }

  private pauseButton(depth: number): void {
    const { x, y, size } = PAUSE;
    const g = this.scene.add.graphics().setDepth(depth);
    g.fillStyle(hex(PAL.ink), 1).fillRoundedRect(x - 2, y - 2, size + 4, size + 6, 6);
    g.fillStyle(hex(PAL.aqua), 1).fillRoundedRect(x, y, size, size, 5);
    g.fillStyle(hex(PAL.mint), 1).fillRect(x + 3, y + 2, size - 6, 2);
    g.fillStyle(hex(PAL.white), 1).fillRect(x + 7, y + 6, 3, 12).fillRect(x + 14, y + 6, 3, 12);
    // A generous hit area: the whole top-right corner of the bar.
    const zone = this.scene.add.zone(x - 8, 0, W - x + 8, HUD_BAR).setOrigin(0).setDepth(depth).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', (_p: unknown, _x: unknown, _y: unknown, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      this.pause();
    });
  }

  /** Freezes this scene under the pause menu. */
  pause(): void {
    const key = this.scene.scene.key;
    if (!this.scene.scene.isActive(key)) return;
    this.scene.scene.pause();
    this.scene.scene.launch('Pause', { from: key });
  }

  /** Breaking news takes over the ticker for a few seconds. */
  breakingNews(s: string): void {
    this.breaking?.destroy();
    this.band.setFillStyle(hex(PAL.gold));
    this.ticker.setVisible(false);
    this.ticker2.setVisible(false);
    const b = txt(this.scene, W / 2 + 20, HUD_BAR + 4, s, 8, PAL.crimson, { align: 'center', stroke: false }).setDepth(802);
    this.breaking = b;
    this.scene.tweens.add({ targets: b, alpha: 0.2, yoyo: true, repeat: 7, duration: 180 });
    this.scene.time.delayedCall(4000, () => {
      b.destroy();
      this.band.setFillStyle(hex(PAL.red));
      this.ticker.setVisible(true);
      this.ticker2.setVisible(true);
    });
  }

  update(dt: number): void {
    const speed = 40;
    this.ticker.x -= speed * dt;
    this.ticker2.x -= speed * dt;
    if (this.ticker.x + this.ticker.width < 0) this.ticker.x = this.ticker2.x + this.ticker2.width;
    if (this.ticker2.x + this.ticker2.width < 0) this.ticker2.x = this.ticker.x + this.ticker.width;
    const s = Math.max(0, Math.ceil(run.timeLeft));
    this.clock.setText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.clock.setColor(s <= 20 && s % 2 ? C.red : C.gold);
    this.milk.setText(`MILK ${run.milk}/${run.milkQuota}`);
    this.bread.setText(`BREAD ${run.bread}/${run.breadQuota}`);
    this.score.setText(run.score.toLocaleString('en-US'));
  }
}
