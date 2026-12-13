import Phaser from 'phaser';
import { bakeAll } from '../art/sprites';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    bakeAll(this);
    // ?scene=Shelf jumps straight to a part of the level, for testing.
    const jump = new URLSearchParams(location.search).get('scene');
    if (jump === 'Shelf') this.scene.start('Shelf', { item: 'milk' });
    else if (jump === 'Bread') this.scene.start('Shelf', { item: 'bread' });
    else if (jump === 'Dash') this.scene.start('Dash', { leg: 0 });
    else if (jump === 'Verdict') this.scene.start('Verdict', { fail: false });
    else if (jump === 'Intro') this.scene.start('Intro');
    else this.scene.start('Title');
  }
}
