import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, H, W } from '../config';
import { sfx } from '../systems/audio';
import { resetRun } from '../systems/run';
import { button, panel, title, txt } from '../systems/text';

/** The pause menu, drawn over a frozen aisle. The snow waits for nobody, except here. */
export class PauseScene extends Phaser.Scene {
  private from = '';

  constructor() {
    super('Pause');
  }

  init(d: { from?: string }): void {
    this.from = d.from ?? '';
  }

  create(): void {
    this.add.rectangle(0, 0, W, H, hex(PAL.ink), 0.6).setOrigin(0).setInteractive(); // swallows taps
    panel(this, 40, 150, W - 80, 186, hex(PAL.teal));
    title(this, W / 2, 158, 'PAUSED', 32, C.gold);
    txt(this, W / 2, 204, 'THE SNOW IS\nALSO WAITING', 8, PAL.foam, { align: 'center', stroke: false });
    const resume = button(this, W / 2, 252, 150, 'RESUME', hex(PAL.green), hex(PAL.pine));
    const quit = button(this, W / 2, 302, 150, 'QUIT', hex(PAL.red), hex(PAL.crimson));
    resume.setSize(150, 40).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.resume());
    quit.setSize(150, 40).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.quit());
    const kb = this.input.keyboard;
    for (const k of ['P', 'ESC', 'SPACE', 'ENTER']) kb?.once(`keydown-${k}`, () => this.resume());
  }

  private resume(): void {
    sfx.lane();
    this.scene.resume(this.from);
    this.scene.stop();
  }

  private quit(): void {
    sfx.stamp();
    this.scene.stop(this.from);
    resetRun();
    this.scene.start('Title');
  }
}
