import Phaser from 'phaser';
import { HUD_BAR } from './hud';

export type Dir = 'left' | 'right' | 'up' | 'down';

/**
 * Turns pointer input into taps and swipes. `onDown` gets first say on every touch and can
 * claim it (return true), which suits tapping things that move fast. Unclaimed touches that
 * travel far enough become a swipe; the rest become a tap on release.
 */
export class Gesture {
  private starts = new Map<number, { x: number; y: number; claimed: boolean }>();

  constructor(
    scene: Phaser.Scene,
    h: {
      onDown?: (x: number, y: number) => boolean;
      onSwipe?: (d: Dir) => void;
      onTap?: (x: number, y: number) => void;
    },
  ) {
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y < HUD_BAR) return; // the HUD bar is for reading, and for the pause button
      const claimed = h.onDown?.(p.x, p.y) ?? false;
      this.starts.set(p.id, { x: p.x, y: p.y, claimed });
    });
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const s = this.starts.get(p.id);
      this.starts.delete(p.id);
      if (!s || s.claimed) return;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      if (Math.hypot(dx, dy) >= 22) {
        if (Math.abs(dx) > Math.abs(dy)) h.onSwipe?.(dx > 0 ? 'right' : 'left');
        else h.onSwipe?.(dy > 0 ? 'down' : 'up');
      } else h.onTap?.(p.x, p.y);
    });
  }
}
