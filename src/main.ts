import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import { H, W } from './config';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { IntroScene } from './scenes/IntroScene';
import { DashScene } from './scenes/DashScene';
import { ShelfScene } from './scenes/ShelfScene';
import { VerdictScene } from './scenes/VerdictScene';
import { PauseScene } from './scenes/PauseScene';
import { unlockAudio } from './systems/audio';
import { run } from './systems/run';

async function start(): Promise<void> {
  try {
    // Both fonts, but never wait more than 3 s: the game falls back to monospace if one is slow.
    await Promise.race([
      Promise.all([document.fonts.load('8px "Press Start 2P"'), document.fonts.load('bold 32px "Pixelify Sans"')]),
      new Promise((res) => setTimeout(res, 3000)),
    ]);
  } catch {
    /* falls back to monospace */
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#8fd3ff',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 4 },
    audio: { noAudio: true },
    scene: [BootScene, TitleScene, IntroScene, DashScene, ShelfScene, VerdictScene, PauseScene],
  });
  const refit = (): void => {
    for (const ms of [0, 150, 400]) setTimeout(() => game.scale.refresh(), ms);
  };
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
  (window as unknown as { fms: unknown }).fms = { game, run };
}

void start();
