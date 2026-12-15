import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, H, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { Gesture } from '../systems/gesture';
import { Hud, HUD_H } from '../systems/hud';
import { CANT_RAM_GRANDMA, GRANDMA, line, PA } from '../systems/lines';
import { run } from '../systems/run';
import { pop, say, title, txt } from '../systems/text';

type Kind = 'cart' | 'grandma' | 'puddle' | 'coupon' | 'snack';
interface Ob {
  spr: Phaser.GameObjects.Image;
  kind: Kind;
  lane: number;
  /** How much faster than the floor it comes at you (px/s). Negative: it's going your way, slowly. */
  extra: number;
  done: boolean;
}

const LANES = [78, 135, 192];
const PLAYER_Y = 400;
const SPEED = 150;

/** Leg 0 runs to the milk, leg 1 to the bread. */
const LEGS = [
  { seconds: 20, gap: [0.8, 1.15], cart: 80, twoBlocked: 0.3, sign: 'AISLE 5\nDAIRY & DESPAIR', goal: 'GET TO THE MILK!', next: 'milk' },
  { seconds: 22, gap: [0.62, 0.95], cart: 110, twoBlocked: 0.5, sign: "AISLE 9\nBREAD & WHAT'S LEFT", goal: 'NOW THE BREAD! GO GO GO!', next: 'bread' },
] as const;

/**
 * There is always a way through. Every cart in a leg moves at the same speed, so carts never
 * overtake each other and each row keeps its own open lane. Slow things (Grandma, puddles)
 * reserve their lane until they leave the screen: later rows never put a cart there and never
 * make it their open lane. Only one slow thing is on screen at a time, so every row has two
 * lanes to work with, one of which stays open.
 */
/** Overhead aisle signs that drift past on the way. The last one is where you're going. */
const SIGNS = [
  ['2', 'CANNED HOPE'],
  ['3', 'BATTERIES\n(0)'],
  ['4', 'PANIC'],
  ['6', 'SHOVELS (1)'],
  ['7', 'CANDLES &\nPRAYERS'],
  ['8', 'TOILET\nPAPER (LOL)'],
] as const;

/** The shelving down each side, and where the aisle floor starts and ends. */
const SHELF_W = 46;

const GRANDMA_EXTRA = -30;
const GRANDMA_EVERY = [5.5, 8] as const;

/** Top-down aisle run: three lanes, oncoming carts, a grandmother who fears nothing. */
export class DashScene extends Phaser.Scene {
  private leg = 0;
  private lane = 1;
  private me!: Phaser.GameObjects.Image;
  private stepIn = 0;
  private step = 0;
  private obs: Ob[] = [];
  private floor!: Phaser.GameObjects.TileSprite;
  private shelvesL!: Phaser.GameObjects.TileSprite;
  private shelvesR!: Phaser.GameObjects.TileSprite;
  private hud!: Hud;
  private travelled = 0;
  private spawnIn = 1;
  private openLane = 1;
  private grandmaIn = 4;
  private stunned = 0;
  private ramCool = 0;
  private finished = false;
  private started = false;
  private distText!: Phaser.GameObjects.Text;
  private signs: Phaser.GameObjects.Container[] = [];
  private signIn = 2.5;
  private signIdx = 0;

  constructor() {
    super('Dash');
  }

  init(d: { leg?: number }): void {
    this.leg = d.leg ?? 0;
    run.stage = this.leg === 0 ? 0 : 2;
    this.lane = 1;
    this.obs = [];
    this.travelled = 0;
    this.spawnIn = 1.2;
    this.openLane = 1;
    this.grandmaIn = this.leg === 0 ? 4 : 3;
    this.stunned = 0;
    this.ramCool = 0;
    this.finished = false;
    this.started = false;
    this.signs = [];
    this.signIn = 2.5;
    this.signIdx = 0;
  }

