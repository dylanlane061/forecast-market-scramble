import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, H, LEVEL1, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { LOT_CAPTIONS, TICKER, WEATHERMAN } from '../systems/lines';
import { button, panel, title, txt } from '../systems/text';

/** The painted intro room is 270 x 217; its TV screen sits here, and its middle at TV_MID. */
const ROOM_H = 217;
const TV = { x: 86, y: 48, w: 92, h: 70 };
const TV_MID = { x: 132, y: 82 };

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
  private lower!: Phaser.GameObjects.Container;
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
    // The painted living room, TV and all, from the concept art. It sits in a layer so the
    // camera can push in on the TV at the worst moment.
    this.layer = this.add.container(0, 0);
    const room = this.add.image(0, 0, 'bg-intro-tv').setOrigin(0);
    const flicker = this.add.rectangle(TV.x, TV.y, TV.w, TV.h, 0xffffff, 0).setOrigin(0);
    this.tweens.add({ targets: flicker, fillAlpha: 0.12, yoyo: true, repeat: -1, duration: 90, repeatDelay: 800 });
    const live = txt(this, TV.x + 3, TV.y + 3, 'LIVE', 8, C.red);
    this.tweens.add({ targets: live, alpha: 0, yoyo: true, repeat: -1, duration: 400 });
    this.layer.add([room, flicker, live]);
    // Under the painting: the floor, where the captions go, and the news crawl, like the
    // lower third of the broadcast. The floor also hides the room when the camera pushes in.
    const y = ROOM_H + 2;
    const crawl = txt(this, W, y + 5, TICKER, 8, PAL.lemon, { stroke: false });
    this.lower = this.add.container(0, 0).setDepth(5);
    this.lower.add([
      this.add.rectangle(0, ROOM_H, W, H - ROOM_H, hex(PAL.tan)).setOrigin(0),
      this.add.rectangle(0, ROOM_H, W, 2, hex(PAL.ink)).setOrigin(0),
      this.add.rectangle(0, y, W, 18, hex(PAL.navy)).setOrigin(0),
      this.add.rectangle(0, y + 18, W, 2, hex(PAL.ink)).setOrigin(0),
      crawl,
      this.add.rectangle(0, y, 44, 18, hex(PAL.red)).setOrigin(0),
      txt(this, 22, y + 5, 'NEWS', 8, C.text, { align: 'center', stroke: false }),
    ]);
    const left = 46;
    const right = W;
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
    this.caption = txt(this, W / 2, ROOM_H + 34, '', 16, C.text, { align: 'center', wrap: 250 }).setDepth(9);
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
      // Push in on the painted TV at exactly 2x, so the pixels stay square.
      this.tweens.add({ targets: this.layer, scale: 2, x: -TV_MID.x, y: -TV_MID.y, duration: 600, ease: 'Cubic.Out' });
    }
    this.lineTimer = this.time.delayedCall(1800 + s.length * 55, () => {
      type.remove();
      this.nextLine();
    });
    if (!this.children.getByName('hint')) txt(this, W / 2, H - 30, TOUCH ? 'TAP TO CONTINUE' : 'SPACE TO CONTINUE', 8, C.dim, { align: 'center' }).setName('hint').setDepth(9);
  }

  /* ---------- Part 2: the parking lot ---------- */

  private lot(): void {
    if (this.part !== 0) return;
    this.part = 1;
    this.lineTimer?.remove();
    this.caption?.destroy();
    this.children.getByName('hint')?.destroy();
    this.layer.destroy();
    this.lower.destroy();
    // The painted parking lot: you, mid-leap, out of a car you did not turn off.
    this.cameras.main.flash(200, 255, 255, 255);
    this.add.image(0, 0, 'bg-intro-lot').setOrigin(0);
    for (let i = 0; i < 3; i++) {
      const f = this.add.image(50 + i * 80, -10, 'flake').setScale(2);
      this.tweens.add({ targets: f, y: H + 10, x: f.x + 16, duration: 5000, repeat: -1, delay: i * 1200 });
    }
    sfx.crash();
    this.cameras.main.shake(200, 0.01);
    // A puff from the exhaust of the car you left running. It will run for two days.
    this.lotTimers.push(this.time.addEvent({ delay: 220, loop: true, callback: () => this.puff(10, 386, hex(PAL.mist)) }));
    this.lotTimers.push(this.time.delayedCall(300, () => this.say(0)));
    this.lotTimers.push(this.time.delayedCall(900, () => this.say(1)));
    this.lotTimers.push(
      this.time.delayedCall(1500, () => {
        this.say(2);
        sfx.stamp();
        this.cameras.main.shake(300, 0.02);
      }),
    );
    this.lotTimers.push(this.time.delayedCall(2900, () => this.list()));
  }

  private say(i: number): void {
    txt(this, 10, 14 + i * 26, LOT_CAPTIONS[i], 16, i === 2 ? C.gold : C.text);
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
    this.add.rectangle(0, 0, W, H, hex(PAL.ink), 0.55).setOrigin(0).setDepth(500);
    const l1 = title(this, W / 2, 22, 'LEVEL 1', 48, C.text).setDepth(501);
    const l2 = title(this, W / 2, 78, LEVEL1.name, 28, PAL.gold).setDepth(501);
    for (const t of [l1, l2]) {
      t.setScale(3).setAlpha(0);
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.Out' }).resume();
    }
    sfx.stamp();
    // The survival list, on a notepad.
    panel(this, 36, 116, W - 72, 210, hex(PAL.white)).setDepth(501);
    const pad = this.add.graphics().setDepth(501);
    pad.fillStyle(hex(PAL.red), 1).fillRoundedRect(36, 116, W - 72, 12, { tl: 6, tr: 6, bl: 0, br: 0 });
    pad.fillStyle(hex(PAL.ice), 1);
    for (let y = 150; y < 320; y += 20) pad.fillRect(40, y, W - 80, 1);
    txt(this, W / 2, 132, 'SURVIVAL LIST', 8, PAL.ink, { align: 'center', stroke: false }).setDepth(502);
    txt(this, W / 2, 142, '(FOR 2 DAYS)', 8, PAL.plum, { align: 'center', stroke: false }).setDepth(502);
    const rows = [
      `[ ] ${LEVEL1.milkQuota} GALLONS MILK`,
      `[ ] ${LEVEL1.breadQuota} LOAVES BREAD`,
      '[ ] DIGNITY (OPTIONAL)',
    ];
    rows.forEach((s, i) => {
      const t = txt(this, 50, 168 + i * 40, s, 8, i === 2 ? PAL.slate : PAL.ink, { stroke: false }).setDepth(502).setAlpha(0);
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
    txt(this, W / 2, 344, help, 8, C.text, { align: 'center' }).setDepth(502);
    const btn = button(this, W / 2, 424, 150, 'START', hex(PAL.green), hex(PAL.pine)).setDepth(502);
    this.tweens.add({ targets: btn, scale: 1.08, yoyo: true, repeat: -1, duration: 350 }).resume();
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
