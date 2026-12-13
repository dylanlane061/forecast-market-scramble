import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import { H, W } from './config';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { IntroScene } from './scenes/IntroScene';
import { DashScene } from './scenes/DashScene';
import { ShelfScene } from './scenes/ShelfScene';
import { VerdictScene } from './scenes/VerdictScene';
import { unlockAudio } from './systems/audio';
import { run } from './systems/run';

async function start(): Promise<void> {
  try {
    await document.fonts.load('8px "Press Start 2P"');
  } catch {
    /* falls back to monospace */
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#1a1c2c',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 4 },
    audio: { noAudio: true },
    scene: [BootScene, TitleScene, IntroScene, DashScene, ShelfScene, VerdictScene],
  });
  // CRT overlay from the nes-variant: one scanline per art pixel row (sprites are drawn at 2x), plus a vignette.
  const crt = document.createElement('div');
  crt.id = 'crt';
  crt.setAttribute('aria-hidden', 'true');
  document.body.appendChild(crt);
  const placeCrt = (): void => {
    const r = game.canvas?.getBoundingClientRect();
    if (!r) return;
    Object.assign(crt.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    crt.style.setProperty('--u', `${r.height / (H / 2)}px`);
  };
  game.scale.on('resize', placeCrt);
  game.events.once('ready', placeCrt);
  const refit = (): void => {
    for (const ms of [0, 150, 400]) setTimeout(() => {
      game.scale.refresh();
      placeCrt();
    }, ms);
  };
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
  (window as unknown as { fms: unknown }).fms = { game, run };
}

void start();