  create(): void {
    this.cameras.main.fadeIn(200);
    // The concept art's aisle: a big cream-and-salmon checkerboard between two gondolas of
    // shelving, with cross aisles where the floor shows through.
    this.floor = this.add.tileSprite(0, 0, W, H, 'floor').setOrigin(0).setTileScale(2);
    this.shelvesL = this.add.tileSprite(0, 0, SHELF_W, H, 'shelf-side').setOrigin(0).setTileScale(2);
    this.shelvesR = this.add.tileSprite(W - SHELF_W, 0, SHELF_W, H, 'shelf-side-r').setOrigin(0).setTileScale(2);
    this.me = this.add.image(LANES[1], PLAYER_Y, 'cart-me').setScale(2).setDepth(50);
    this.hud = new Hud(this);
    this.distText = txt(this, W / 2, HUD_H + 6, '', 8, C.text, { align: 'center' }).setDepth(801);

    new Gesture(this, {
      onDown: (x, y) => this.tryRamAt(x, y),
      onSwipe: (d) => {
        if (d === 'left') this.move(-1);
        if (d === 'right') this.move(1);
      },
      onTap: (x) => {
        if (x < this.me.x - 16) this.move(-1);
        else if (x > this.me.x + 16) this.move(1);
      },
    });
    const kb = this.input.keyboard;
    kb?.on('keydown-LEFT', () => this.move(-1));
    kb?.on('keydown-A', () => this.move(-1));
    kb?.on('keydown-RIGHT', () => this.move(1));
    kb?.on('keydown-D', () => this.move(1));
    kb?.on('keydown-SPACE', () => this.ramAhead());

    // Ready, set...
    const leg = LEGS[this.leg];
    const banner = txt(this, W / 2, 180, leg.goal, 16, C.gold, { align: 'center', wrap: 250 }).setDepth(900);
    const hint = txt(this, W / 2, 250, TOUCH ? 'SWIPE OR TAP A SIDE TO DODGE\nTAP A CART TO RAM IT' : 'ARROWS TO DODGE\nSPACE TO RAM', 8, C.text, { align: 'center' }).setDepth(900);
    this.time.delayedCall(1500, () => {
      banner.destroy();
      hint.destroy();
      this.started = true;
      const pa = txt(this, W / 2, HUD_H + 22, `PA: "${line(PA)}"`, 8, C.blue, { align: 'center', wrap: 240 }).setDepth(801);
      this.time.delayedCall(3800, () => pa.destroy());
    });
  }

  private move(d: number): void {
    if (this.stunned > 0 || this.finished) return;
    const n = Phaser.Math.Clamp(this.lane + d, 0, 2);
    if (n === this.lane) return;
    this.lane = n;
    sfx.lane();
    this.tweens.add({ targets: this.me, x: LANES[n], duration: 90, ease: 'Quad.Out' });
    this.me.setAngle(d * 10);
    this.time.delayedCall(100, () => this.me.setAngle(0));
  }

  /** Tapping a cart rams it out of the way. Tapping a grandmother is a moral failing. */
  private tryRamAt(x: number, y: number): boolean {
    if (!this.started || this.finished) return false;
    for (const o of this.obs) {
      if (o.done) continue;
      if (Math.abs(o.spr.x - x) > 26 || Math.abs(o.spr.y - y) > 42) continue;
      if (o.kind === 'cart') {
        this.ram(o);
        return true;
      }
      if (o.kind === 'grandma') {
        pop(this, o.spr.x, o.spr.y - 30, line(CANT_RAM_GRANDMA), C.pink);
        return true;
      }
    }
    return false;
  }

  private ramAhead(): void {
    if (!this.started || this.finished) return;
    let best: Ob | null = null;
    for (const o of this.obs) {
      if (o.done || o.lane !== this.lane || o.spr.y > PLAYER_Y - 20 || o.spr.y < PLAYER_Y - 260) continue;
      if (o.kind !== 'cart' && o.kind !== 'grandma') continue;
      if (!best || o.spr.y > best.spr.y) best = o;
    }
    if (!best) return;
    if (best.kind === 'grandma') pop(this, best.spr.x, best.spr.y - 30, line(CANT_RAM_GRANDMA), C.pink);
    else this.ram(best);
  }

