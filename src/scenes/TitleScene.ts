import Phaser from 'phaser';
import { C, H, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { resetRun } from '../systems/run';
import { txt } from '../systems/text';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1a1c2c');
    this.add.image(0, 0, 'nightsky-tall').setOrigin(0).setScale(2);
    // Gentle snow, the most frightening thing in Arkansas.
    for (let i = 0; i < 50; i++) {
      const f = this.add.image(Math.random() * W, Math.random() * H, 'flake').setAlpha(0.4 + Math.random() * 0.6);
      this.tweens.add({ targets: f, y: H + 10, x: f.x + 20, duration: 4000 + Math.random() * 5000, repeat: -1, delay: -Math.random() * 6000, onRepeat: () => (f.y = -10) });
    }
    txt(this, W / 2, 70, 'FORECAST', 24, C.blue, { align: 'center' });
    txt(this, W / 2, 104, 'MARKET', 24, C.text, { align: 'center' });
    txt(this, W / 2, 138, 'SCRAMBLE', 24, C.gold, { align: 'center' });
    txt(this, W / 2, 180, 'A SOUTHERN WINTER\nSURVIVAL SIMULATOR', 8, C.dim, { align: 'center' });

    const jug = this.add.image(W / 2 - 40, 270, 'milk').setScale(4);
    const loaf = this.add.image(W / 2 + 40, 276, 'bread').setScale(3.5);
    this.tweens.add({ targets: jug, y: 256, angle: -8, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.InOut' });
    this.tweens.add({ targets: loaf, y: 262, angle: 8, yoyo: true, repeat: -1, duration: 480, ease: 'Sine.InOut', delay: 200 });

    const go = txt(this, W / 2, 352, TOUCH ? 'TAP TO START' : 'CLICK OR PRESS SPACE', 8, C.text, { align: 'center' });
    this.tweens.add({ targets: go, alpha: 0.2, yoyo: true, repeat: -1, duration: 500 });
    txt(this, W / 2, 400, 'FORECAST: 1/4 INCH\nPANIC LEVEL: MAXIMUM', 8, C.red, { align: 'center' });
    txt(this, W / 2, H - 20, 'LEVEL 1 DEMO', 8, C.dim, { align: 'center' });

    let started = false;
    const start = (): void => {
      if (started) return;
      started = true;
      sfx.stamp();
      resetRun();
      this.cameras.main.fadeOut(250, 0, 0, 0);
      this.time.delayedCall(260, () => this.scene.start('Intro'));
    };
    this.input.once('pointerdown', start);
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.keyboard?.once('keydown-ENTER', start);
  }
}
