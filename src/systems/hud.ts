import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, W } from '../config';
import { TICKER } from './lines';
import { run, temperature } from './run';
import { txt } from './text';

/** The top bar: a scrolling news ticker, the snow countdown, the temperature and the score. */
export class Hud {
  private ticker: Phaser.GameObjects.Text;
  private ticker2: Phaser.GameObjects.Text;
  private clock: Phaser.GameObjects.Text;
  private temp: Phaser.GameObjects.Text;
  private score: Phaser.GameObjects.Text;
  private breaking?: Phaser.GameObjects.Text;
  private band: Phaser.GameObjects.Rectangle;

  constructor(private scene: Phaser.Scene) {
    const d = 800;
    scene.add.rectangle(0, 0, W, 36, hex(PAL.ink)).setOrigin(0).setDepth(d);
    scene.add.rectangle(0, 0, W, 34, hex(PAL.teal)).setOrigin(0).setDepth(d);
    scene.add.rectangle(0, 13, W, 2, hex(PAL.mint)).setOrigin(0).setDepth(d);
    this.band = scene.add.rectangle(0, 0, W, 13, hex(PAL.red)).setOrigin(0).setDepth(d);
    this.ticker = txt(scene, W, 3, TICKER, 8, PAL.lemon, { stroke: false }).setDepth(d + 1);
    this.ticker2 = txt(scene, W, 3, TICKER, 8, PAL.lemon, { stroke: false }).setDepth(d + 1);
    this.ticker2.x = this.ticker.x + this.ticker.width;
    this.clock = txt(scene, 4, 19, '', 8, C.text).setDepth(d + 1);
    this.temp = txt(scene, W - 4, 19, '', 8, PAL.ice, { align: 'right' }).setDepth(d + 1);
    this.score = txt(scene, W / 2 + 18, 19, '', 8, C.gold, { align: 'center' }).setDepth(d + 1);
    this.update(0);
  }

  /** Breaking news takes over the ticker for a few seconds. */
  breakingNews(s: string): void {
    this.breaking?.destroy();
    this.band.setFillStyle(hex(PAL.gold));
    this.ticker.setVisible(false);
    this.ticker2.setVisible(false);
    const b = txt(this.scene, W / 2, 3, s, 8, PAL.crimson, { align: 'center', stroke: false }).setDepth(802);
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
    const m = Math.floor(s / 60);
    const sec = String(s % 60).padStart(2, '0');
    this.clock.setText(`SNOW IN ${m}:${sec}`);
    this.clock.setColor(s <= 20 ? (s % 2 ? C.red : C.text) : C.text);
    this.temp.setText(`${temperature()}F`);
    this.score.setText(`${run.score}`);
  }
}