  private ram(o: Ob): void {
    if (this.ramCool > 0) {
      pop(this, this.me.x, PLAYER_Y - 40, 'RAM RECHARGING', C.dim);
      return;
    }
    this.ramCool = 1.0;
    o.done = true;
    run.rams++;
    run.score += 50;
    sfx.crash();
    pop(this, o.spr.x, o.spr.y - 26, 'BONK!', C.gold, 16);
    this.cameras.main.shake(80, 0.006);
    const dir = o.spr.x < W / 2 ? -1 : 1;
    this.tweens.add({ targets: o.spr, x: o.spr.x + dir * 160, y: o.spr.y - 60, angle: dir * 540, duration: 500, onComplete: () => o.spr.destroy() });
  }

  /** The lane a slow thing on screen is holding, or -1. */
  private reserved(): number {
    for (const o of this.obs) if (!o.done && (o.kind === 'grandma' || o.kind === 'puddle') && o.spr.y < H + 40) return o.lane;
    return -1;
  }

  private spawn(): void {
    const leg = LEGS[this.leg];
    this.spawnIn = Phaser.Math.FloatBetween(leg.gap[0], leg.gap[1]);
    const held = this.reserved();
    const free = [0, 1, 2].filter((l) => l !== held);
    // The open lane moves at most one lane per row, so you can always get there.
    const near = free.filter((l) => Math.abs(l - this.openLane) <= 1);
    this.openLane = Phaser.Utils.Array.GetRandom(near.length ? near : free);
    const rest = Phaser.Utils.Array.Shuffle(free.filter((l) => l !== this.openLane));

    // Grandma (or a puddle) only when nothing else is holding a lane.
    if (held < 0 && this.grandmaIn <= 0 && rest.length) {
      this.add1('grandma', rest.pop()!);
      this.grandmaIn = Phaser.Math.FloatBetween(GRANDMA_EVERY[0], GRANDMA_EVERY[1]);
    } else if (held < 0 && rest.length && Math.random() < 0.15) {
      this.add1('puddle', rest.pop()!);
    }
    const carts = held < 0 && Math.random() < leg.twoBlocked ? rest.length : Math.min(1, rest.length);
    for (let i = 0; i < carts; i++) this.add1('cart', rest[i]);
    if (Math.random() < 0.35) this.add1(Math.random() < 0.6 ? 'coupon' : 'snack', this.openLane);
  }

  private add1(kind: Kind, lane: number): void {
    const key = kind === 'cart' ? (Math.random() < 0.5 ? 'cart-them' : 'cart-them2') : kind;
    const spr = this.add.image(LANES[lane], -40, key).setScale(2).setDepth(40);
    const extra = kind === 'cart' ? LEGS[this.leg].cart : kind === 'grandma' ? GRANDMA_EXTRA : 0;
    this.obs.push({ spr, kind, lane, extra, done: false });
    if (kind === 'grandma' && Math.random() < 0.6) this.time.delayedCall(900, () => spr.active && say(this, spr.x, spr.y - 60, line(GRANDMA), 1400));
  }

