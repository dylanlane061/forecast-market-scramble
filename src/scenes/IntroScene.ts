import Phaser from 'phaser';
import { C, H, LEVEL1, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { LOT_CAPTIONS, TICKER, WEATHERMAN } from '../systems/lines';
import { txt } from '../systems/text';

/**
 * The cold open: the weatherman delivers the worst news of his career, you drive into a
 * parking lot that has become a war zone, and the survival list appears.
 */
export class IntroScene extends Phaser.Scene {
  private part = 0;
  private lineIdx = 0;
  private lineTimer?: Phaser.Time.TimerEvent;
  private caption?: Phaser.GameObjects.Text;
  private layer!: Phaser.GameObjects.Container;
  private lotTimers: Phaser.Time.TimerEvent[] = [];
  private listAt = 0;

  constructor() {
    super('Intro');
  }

  create(): void {
    this.part = 0;
    this.lineIdx = 0;
    this.lotTimers = [];
    this.cameras.main.fadeIn(250);
    this.tv();
    const skip = txt(this, W - 6, 8, 'SKIP >>', 8, C.dim, { align: 'right' }).setDepth(1000);
    skip.setInteractive({ useHandCursor: true }).on('pointerdown', (_p: unknown, _x: unknown, _y: unknown, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      skip.destroy();
      this.list();
    });
    this.input.on('pointerdown', () => this.tapAdvance());
    this.input.keyboard?.on('keydown-SPACE', () => this.tapAdvance());
    this.input.keyboard?.on('keydown-ENTER', () => this.tapAdvance());
  }

  private tapAdvance(): void {
    if (this.part === 0) this.nextLine();
    else if (this.part === 2) this.begin();
  }

  /* ---------- Part 1: the forecast ---------- */

  private tv(): void {
    this.layer = this.add.container(0, 0);
    const cx = W / 2;
    // The screen is x 23..247, y 58..234; the bezel is drawn last, over the edges.
    const screen = this.add.rectangle(cx, 146, 224, 176, 0x29366f);
    const banner = this.add.rectangle(cx, 66, 224, 16, 0xb13e53);
    const bannerT = txt(this, cx, 62, 'WINTER CATASTROPHE', 8, C.text, { align: 'center', stroke: false });
    this.tweens.add({ targets: banner, fillAlpha: 0.5, yoyo: true, repeat: -1, duration: 300 });
    const logo = txt(this, 28, 80, 'STORM\nTEAM 4', 8, C.gold, { stroke: false });
    const live = txt(this, 242, 80, 'LIVE', 8, C.red, { align: 'right', stroke: false });
    this.tweens.add({ targets: live, alpha: 0, yoyo: true, repeat: -1, duration: 400 });
    // The map: the whole state, under one enormous radar blob.
    const dop = txt(this, 194, 92, 'DOPPLER 9000', 8, C.text, { align: 'center', stroke: false });
    const map = this.add.image(194, 146, 'armap').setScale(2);
    const flake = this.add.image(194, 140, 'bigflake').setScale(3);
    this.tweens.add({ targets: flake, angle: 360, duration: 6000, repeat: -1 });
    const amount = txt(this, 190, 190, '1/4 IN.', 16, C.red, { align: 'center' });
    this.tweens.add({ targets: amount, scale: 1.1, yoyo: true, repeat: -1, duration: 260 });
    const man = this.add.image(70, 178, 'weatherman').setScale(2);
    this.tweens.add({ targets: man, x: man.x + 1, yoyo: true, repeat: -1, duration: 60 }); // trembling
    // Lower third: BREAKING, then the news crawl.
    const crawlBand = this.add.rectangle(cx, 225, 224, 18, 0x1a1c2c);
    const tag = this.add.rectangle(48, 225, 50, 18, 0xb13e53);
    const tagT = txt(this, 48, 221, 'NEWS', 8, C.text, { align: 'center', stroke: false });
    const crawl = txt(this, 247, 221, TICKER, 8, C.gold, { stroke: false });
    const left = 74;
    const right = 247;
    const scroll = (_t: number, ms: number): void => {
      if (!crawl.active) return;
      crawl.x -= ms * 0.045;
      if (crawl.x + crawl.width < left) crawl.x = right;
      const x0 = Math.max(0, left - crawl.x);
      const x1 = Math.min(crawl.width, right - crawl.x);
      crawl.setVisible(x1 > x0);
      if (x1 > x0) crawl.setCrop(x0, 0, x1 - x0, crawl.height);
    };
    this.events.on('update', scroll);
    this.events.once('shutdown', () => this.events.off('update', scroll));
    const frame = this.add.image(cx, 150, 'tv');
    this.layer.add([screen, banner, bannerT, logo, live, dop, map, flake, amount, man, crawlBand, tag, tagT, crawl, frame]);
    this.nextLine();
  }

  private nextLine(): void {
    this.lineTimer?.remove();
    if (this.lineIdx >= WEATHERMAN.length) {
      this.lot();
      return;
    }
    const s = WEATHERMAN[this.lineIdx++];
    this.caption?.destroy();
    this.caption = txt(this, W / 2, 262, '', 16, C.text, { align: 'center', wrap: 250 });
    let n = 0;
    const type = this.time.addEvent({
      delay: 28,
      repeat: s.length - 1,
      callback: () => {
        n++;
        this.caption?.setText(`"${s.slice(0, n)}${n < s.length ? '' : '"'}`);
      },
    });
    if (s.includes('QUARTER')) {
      this.cameras.main.shake(500, 0.02);
      this.cameras.main.flash(300, 255, 60, 60);
      sfx.alarm();
      this.tweens.add({ targets: this.layer, scale: 1.08, x: -W * 0.04, y: -12, duration: 600 });
    }
    this.lineTimer = this.time.delayedCall(1800 + s.length * 55, () => {
      type.remove();
      this.nextLine();
    });
    if (!this.children.getByName('hint')) txt(this, W / 2, H - 30, TOUCH ? 'TAP TO CONTINUE' : 'SPACE TO CONTINUE', 8, C.dim, { align: 'center' }).setName('hint');
  }

  /* ---------- Part 2: the parking lot ---------- */

  private lot(): void {
    if (this.part !== 0) return;
    this.part = 1;
    this.lineTimer?.remove();
    this.caption?.destroy();
    this.children.getByName('hint')?.destroy();
    this.layer.destroy();
    this.cameras.main.flash(200, 255, 255, 255);
    this.add.image(0, 0, 'nightsky').setOrigin(0).setScale(2);
    const g = this.add.graphics();
    // Distant skyline, which is on fire, a little, for reasons nobody can explain.
    g.fillStyle(0x1a1c2c, 1);
    for (let x = 0; x < W; x += 18) g.fillRect(x, 200 - ((x * 7) % 34), 14, 110);
    for (const [fx, fy] of [[14, 178], [100, 170], [128, 186]] as const) {
      this.add.circle(fx, fy, 14, 0xef7d57, 0.25);
      this.add.sprite(fx, fy, 'flame0').play('burn').setScale(2);
    }
    // Asphalt, stall lines, and a lamp post that has seen things.
    g.fillStyle(0x333c57, 1).fillRect(0, 300, W, H - 300);
    g.fillStyle(0x566c86, 1);
    for (let x = 10; x < W; x += 44) g.fillRect(x, 304, 2, 26).fillRect(x, 410, 2, 26);
    g.fillStyle(0x566c86, 1).fillRect(128, 176, 4, 126);
    g.fillRect(124, 172, 16, 4);
    const lamp = this.add.rectangle(136, 178, 8, 4, 0xffcd75);
    this.tweens.add({ targets: lamp, alpha: 0.2, yoyo: true, repeat: -1, duration: 90, repeatDelay: 900 });
    // The store, with a real sign.
    this.add.image(200, 244, 'store').setScale(2);
    txt(this, 200, 191, "BIG JIM'S", 8, C.gold, { align: 'center', stroke: false });
    const mart = txt(this, 200, 202, 'SUPERMART', 8, C.text, { align: 'center', stroke: false });
    this.tweens.add({ targets: mart, alpha: 0.3, yoyo: true, repeat: -1, duration: 60, repeatDelay: 1400 });
    // The pile of cars. Nobody knows how. Everyone was there.
    const pile: [string, number, number, number, boolean][] = [
      ['car-a', 30, 290, 0, false],
      ['car-c', 80, 292, -4, false],
      ['car-b', 52, 268, 12, true],
      ['car-e', 96, 266, -10, false],
      ['car-d', 34, 246, -24, false],
      ['car-a', 76, 240, 18, true],
      ['car-b', 56, 214, 90, false],
    ];
    for (const [k, x, y, a, flip] of pile) this.add.image(x, y, k).setScale(2).setAngle(a).setFlipY(flip);
    this.add.image(88, 214, 'lot-cart').setScale(2).setAngle(-30); // and a cart on top, somehow
    this.add.circle(56, 186, 16, 0xef7d57, 0.3);
    this.add.sprite(56, 186, 'flame0').play('burn').setScale(3);
    this.add.sprite(98, 252, 'flame1').play('burn').setScale(2);
    // Carts everywhere.
    for (const [x, y, a] of [[160, 330, 20], [238, 352, -70], [24, 430, 110], [200, 448, -15]] as const) this.add.image(x, y, 'lot-cart').setScale(2).setAngle(a);
    // A crowd jammed in the doors, going nowhere, loudly.
    for (let i = 0; i < 6; i++) {
      const p = this.add.sprite(184 + i * 7, 296 - (i % 2) * 6, i % 2 ? 'runB0' : 'run0').play(i % 2 ? 'run-b' : 'run-a').setScale(2);
      this.tweens.add({ targets: p, x: p.x + (i % 2 ? 3 : -3), yoyo: true, repeat: -1, duration: 90 + i * 13 });
    }
    // People. Running. Always running.
    const spawn = (): void => {
      const left = Math.random() < 0.7;
      const y = 316 + Math.random() * 110;
      const k = Math.random() < 0.5 ? 'run-a' : 'run-b';
      const p = this.add.sprite(left ? -10 : W + 10, y, 'run0').play(k).setFlipX(!left).setScale(2);
      this.tweens.add({ targets: p, x: 200, y: 300, duration: 900 + Math.random() * 900, onComplete: () => p.destroy() });
    };
    this.lotTimers.push(this.time.addEvent({ delay: 160, loop: true, callback: spawn }));
    // You arrive.
    const car = this.add.image(-50, 352, 'car-me').setScale(2);
    this.tweens.add({
      targets: car,
      x: 136,
      duration: 900,
      ease: 'Cubic.Out',
      onUpdate: () => {
        if (Math.random() < 0.5) this.puff(car.x - 22, car.y + 6, 0x566c86);
      },
      onComplete: () => {
        sfx.crash();
        this.cameras.main.shake(200, 0.01);
        car.setAngle(-14);
        this.say(0);
        // The engine keeps running. It will keep running for two days.
        this.lotTimers.push(this.time.addEvent({ delay: 220, loop: true, callback: () => this.puff(car.x - 26, car.y + 4, 0x566c86) }));
        this.time.delayedCall(700, () => {
          const door = this.add.rectangle(car.x + 4, car.y - 6, 3, 12, 0x3b5dc9).setOrigin(0, 0.5);
          this.tweens.add({ targets: door, scaleX: 4, duration: 120 });
          this.say(1);
          const me = this.add.sprite(car.x + 10, 344, 'me0').play('run-me').setScale(2);
          this.time.delayedCall(500, () => this.say(2));
          this.tweens.add({
            targets: me,
            x: 200,
            y: 300,
            duration: 1000,
            delay: 250,
            onComplete: () => {
              me.destroy();
              sfx.stamp();
              this.cameras.main.flash(300, 255, 255, 255);
              this.cameras.main.shake(300, 0.02);
              this.time.delayedCall(250, () => this.list());
            },
          });
        });
      },
    });
  }

  private say(i: number): void {
    txt(this, 14, 384 + i * 26, LOT_CAPTIONS[i], 16, i === 2 ? C.gold : C.text);
  }

  private puff(x: number, y: number, col: number): void {
    const p = this.add.circle(x, y, 2 + Math.random() * 3, col, 0.8);
    this.tweens.add({ targets: p, x: x - 14 - Math.random() * 10, y: y - 8 - Math.random() * 8, alpha: 0, scale: 2, duration: 600, onComplete: () => p.destroy() });
  }

  /* ---------- Part 3: freeze frame and the list ---------- */

  private list(): void {
    if (this.part === 2) return;
    this.part = 2;
    this.listAt = this.time.now;
    this.lineTimer?.remove();
    for (const t of this.lotTimers) t.remove();
    this.tweens.pauseAll();
    this.anims.pauseAll();
    this.add.rectangle(0, 0, W, H, 0x1a1c2c, 0.72).setOrigin(0).setDepth(500);
    const l1 = txt(this, W / 2, 40, 'LEVEL 1', 24, C.text, { align: 'center' }).setDepth(501);
    const l2 = txt(this, W / 2, 76, LEVEL1.name, 16, C.red, { align: 'center' }).setDepth(501);
    for (const t of [l1, l2]) {
      t.setScale(3).setAlpha(0);
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.Out' }).resume();
    }
    sfx.stamp();
    // The survival list, on a notepad.
    const pad = this.add.graphics().setDepth(501);
    pad.fillStyle(0xf4f4f4, 1).fillRect(36, 116, W - 72, 210);
    pad.fillStyle(0xb13e53, 1).fillRect(36, 116, W - 72, 10);
    pad.fillStyle(0x41a6f6, 1);
    for (let y = 150; y < 320; y += 20) pad.fillRect(40, y, W - 80, 1);
    txt(this, W / 2, 132, 'SURVIVAL LIST', 8, '#1a1c2c', { align: 'center', stroke: false }).setDepth(502);
    txt(this, W / 2, 142, '(FOR 2 DAYS)', 8, '#5d275d', { align: 'center', stroke: false }).setDepth(502);
    const rows = [
      `[ ] ${LEVEL1.milkQuota} GALLONS MILK`,
      `[ ] ${LEVEL1.breadQuota} LOAVES BREAD`,
      '[ ] DIGNITY (OPTIONAL)',
    ];
    rows.forEach((s, i) => {
      const t = txt(this, 50, 168 + i * 40, s, 8, i === 2 ? '#566c86' : '#1a1c2c', { stroke: false }).setDepth(502).setAlpha(0);
      this.time.delayedCall(300 + i * 350, () => {
        t.setAlpha(1);
        sfx.toss();
      });
    });
    this.add.image(222, 182, 'milk').setScale(1.6).setDepth(502);
    this.add.image(222, 222, 'bread').setScale(1.4).setDepth(502);
    const help = TOUCH
      ? 'AISLES: SWIPE TO DODGE\nTAP A CART TO RAM IT\nSHELVES: TAP, SWIPE, MASH'
      : 'AISLES: ARROWS TO DODGE\nSPACE TO RAM\nSHELVES: CLICK, ARROWS, MASH';
    txt(this, W / 2, 344, help, 8, C.dim, { align: 'center' }).setDepth(502);
    const btn = this.add.rectangle(W / 2, 424, 150, 34, 0xb13e53).setDepth(502).setStrokeStyle(3, 0xffcd75);
    const bt = txt(this, W / 2, 416, 'START', 16, C.text, { align: 'center' }).setDepth(503);
    this.tweens.add({ targets: [btn, bt], scale: 1.08, yoyo: true, repeat: -1, duration: 350 }).resume();
  }

  private begin(): void {
    // Ignore the tap that skipped here: read the list first. It is important.
    if (this.part !== 2 || this.time.now - this.listAt < 900) return;
    this.part = 3;
    sfx.stamp();
    this.tweens.resumeAll();
    this.anims.resumeAll();
    this.cameras.main.fadeOut(200);
    this.time.delayedCall(210, () => this.scene.start('Dash', { leg: 0 }));
  }
}
