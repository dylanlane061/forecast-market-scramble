import Phaser from 'phaser';
import { C, H, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { resetRun } from '../systems/run';
import { txt } from '../systems/text';

/** Where the START button sits in the painted title art. */
const START = { x: 81, y: 402, w: 109, h: 38 };

/**
 * The title screen is the concept art itself: the logo, the store and the parking lot are
 * all painted. The code adds a little life (a pulse on the painted START, falling snow) and
 * makes the whole screen a button.
 */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.bg);
    this.cameras.main.fadeIn(250);
    this.add.image(0, 0, 'bg-title').setOrigin(0);
    // A few flakes. The forecast was right: there will be very few of them.
    for (let i = 0; i < 4; i++) {
      const f = this.add.image(30 + i * 70, -10, 'flake').setScale(2);
      this.tweens.add({ targets: f, y: H + 10, x: f.x + 24, duration: 9000, repeat: -1, delay: i * 2300 });
    }
    // The painted START button glows on and off, so it reads as something to press.
    const glow = this.add.graphics();
    glow.fillStyle(0xffffff, 1).fillRoundedRect(START.x + 4, START.y + 3, START.w - 8, START.h - 9, 8);
    glow.setAlpha(0);
    this.tweens.add({ targets: glow, alpha: 0.28, yoyo: true, repeat: -1, duration: 520, ease: 'Sine.InOut' });
    const hint = txt(this, W / 2, START.y + START.h + 8, TOUCH ? 'TAP TO PLAY' : 'PRESS SPACE', 8, C.text, { align: 'center' });
    this.tweens.add({ targets: hint, alpha: 0.3, yoyo: true, repeat: -1, duration: 520 });

    let started = false;
    const start = (): void => {
      if (started) return;
      started = true;
      sfx.stamp();
      resetRun();
      this.tweens.killTweensOf(glow);
      glow.setAlpha(0.6);
      this.cameras.main.fadeOut(250, 255, 255, 255);
      this.time.delayedCall(260, () => this.scene.start('Intro'));
    };
    this.input.once('pointerdown', start);
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.keyboard?.once('keydown-ENTER', start);
  }
}