  private hit(o: Ob): void {
    o.done = true;
    if (o.kind === 'coupon' || o.kind === 'snack') {
      sfx.pickup();
      run.score += o.kind === 'coupon' ? 50 : 75;
      run.coupons++;
      pop(this, o.spr.x, o.spr.y - 20, o.kind === 'coupon' ? 'COUPON! +50' : 'SNACK CAKES! +75', C.green);
      o.spr.destroy();
      return;
    }
    if (o.kind === 'puddle') {
      const opts = [this.lane - 1, this.lane + 1].filter((l) => l >= 0 && l <= 2);
      const to = Phaser.Utils.Array.GetRandom(opts);
      this.lane = to;
      sfx.lane();
      pop(this, this.me.x, PLAYER_Y - 40, 'WHEEEE!', C.blue);
      this.tweens.add({ targets: this.me, x: LANES[to], angle: 360, duration: 380, onComplete: () => this.me.setAngle(0) });
      this.tweens.add({ targets: o.spr, alpha: 0, scale: 3, duration: 400, onComplete: () => o.spr.destroy() });
      return;
    }
    // A crash: carts or a grandmother. You lose time, and maybe some milk.
    sfx.crash();
    run.crashes++;
    run.timeLeft -= 2;
    this.stunned = 0.7;
    this.cameras.main.shake(200, 0.015);
    this.tweens.add({ targets: this.me, angle: { from: -20, to: 20 }, yoyo: true, repeat: 2, duration: 80, onComplete: () => this.me.setAngle(0) });
    if (run.milk > 0 && this.leg === 1) {
      run.milk--;
      pop(this, this.me.x, PLAYER_Y - 50, '-1 MILK!!', C.red, 16);
      const jug = this.add.image(this.me.x, PLAYER_Y, 'milk').setScale(2).setDepth(60);
      this.tweens.add({ targets: jug, x: jug.x + Phaser.Math.Between(-80, 80), y: PLAYER_Y - 120, angle: 720, alpha: 0, duration: 700, onComplete: () => jug.destroy() });
    } else pop(this, this.me.x, PLAYER_Y - 50, o.kind === 'grandma' ? 'SHE GOT YOU' : 'OOF! -2 SEC', C.red);
    if (o.kind === 'grandma') {
      // She does not stop. She was never going to stop. She scoots on past you.
      say(this, o.spr.x, o.spr.y - 60, line(GRANDMA), 1400);
      const side = this.lane === 0 ? 1 : this.lane === 2 ? -1 : Math.random() < 0.5 ? -1 : 1;
      this.tweens.add({ targets: o.spr, x: o.spr.x + side * 50, y: o.spr.y - 160, duration: 900, ease: 'Sine.Out' });
      this.tweens.add({ targets: o.spr, alpha: 0, delay: 600, duration: 300, onComplete: () => o.spr.destroy() });
    } else this.tweens.add({ targets: o.spr, x: o.spr.x + (Math.random() < 0.5 ? -60 : 60), angle: 200, alpha: 0, duration: 500, onComplete: () => o.spr.destroy() });
  }

  update(_t: number, ms: number): void {
    const dt = Math.min(ms, 50) / 1000;
    this.hud.update(dt);
    if (!this.started) return;
    run.timeLeft -= dt;
    if (run.timeLeft <= 0) {
      this.scene.start('Verdict', { fail: true });
      return;
    }
    this.stunned = Math.max(0, this.stunned - dt);
    this.ramCool = Math.max(0, this.ramCool - dt);
    const speed = this.finished ? SPEED * 1.2 : this.stunned > 0 ? SPEED * 0.3 : SPEED;
    this.travelled += speed * dt;
    // Tile scroll is in texture pixels, and the tiles are shown at 2x.
    this.floor.tilePositionY -= (speed * dt) / 2;
    this.shelvesL.tilePositionY -= (speed * dt) / 2;
    this.shelvesR.tilePositionY -= (speed * dt) / 2;
    for (const sg of this.signs) sg.y += speed * dt;
    this.signs = this.signs.filter((sg) => (sg.y > H + 40 ? (sg.destroy(), false) : true));
    if (!this.finished) {
      this.signIn -= dt;
      if (this.signIn <= 0) this.hangSign();
    }
    this.me.setAlpha(this.stunned > 0 ? (Math.floor(this.stunned * 12) % 2 ? 0.4 : 1) : 1);
    // Your legs walk while you push.
    this.stepIn -= dt;
    if (this.stepIn <= 0 && this.stunned <= 0) {
      this.stepIn = 0.16;
      this.step ^= 1;
      this.me.setTexture(this.step ? 'cart-me1' : 'cart-me');
    }

    const leg = LEGS[this.leg];
    const total = leg.seconds * SPEED;
    const left = Math.max(0, Math.ceil((total - this.travelled) / 12));
    if (!this.finished) this.distText.setText(left > 0 ? `${leg.next.toUpperCase()} IN ${left} FT` : '');

    if (!this.finished) {
      this.spawnIn -= dt;
      this.grandmaIn -= dt;
      if (this.spawnIn <= 0 && this.travelled < total - SPEED * 2) this.spawn();
    }
    for (const o of this.obs) {
      if (o.done) continue;
      o.spr.y += (speed + o.extra) * dt;
      if (Math.abs(o.spr.x - this.me.x) < 22 && Math.abs(o.spr.y - PLAYER_Y) < (o.kind === 'puddle' || o.kind === 'coupon' || o.kind === 'snack' ? 30 : 54)) this.hit(o);
      if (o.spr.y > H + 40) {
        o.done = true;
        o.spr.destroy();
      }
    }
    this.obs = this.obs.filter((o) => !o.done || o.spr.active);
    if (!this.finished && this.travelled >= total) this.finish();
  }

