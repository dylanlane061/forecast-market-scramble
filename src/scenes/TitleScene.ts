import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, H, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { resetRun } from '../systems/run';
import { button, panel, title, txt } from '../systems/text';

/** A sunny, cheerful title screen for a game about societal collapse over a quarter inch of snow. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.bg);
    this.add.image(0, 0, 'sky-tall').setOrigin(0).setScale(2);
    // The sun is out. It is 36 degrees. Society is ending anyway.
    const sun = this.add.image(W - 36, 36, 'sun').setScale(2);
    this.tweens.add({ targets: sun, angle: 8, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.InOut' });
    // Three snowflakes, total. The forecast was right.
    for (let i = 0; i < 3; i++) {
      const f = this.add.image(40 + i * 90, -10, 'flake').setScale(2);
      this.tweens.add({ targets: f, y: H + 10, x: f.x + 20, duration: 9000, repeat: -1, delay: i * 2600 });
    }
    // A cheerful green hill to stand on.
    this.add.ellipse(W / 2, H + 20, W * 1.6, 120, hex(PAL.green));
    this.add.ellipse(W / 2, H + 26, W * 1.5, 104, hex(PAL.lime));
    const logo = [
      title(this, W / 2, 46, 'FORECAST', 40, PAL.ice),
      title(this, W / 2, 88, 'MARKET', 48, PAL.gold),
      title(this, W / 2, 138, 'SCRAMBLE', 40, PAL.rose),
    ];
    logo.forEach((t, i) => {
      t.setScale(0).setAngle(i === 1 ? -3 : 2);
      this.tweens.add({ targets: t, scale: 1, duration: 380, delay: 120 + i * 140, ease: 'Back.Out' });
    });
    // The ribbon under the logo.
    panel(this, 32, 196, W - 64, 22, hex(PAL.red));
    txt(this, W / 2, 203, 'A SOUTHERN WINTER SURVIVAL SIM', 8, C.text, { align: 'center', stroke: false });

    const jug = this.add.image(W / 2 - 44, 268, 'milk').setScale(4);
    const loaf = this.add.image(W / 2 + 44, 274, 'bread').setScale(3.5);
    this.tweens.add({ targets: jug, y: 254, angle: -8, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.InOut' });
    this.tweens.add({ targets: loaf, y: 260, angle: 8, yoyo: true, repeat: -1, duration: 480, ease: 'Sine.InOut', delay: 200 });

    const go = button(this, W / 2, 342, 180, TOUCH ? 'TAP TO PLAY' : 'PRESS SPACE', hex(PAL.green), hex(PAL.pine), 16);
    this.tweens.add({ targets: go, scale: 1.06, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.InOut' });
    // The forecast card.
    panel(this, 30, 384, W - 60, 46, hex(PAL.white));
    txt(this, W / 2, 392, 'FORECAST: 1/4 INCH', 8, PAL.blue, { align: 'center', stroke: false });
    txt(this, W / 2, 410, 'PANIC LEVEL: MAXIMUM', 8, PAL.red, { align: 'center', stroke: false });
    txt(this, W / 2, H - 22, 'LEVEL 1 DEMO', 8, C.text, { align: 'center' });

    let started = false;
    const start = (): void => {
      if (started) return;
      started = true;
      sfx.stamp();
      resetRun();
      this.cameras.main.fadeOut(250, 255, 255, 255);
      this.time.delayedCall(260, () => this.scene.start('Intro'));
    };
    this.input.once('pointerdown', start);
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.keyboard?.once('keydown-ENTER', start);
  }
}
