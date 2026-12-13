import Phaser from 'phaser';
import { C, H, LEVEL1, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { LOT_CAPTIONS, WEATHERMAN } from '../systems/lines';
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
    const ty = 150;
    const screen = this.add.rectangle(cx, ty - 8, 224, 176, 0x1f4a8a);
    const banner = this.add.rectangle(cx, ty - 88, 224, 16, 0xc8342c);
    const bannerT = txt(this, cx, ty - 92, 'WINTER CATASTROPHE', 8, C.text, { align: 'center', stroke: false });
    this.tweens.add({ targets: banner, fillAlpha: 0.5, yoyo: true, repeat: -1, duration: 300 });
    // The "map": a blob of state with a frankly enormous snowflake on it.
    const map = this.add.graphics();
    map.fillStyle(0x3a8a4a, 1).fillRect(cx - 20, ty - 70, 116, 96);
    map.fillStyle(0x2e6b3a, 1).fillRect(cx - 20, ty - 70, 116, 6).fillRect(cx + 90, ty - 70, 6, 96);
    const flake = this.add.image(cx + 38, ty - 26, 'bigflake').setScale(4);
    this.tweens.add({ targets: flake, angle: 360, duration: 6000, repeat: -1 });
    const amount = txt(this, cx + 38, ty + 6, '1/4 IN.', 16, C.red, { align: 'center' });
    this.tweens.add({ targets: amount, scale: 1.25, yoyo: true, repeat: -1, duration: 260 });
    const logo = txt(this, cx - 104, ty - 74, 'STORM\nTEAM 4', 8, C.gold);
    const live = txt(this, cx + 104, ty - 74, 'LIVE', 8, C.red, { align: 'right' });
    this.tweens.add({ targets: live, alpha: 0, yoyo: true, repeat: -1, duration: 400 });
    const man = this.add.image(cx - 64, ty + 36, 'weatherman').setScale(2.2);
    this.tweens.add({ targets: man, x: man.x + 1, yoyo: true, repeat: -1, duration: 60 }); // trembling
    const frame = this.add.image(cx, ty, 'tv');
    this.layer.add([screen, banner, bannerT, map, flake, amount, logo, live, man, frame]);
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
    this.caption = txt(this, W / 2, 278, '', 8, C.text, { align: 'center', wrap: 240 });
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
    this.lineTimer = this.time.delayedCall(1300 + s.length * 40, () => {
      type.remove();
      this.nextLine();
    });
    txt(this, W / 2, H - 30, TOUCH ? 'TAP TO CONTINUE' : 'SPACE TO CONTINUE', 8, C.dim, { align: 'center' }).setName('hint');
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
    const g = this.add.graphics();
    g.fillStyle(0x141a3a, 1).fillRect(0, 0, W, 300);
    g.fillStyle(0x23234a, 1).fillRect(0, 200, W, 100);
    // Distant skyline, which is on fire, a little, for reasons nobody can explain.
    g.fillStyle(0x0b0d1a, 1);
    for (let x = 0; x < W; x += 18) g.fillRect(x, 230 - ((x * 7) % 30), 14, 80);
    for (const [fx, fy] of [[20, 226], [64, 214], [112, 222], [150, 210], [240, 220]] as const) {
      this.add.circle(fx, fy, 10, 0xff8a2a, 0.25);
      this.add.sprite(fx, fy, 'flame0').play('burn').setScale(1.5);
    }
    g.fillStyle(0x3a3a4a, 1).fillRect(0, 300, W, H - 300);
    g.fillStyle(0xffffff, 0.5);
    for (let x = 6; x < W; x += 40) g.fillRect(x, 330, 20, 3);
    // The store.
    this.add.image(204, 255, 'store');
    txt(this, 204, 207, "BIG JIM'S", 8, C.gold, { align: 'center', stroke: false });
    txt(this, 204, 218, 'SUPERMART', 8, C.red, { align: 'center', stroke: false });
    // The pile of cars. Nobody knows how. Everyone was there.
    const pile: [string, number, number, number, boolean][] = [
      ['car-a', 52, 314, 0, false],
      ['car-b', 92, 312, -8, false],
      ['car-c', 60, 297, 12, true],
      ['car-d', 82, 281, -20, false],
      ['car-b', 66, 266, 90, false],
    ];
    for (const [k, x, y, a, flip] of pile) this.add.image(x, y, k).setAngle(a).setFlipY(flip);
    this.add.sprite(66, 244, 'flame0').play('burn').setScale(2);
    // People. Running. Always running.
    const spawn = (): void => {
      const left = Math.random() < 0.7;
      const y = 300 + Math.random() * 40;
      const k = Math.random() < 0.5 ? 'run-a' : 'run-b';
      const p = this.add.sprite(left ? -10 : W + 10, y, 'run0').play(k).setFlipX(!left);
      this.tweens.add({ targets: p, x: 204, y: 296, duration: 900 + Math.random() * 900, onComplete: () => p.destroy() });
    };
    this.lotTimers.push(this.time.addEvent({ delay: 140, loop: true, callback: spawn }));
    // You arrive.
    const car = this.add.image(-50, 322, 'car-me').setScale(1.2);
    this.tweens.add({
      targets: car,
      x: 136,
      duration: 900,
      ease: 'Cubic.Out',
      onUpdate: () => {
        if (Math.random() < 0.5) this.puff(car.x - 22, car.y + 6, 0xc9c9dd);
      },
      onComplete: () => {
        sfx.crash();
        this.cameras.main.shake(200, 0.01);
        car.setAngle(-14);
        this.say(0);
        // The engine keeps running. It will keep running for two days.
        this.lotTimers.push(this.time.addEvent({ delay: 220, loop: true, callback: () => this.puff(car.x - 26, car.y + 4, 0x9aa0b8) }));
        this.time.delayedCall(700, () => {
          const door = this.add.rectangle(car.x + 4, car.y - 6, 3, 12, 0x2e6be0).setOrigin(0, 0.5);
          this.tweens.add({ targets: door, scaleX: 4, duration: 120 });
          this.say(1);
          const me = this.add.sprite(car.x + 10, 312, 'me0').play('run-me').setScale(1.4);
          this.time.delayedCall(500, () => this.say(2));
          this.tweens.add({
            targets: me,
            x: 204,
            y: 298,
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
    txt(this, 14, 372 + i * 22, LOT_CAPTIONS[i], i === 2 ? 16 : 8, i === 2 ? C.gold : C.text);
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
    this.add.rectangle(0, 0, W, H, 0x0b0d1a, 0.72).setOrigin(0).setDepth(500);
    const l1 = txt(this, W / 2, 40, 'LEVEL 1', 24, C.text, { align: 'center' }).setDepth(501);
    const l2 = txt(this, W / 2, 76, LEVEL1.name, 16, C.red, { align: 'center' }).setDepth(501);
    for (const t of [l1, l2]) {
      t.setScale(3).setAlpha(0);
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.Out' }).resume();
    }
    sfx.stamp();
    // The survival list, on a notepad.
    const pad = this.add.graphics().setDepth(501);
    pad.fillStyle(0xfff3b0, 1).fillRect(36, 116, W - 72, 210);
    pad.fillStyle(0xc8342c, 1).fillRect(36, 116, W - 72, 10);
    pad.fillStyle(0x8fd3ff, 0.6);
    for (let y = 150; y < 320; y += 20) pad.fillRect(40, y, W - 80, 1);
    txt(this, W / 2, 132, 'SURVIVAL LIST', 8, '#1a1626', { align: 'center', stroke: false }).setDepth(502);
    txt(this, W / 2, 142, '(FOR 2 DAYS)', 8, '#7a3a2a', { align: 'center', stroke: false }).setDepth(502);
    const rows = [
      `[ ] ${LEVEL1.milkQuota} GALLONS MILK`,
      `[ ] ${LEVEL1.breadQuota} LOAVES BREAD`,
      '[ ] DIGNITY (OPTIONAL)',
    ];
    rows.forEach((s, i) => {
      const t = txt(this, 50, 168 + i * 40, s, 8, i === 2 ? '#7a7a8a' : '#1a1626', { stroke: false }).setDepth(502).setAlpha(0);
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
    const btn = this.add.rectangle(W / 2, 424, 150, 34, 0xc8342c).setDepth(502).setStrokeStyle(3, 0xffd35a);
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