  /**
   * Overhead signs hang off each gondola on a bar, as in the concept art: the aisle's name on a
   * cream plate on the left, its number on a tan one on the right. They drift past as you go.
   */
  private hangSign(): void {
    this.signIn = 5.5;
    const [num, name] = SIGNS[(this.leg * 3 + this.signIdx++) % SIGNS.length];
    const c = this.add.container(0, -30).setDepth(45);
    const lines = name.split('\n').length;
    const h = lines > 1 ? 30 : 20;
    const parts: Phaser.GameObjects.GameObject[] = [];
    // Left: a bar out from the shelving and a cream plate on two short chains.
    parts.push(this.add.rectangle(SHELF_W - 4, -14, 100, 3, hex(PAL.steel)).setOrigin(0, 0.5).setStrokeStyle(1, hex(PAL.ink)));
    for (const x of [60, 132]) parts.push(this.add.rectangle(x, -8, 2, 10, hex(PAL.heather)));
    parts.push(this.add.rectangle(96, -3 + h / 2, 104, h, hex(PAL.white)).setStrokeStyle(2, hex(PAL.teal)));
    parts.push(this.add.rectangle(96, h - 4, 100, 2, hex(PAL.mist)));
    parts.push(txt(this, 96, 2, name, 8, PAL.navy, { align: 'center', stroke: false }));
    // Right: the aisle number.
    parts.push(this.add.rectangle(W - SHELF_W + 4, -14, 70, 3, hex(PAL.steel)).setOrigin(1, 0.5).setStrokeStyle(1, hex(PAL.ink)));
    for (const x of [176, 210]) parts.push(this.add.rectangle(x, -8, 2, 10, hex(PAL.heather)));
    parts.push(this.add.rectangle(193, 7, 58, 20, hex(PAL.butter)).setStrokeStyle(2, hex(PAL.brown)));
    parts.push(txt(this, 193, 3, `AISLE ${num}`, 8, PAL.brown, { align: 'center', stroke: false }));
    c.add(parts);
    this.signs.push(c);
  }

  private finish(): void {
    this.finished = true;
    const leg = LEGS[this.leg];
    // The big sign for where you're going: a cream plate with a teal border on two chains.
    const sign = this.add.container(W / 2, -60).setDepth(700);
    const chains = [-70, 70].map((x) => this.add.rectangle(x, -40, 2, 24, hex(PAL.heather)));
    const plate = this.add.rectangle(0, 0, 200, 56, hex(PAL.white)).setStrokeStyle(3, hex(PAL.teal));
    const shine = this.add.rectangle(0, 24, 194, 3, hex(PAL.mist));
    const t = txt(this, 0, -14, leg.sign, 8, PAL.navy, { align: 'center', stroke: false });
    sign.add([...chains, plate, shine, t]);
    this.tweens.add({
      targets: sign,
      y: 160,
      duration: 900,
      ease: 'Back.Out',
      onComplete: () => {
        sfx.win();
        const go = title(this, W / 2, 222, leg.next === 'milk' ? 'MILK STATION!' : 'BREAD STATION!', 32, C.gold).setDepth(900);
        go.setScale(2);
        this.tweens.add({ targets: go, scale: 1, duration: 200, ease: 'Back.Out' });
        this.time.delayedCall(900, () => {
          this.cameras.main.fadeOut(200);
          this.time.delayedCall(210, () => this.scene.start('Shelf', { item: leg.next }));
        });
      },
    });
  }
}
