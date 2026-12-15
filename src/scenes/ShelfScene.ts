import Phaser from 'phaser';
import { BAYER4, hex, PAL } from '../art/palette';
import { C, H, LEVEL1, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { Gesture } from '../systems/gesture';
import { Hud, HUD_H } from '../systems/hud';
import { BOUNCE, CART_RAMMER, CHURCH_LADY, DROPPED, GRAB, line, LOSER_WAILS, PA, STOLE_FROM_CART, SWAT } from '../systems/lines';
import { run } from '../systems/run';
import { panel, pop, say, txt } from '../systems/text';

type Item = 'milk' | 'bread';
type Side = -1 | 1;

interface Slot {
  x: number;
  y: number;
  spr: Phaser.GameObjects.Image | null;
  /** A hand is reaching for, or holding, this slot's item. */
  hand: StealHand | null;
}

interface StealHand {
  side: Side;
  spr: Phaser.GameObjects.Image;
  slot: Slot;
  item: Phaser.GameObjects.Image | null;
  tween?: Phaser.Tweens.Tween;
  state: 'reach' | 'carry' | 'tug' | 'gone';
}

interface Bump {
  side: Side;
  sign: Phaser.GameObjects.Image;
  body: Phaser.GameObjects.Image;
  timer: Phaser.Time.TimerEvent;
  done: boolean;
}

interface Raid {
  spr: Phaser.GameObjects.Image;
  chain: Phaser.Tweens.TweenChain;
  done: boolean;
  /** The "!" over the cart and the TAP THE HAND label. */
  alarm: Phaser.GameObjects.GameObject[];
  flash: Phaser.Time.TimerEvent;
}

const COLS = [46, 104, 166, 224];
const ROWS = [128, 206, 284];
/** The case runs from under the hanging sign down to the floor. */
const CASE_TOP = 96;
const CASE_BOTTOM = 316;
const ME_X = W / 2 + 26;
const ME_Y = 420;
const CART_X = 52;
const CART_Y = 410;

/** How each station plays. The bread aisle is the angrier one. */
const STATIONS = {
  milk: {
    sign: 'DAIRY',
    sub: 'LIMIT 2 PER CUSTOMER (LOL)',
    rival: 'church-lady',
    hand: 'hand-lady',
    taunts: CHURCH_LADY,
    startStock: 6,
    restock: 1.6,
    gap: [2.0, 3.1],
    reachMs: 1400,
    bumpWarnMs: 1250,
    tugPull: 24,
    /** Cart raid: creep in, back off, wait, lunge (ms). */
    raid: [2400, 600, 550, 450],
  },
  bread: {
    sign: 'BREAD',
    sub: "WHAT'S LEFT OF IT",
    rival: 'cart-rammer',
    hand: 'hand-rammer',
    taunts: CART_RAMMER,
    startStock: 5,
    restock: 1.45,
    gap: [1.5, 2.4],
    reachMs: 1050,
    bumpWarnMs: 950,
    tugPull: 32,
    raid: [2000, 500, 450, 380],
  },
} as const;

/** Behind-the-back view of one huge shelf: grab, toss, swat, bump and tug your way to the quota. */
export class ShelfScene extends Phaser.Scene {
  private item: Item = 'milk';
  private slots: Slot[] = [];
  private arms: Phaser.GameObjects.Image[] = [];
  private hands: StealHand[] = [];
  private bump: Bump | null = null;
  private raid: Raid | null = null;
  private tug: { hand: StealHand; v: number; ui: Phaser.GameObjects.Container; bar: Phaser.GameObjects.Rectangle; face: Phaser.GameObjects.Image } | null = null;
  private me!: Phaser.GameObjects.Image;
  private cart!: Phaser.GameObjects.Image;
  private cartText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private hud!: Hud;
  private nextEvent = 2;
  private restockIn = 1;
  private stun = 0;
  private done = false;
  private started = false;
  private bumped = false;
  private warnedRaid = false;
  private pile: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Shelf');
  }

  init(d: { item?: Item }): void {
    this.item = d.item ?? 'milk';
    run.stage = this.item === 'milk' ? 1 : 3;
    this.slots = [];
    this.arms = [];
    this.hands = [];
    this.bump = null;
    this.raid = null;
    this.tug = null;
    this.nextEvent = 2.2;
    this.restockIn = 1;
    this.stun = 0;
    this.done = false;
    this.started = false;
    this.bumped = false;
    this.warnedRaid = false;
    this.pile = [];
  }

  private get st() {
    return STATIONS[this.item];
  }
  private get count(): number {
    return this.item === 'milk' ? run.milk : run.bread;
  }
  private set count(v: number) {
    if (this.item === 'milk') run.milk = v;
    else run.bread = v;
  }
  private get quota(): number {
    return this.item === 'milk' ? run.milkQuota : run.breadQuota;
  }

  create(): void {
    this.cameras.main.fadeIn(200);
    this.drawSet();
    for (const y of ROWS) for (const x of COLS) this.slots.push({ x, y, spr: null, hand: null });
    const start = Phaser.Utils.Array.Shuffle(this.slots.slice()).slice(0, this.st.startStock);
    for (const s of start) this.stock(s, false);

    this.cart = this.add.image(CART_X, CART_Y, 'cart-front').setScale(2).setDepth(60);
    this.cartText = txt(this, CART_X, CART_Y - 74, '', 16, C.gold, { align: 'center' }).setDepth(61);
    this.me = this.add.image(ME_X, ME_Y, 'player-back').setScale(2).setDepth(70);
    this.hud = new Hud(this);
    this.hint = txt(this, W / 2, H - 14, '', 8, C.dim, { align: 'center' }).setDepth(801);
    this.setHint();
    this.refreshCart();

    new Gesture(this, {
      onDown: (x, y) => this.down(x, y),
      onTap: (x, y) => this.tapAt(x, y),
      onSwipe: (d) => {
        if (d === 'down') this.toss();
        if (d === 'left') this.shove(-1);
        if (d === 'right') this.shove(1);
      },
    });
    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', () => this.mash());
    for (const k of ['DOWN', 'S']) kb?.on(`keydown-${k}`, () => this.toss());
    for (const k of ['LEFT', 'A']) kb?.on(`keydown-${k}`, () => this.shove(-1));
    for (const k of ['RIGHT', 'D']) kb?.on(`keydown-${k}`, () => this.shove(1));
    // Desktop: number keys 1-4 grab from the lowest stocked slot in that column, Q-R from the
    // rows above. Clicking works too.
    kb?.on('keydown', (e: KeyboardEvent) => {
      const col = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (col >= 0) {
        const s = [2, 1, 0].map((r) => this.slots[r * 4 + col]).find((sl) => sl.spr);
        if (s) this.tapSlot(s);
      }
    });

    // The rival makes an entrance.
    const intro = txt(this, W / 2, 160, this.item === 'milk' ? 'GET 10 GALLONS!' : 'GET THE BREAD!', 16, C.gold, { align: 'center' }).setDepth(900);
    const rival = this.add.image(W + 40, 330, this.st.rival).setScale(2).setDepth(65);
    this.tweens.add({ targets: rival, x: W - 30, duration: 300, ease: 'Back.Out' });
    this.time.delayedCall(350, () => say(this, W - 90, 290, line(this.st.taunts), 1500));
    this.time.delayedCall(1700, () => {
      intro.destroy();
      this.tweens.add({ targets: rival, x: W + 40, duration: 250, onComplete: () => rival.destroy() });
      this.started = true;
      const pa = txt(this, W / 2, CASE_BOTTOM + 6, `PA: "${line(PA)}"`, 8, C.blue, { align: 'center', wrap: 250 }).setDepth(801);
      this.time.delayedCall(3500, () => pa.destroy());
    });
  }

  private drawSet(): void {
    const milk = this.item === 'milk';
    // The case: a white refrigerated dairy case for milk, as in the concept art, or a wooden
    // bread rack. Top, side, back and shelf colours for each.
    const k = milk
      ? { frame: PAL.white, shade: PAL.mist, edge: PAL.steel, back: PAL.mist, glow: PAL.ice, lip: PAL.white, under: PAL.steel }
      : { frame: PAL.tan, shade: PAL.rust, edge: PAL.brown, back: PAL.peach, glow: PAL.butter, lip: PAL.butter, under: PAL.rust };
    const g = this.add.graphics();
    g.fillStyle(hex(PAL.peach), 1).fillRect(0, 0, W, H); // warm peach store wall
    g.fillStyle(hex(PAL.skin), 1);
    for (let x = 0; x < W; x += 32) g.fillRect(x, HUD_H, 2, CASE_TOP - HUD_H);
    g.fillStyle(hex(PAL.ink), 1).fillRoundedRect(2, CASE_TOP, W - 4, CASE_BOTTOM - CASE_TOP, 7);
    g.fillStyle(hex(k.frame), 1).fillRoundedRect(4, CASE_TOP + 2, W - 8, CASE_BOTTOM - CASE_TOP - 4, 6);
    g.fillStyle(hex(k.shade), 1).fillRect(W - 10, CASE_TOP + 6, 4, CASE_BOTTOM - CASE_TOP - 12); // shaded right side
    g.fillStyle(hex(k.edge), 1).fillRect(10, CASE_TOP + 5, W - 20, 1);
    // The back panel, lit from the top like the inside of a cooler.
    g.fillStyle(hex(k.back), 1).fillRect(10, CASE_TOP + 6, W - 20, CASE_BOTTOM - CASE_TOP - 14);
    g.fillStyle(hex(k.glow), 1);
    for (let y = 0; y < 12; y++) for (let x = 0; x < W - 20; x++) if (BAYER4[((y & 3) << 2) | (x & 3)] < 1 - y / 12) g.fillRect(10 + x, CASE_TOP + 6 + y, 1, 1);
    if (milk) {
      // Upright dividers between the doors of the case.
      g.fillStyle(hex(PAL.steel), 1);
      for (const x of [75, 135, 195]) g.fillRect(x - 1, CASE_TOP + 6, 2, CASE_BOTTOM - CASE_TOP - 14);
    } else {
      g.fillStyle(hex(PAL.butter), 1); // wood grain on the back boards
      for (let y = CASE_TOP + 22; y < CASE_BOTTOM - 10; y += 12) g.fillRect(12, y, W - 24, 1);
    }
    for (const y of ROWS) {
      g.fillStyle(hex(k.lip), 1).fillRect(6, y + 20, W - 12, 4); // shelf lip
      g.fillStyle(hex(k.under), 1).fillRect(6, y + 24, W - 12, 4);
      g.fillStyle(hex(PAL.ink), 1).fillRect(6, y + 28, W - 12, 2);
      for (const x of COLS) (g.fillStyle(hex(PAL.red), 1).fillRect(x - 8, y + 26, 16, 5), g.fillStyle(hex(PAL.white), 1).fillRect(x - 6, y + 28, 6, 1));
    }
    // Floor
    this.add.tileSprite(0, CASE_BOTTOM, W, H - CASE_BOTTOM, 'floor').setOrigin(0).setTileScale(2);
    // The hanging sign, cream with dark letters, like the concept's DAIRY sign.
    panel(this, 36, HUD_H + 3, W - 72, 21, hex(PAL.white));
    txt(this, W / 2, HUD_H + 6, this.st.sign, 8, PAL.brown, { align: 'center', stroke: false });
    txt(this, W / 2, HUD_H + 15, this.st.sub, 8, PAL.ink, { align: 'center', stroke: false });
  }


  private setHint(): void {
    const full = this.arms.length >= 2;
    if (TOUCH) this.hint.setText(full ? 'ARMS FULL! SWIPE DOWN OR TAP CART' : 'TAP TO GRAB  SWIPE DOWN TO TOSS');
    else this.hint.setText(full ? 'ARMS FULL! PRESS S OR CLICK CART' : 'CLICK OR 1-4 GRAB  S TOSS');
  }

  private refreshCart(): void {
    const name = this.item === 'milk' ? 'MILK' : 'BREAD';
    this.cartText.setText(`${name}\n${this.count}/${this.quota}`);
    // Show the haul piling up in the cart, behind its wires: up to six, then it's just full.
    const want = Math.min(6, this.count);
    while (this.pile.length > want) this.pile.pop()!.destroy();
    while (this.pile.length < want) {
      const i = this.pile.length;
      const spr = this.add.image(CART_X - 20 + (i % 3) * 20, CART_Y - 6 - Math.floor(i / 3) * 14, this.item).setDepth(59).setAngle(i % 2 ? 8 : -8);
      this.pile.push(spr);
    }
  }

  /* ---------- Stock ---------- */

  private stock(s: Slot, animate = true): void {
    const spr = this.add.image(s.x, s.y, this.item).setScale(2).setDepth(20);
    s.spr = spr;
    if (animate) {
      spr.y = s.y - 30;
      spr.setAlpha(0);
      this.tweens.add({ targets: spr, y: s.y, alpha: 1, duration: 180, ease: 'Bounce.Out' });
    }
  }

  private restock(): void {
    const empty = this.slots.filter((s) => !s.spr && !s.hand);
    if (!empty.length) return;
    this.stock(Phaser.Utils.Array.GetRandom(empty));
  }

  /* ---------- Input ---------- */

  private down(x: number, y: number): boolean {
    if (!this.started || this.done) return false;
    if (this.tug) {
      this.mash();
      return true;
    }
    // Swat the cart thief first: it's the most urgent thing on screen.
    // A big target: anywhere round the cart or the hand counts, so a quick thumb lands it.
    if (this.raid && !this.raid.done && x < CART_X + 72 && y > CART_Y - 90) {
      this.swatRaid();
      return true;
    }
    // A shopper barging in: tap them (or their warning sign) to hip-check them back.
    if (this.bump && !this.bump.done && y > 300 && (this.bump.side < 0 ? x < 70 : x > W - 70)) {
      this.shove(this.bump.side);
      return true;
    }
    return false;
  }

  /** Taps on things that sit still are read on release, so a swipe that starts on the shelf still counts as a swipe. */
  private tapAt(x: number, y: number): void {
    if (!this.started || this.done || this.tug) return;
    for (const h of this.hands) {
      if (h.state !== 'carry' || !h.item) continue;
      if (Math.abs(x - h.item.x) < 24 && Math.abs(y - h.item.y) < 26) {
        this.startTug(h);
        return;
      }
    }
    for (const s of this.slots) {
      if (!s.spr) continue;
      if (Math.abs(x - s.x) < 28 && Math.abs(y - s.y) < 32) {
        this.tapSlot(s);
        return;
      }
    }
    if (Math.abs(x - CART_X) < 44 && Math.abs(y - CART_Y) < 44) this.toss();
  }

  private tapSlot(s: Slot): void {
    if (!this.started || this.done || this.tug) return;
    if (this.stun > 0) {
      pop(this, this.me.x, ME_Y - 70, 'STILL DIZZY', C.dim);
      return;
    }
    if (!s.spr) return;
    if (s.hand && s.hand.state === 'carry') {
      this.startTug(s.hand);
      return;
    }
    if (this.arms.length >= 2) {
      pop(this, this.me.x, ME_Y - 70, 'ARMS FULL!', C.red);
      this.tweens.add({ targets: this.hint, scale: 1.2, yoyo: true, duration: 120 });
      return;
    }
    const spr = s.spr;
    s.spr = null;
    // Snatched from under a reaching hand: the rival is devastated.
    if (s.hand && s.hand.state === 'reach') {
      const h = s.hand;
      pop(this, s.x, s.y - 30, 'WHIFF!', C.green);
      say(this, h.side < 0 ? 70 : W - 70, s.y - 40, line(LOSER_WAILS), 1500);
      run.score += 50;
      this.retreatHand(h, 350);
    }
    s.hand = null;
    sfx.grab();
    pop(this, s.x, s.y - 24, line(GRAB), C.gold);
    this.toArms(spr);
  }

  private toArms(spr: Phaser.GameObjects.Image): void {
    const i = this.arms.length;
    this.arms.push(spr);
    spr.setDepth(75);
    this.tweens.add({ targets: spr, x: ME_X - 14 + i * 28, y: ME_Y - 44, scale: 1.4, angle: i ? 10 : -10, duration: 160, ease: 'Quad.Out' });
    this.setHint();
  }

  private toss(): void {
    if (!this.started || this.done || this.tug || this.stun > 0 || !this.arms.length) return;
    sfx.toss();
    const n = this.arms.length;
    for (const [i, spr] of this.arms.entries()) {
      this.tweens.add({ targets: spr, x: CART_X + (i ? 8 : -8), y: CART_Y - 8, scale: 1, angle: 180, duration: 260, delay: i * 70, ease: 'Quad.In', onComplete: () => spr.destroy() });
    }
    this.arms = [];
    this.time.delayedCall(300, () => {
      this.count += n;
      run.score += 100 * n;
      this.tweens.add({ targets: this.cart, scaleY: 1.8, yoyo: true, duration: 80 });
      this.refreshCart();
      this.checkQuota();
    });
    this.setHint();
  }

  private mash(): void {
    if (!this.tug) return;
    this.tug.v += 7;
    sfx.tug();
    this.tweens.add({ targets: this.me, x: ME_X + Phaser.Math.Between(-3, 3), duration: 30, yoyo: true });
  }

  /* ---------- Events ---------- */

  private schedule(): void {
    const roll = Math.random();
    const handsOut = this.hands.filter((h) => h.state !== 'gone').length;
    if (roll < 0.45 && handsOut < (this.item === 'bread' ? 2 : 1)) this.sendHand();
    else if (roll < 0.75 && !this.bump) this.sendBump();
    else if (!this.raid && this.count > 0) this.sendRaid();
    else if (handsOut < 2) this.sendHand();
    this.nextEvent = Phaser.Math.FloatBetween(this.st.gap[0], this.st.gap[1]);
  }

  /** A hand slides in from the side, grabs an item and slowly carries it off. Tap it to tug. */
  private sendHand(): void {
    const choices = this.slots.filter((s) => s.spr && !s.hand);
    if (!choices.length) return;
    const s = Phaser.Utils.Array.GetRandom(choices);
    const side: Side = s.x < W / 2 ? -1 : 1;
    const spr = this.add.image(side < 0 ? -10 : W + 10, s.y, this.st.hand).setScale(2).setDepth(30);
    spr.setOrigin(side < 0 ? 1 : 0, 0.5).setFlipX(side > 0);
    const h: StealHand = { side, spr, slot: s, item: null, state: 'reach' };
    s.hand = h;
    this.hands.push(h);
    const tx = s.x + (side < 0 ? 4 : -4);
    h.tween = this.tweens.add({
      targets: spr,
      x: tx,
      duration: this.st.reachMs * (Math.abs(tx - spr.x) / 140),
      ease: 'Sine.InOut',
      onComplete: () => {
        if (h.state !== 'reach' || !s.spr) {
          this.retreatHand(h, 300);
          return;
        }
        // Got it. Now it leaves, slowly, so you can still fight for it.
        h.state = 'carry';
        h.item = s.spr;
        s.spr = null;
        h.item.setDepth(31);
        h.tween = this.tweens.add({
          targets: spr,
          x: side < 0 ? -10 : W + 10,
          duration: 2300,
          ease: 'Sine.In',
          onUpdate: () => h.item?.setPosition(spr.x + (side < 0 ? -4 : 4), s.y),
          onComplete: () => {
            if (h.state !== 'carry') return;
            h.item?.destroy();
            h.item = null;
            h.state = 'gone';
            s.hand = null;
            spr.destroy();
            say(this, side < 0 ? 80 : W - 80, s.y - 34, line(this.st.taunts), 1300);
          },
        });
      },
    });
  }

  private retreatHand(h: StealHand, ms: number): void {
    h.tween?.stop();
    h.state = 'gone';
    if (h.slot.hand === h) h.slot.hand = null;
    this.tweens.add({ targets: h.spr, x: h.side < 0 ? -20 : W + 20, duration: ms, ease: 'Quad.In', onComplete: () => h.spr.destroy() });
  }

  private startTug(h: StealHand): void {
    if (this.tug || h.state !== 'carry') return;
    h.state = 'tug';
    h.tween?.pause();
    const ui = this.add.container(0, 0).setDepth(850);
    const panel = this.add.rectangle(W / 2, 236, 230, 62, hex(PAL.navy), 0.94).setStrokeStyle(3, hex(PAL.gold));
    const back = this.add.rectangle(W / 2 - 100, 250, 200, 12, hex(PAL.ink)).setOrigin(0, 0.5);
    const bar = this.add.rectangle(W / 2 - 100, 250, 100, 12, hex(PAL.green)).setOrigin(0, 0.5);
    const t = txt(this, W / 2, 212, TOUCH ? 'TUG OF WAR! MASH!!' : 'TUG OF WAR! MASH SPACE!', 8, C.gold, { align: 'center' });
    this.tweens.add({ targets: t, scale: 1.15, yoyo: true, repeat: -1, duration: 120 });
    const face = this.add.image(h.side < 0 ? 26 : W - 26, 236, this.st.rival).setScale(1.2).setFlipX(h.side > 0);
    this.tweens.add({ targets: face, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 70 });
    ui.add([panel, back, bar, t, face]);
    this.tug = { hand: h, v: 50, ui, bar, face };
    say(this, h.side < 0 ? 90 : W - 90, 170, line(this.st.taunts), 1200);
    sfx.bounce();
  }

  private updateTug(dt: number): void {
    if (!this.tug) return;
    const tg = this.tug;
    tg.v -= this.st.tugPull * dt;
    tg.bar.width = Phaser.Math.Clamp(tg.v, 0, 100) * 2;
    const h = tg.hand;
    if (h.item) h.item.x = h.spr.x + (h.side < 0 ? -4 : 4) + Phaser.Math.Between(-2, 2);
    if (tg.v >= 100 || tg.v <= 0) {
      const won = tg.v >= 100;
      tg.ui.destroy();
      this.tug = null;
      const item = h.item;
      h.item = null;
      this.retreatHand(h, won ? 250 : 400);
      if (!item) return;
      if (won) {
        run.tugsWon++;
        run.score += 150;
        sfx.win();
        pop(this, item.x, item.y - 30, 'TUG WON! +150', C.green);
        say(this, h.side < 0 ? 90 : W - 90, item.y - 40, line(LOSER_WAILS), 1800);
        if (this.arms.length < 2) this.toArms(item);
        else {
          this.arms.push(item);
          this.toss();
        }
      } else {
        run.tugsLost++;
        sfx.lose();
        pop(this, this.me.x, ME_Y - 70, 'NOOOO!', C.red, 16);
        say(this, h.side < 0 ? 90 : W - 90, item.y - 40, line(this.st.taunts), 1400);
        this.tweens.add({ targets: item, x: h.side < 0 ? -30 : W + 30, duration: 300, onComplete: () => item.destroy() });
      }
    }
  }

  /** Someone is about to barge into you. Swipe (or press the arrow) toward them first. */
  private sendBump(): void {
    const side: Side = Math.random() < 0.5 ? -1 : 1;
    const ex = side < 0 ? 18 : W - 18;
    const sign = this.add.image(ex, 330, 'warn').setScale(2).setDepth(90);
    this.tweens.add({ targets: sign, scale: 2.6, yoyo: true, repeat: -1, duration: 120 });
    const body = this.add.image(side < 0 ? -30 : W + 30, 410, this.st.rival).setScale(2).setDepth(65).setFlipX(side > 0);
    this.tweens.add({ targets: body, x: side < 0 ? 4 : W - 4, duration: this.st.bumpWarnMs * 0.8, ease: 'Sine.In' });
    sfx.alarm();
    const timer = this.time.delayedCall(this.st.bumpWarnMs, () => this.bumpHits());
    this.bump = { side, sign, body, timer, done: false };
    if (!this.bumped) {
      this.bumped = true;
      pop(this, W / 2, 300, TOUCH ? (side < 0 ? '<< SWIPE LEFT TO BLOCK' : 'SWIPE RIGHT TO BLOCK >>') : side < 0 ? '<< PRESS LEFT TO BLOCK' : 'PRESS RIGHT TO BLOCK >>', C.gold);
    }
  }

  private shove(dir: Side): void {
    const b = this.bump;
    if (!b || b.done || this.tug || !this.started) return;
    if (dir !== b.side) return;
    b.done = true;
    b.timer.remove();
    b.sign.destroy();
    run.bounces++;
    run.score += 100;
    sfx.bounce();
    this.tweens.add({ targets: this.me, x: ME_X + dir * 18, yoyo: true, duration: 90 });
    pop(this, b.side < 0 ? 70 : W - 70, 360, line(BOUNCE), C.green, 16);
    say(this, b.side < 0 ? 80 : W - 80, 340, line(LOSER_WAILS), 1500);
    this.tweens.killTweensOf(b.body);
    this.tweens.add({ targets: b.body, x: b.side < 0 ? -80 : W + 80, y: 380, angle: b.side * -720, duration: 500, onComplete: () => b.body.destroy() });
    this.bump = null;
  }

  private bumpHits(): void {
    const b = this.bump;
    if (!b || b.done) return;
    b.done = true;
    b.sign.destroy();
    this.bump = null;
    sfx.crash();
    this.cameras.main.shake(250, 0.02);
    say(this, b.side < 0 ? 80 : W - 80, 330, line(this.st.taunts), 1400);
    this.tweens.add({ targets: b.body, x: b.side < 0 ? 60 : W - 60, duration: 120, yoyo: true, hold: 200, onComplete: () => this.tweens.add({ targets: b.body, x: b.side < 0 ? -60 : W + 60, duration: 300, onComplete: () => b.body.destroy() }) });
    this.tweens.add({ targets: this.me, x: ME_X - b.side * 30, angle: -b.side * 25, duration: 120, yoyo: true, hold: 300, onComplete: () => this.me.setAngle(0) });
    this.stun = 1.0;
    if (this.arms.length) {
      run.drops += this.arms.length;
      sfx.lose();
      pop(this, this.me.x, ME_Y - 80, line(DROPPED), C.red, 16);
      for (const spr of this.arms) {
        this.tweens.add({
          targets: spr,
          x: spr.x + Phaser.Math.Between(-60, 60),
          y: 470,
          angle: Phaser.Math.Between(-400, 400),
          duration: 450,
          ease: 'Quad.In',
          onComplete: () => {
            const splat = this.add.ellipse(spr.x, 466, 34, 10, this.item === 'milk' ? hex(PAL.white) : hex(PAL.butter)).setDepth(5);
            spr.destroy();
            this.tweens.add({ targets: splat, alpha: 0, delay: 1500, duration: 500, onComplete: () => splat.destroy() });
          },
        });
      }
      this.arms = [];
      this.setHint();
    } else pop(this, this.me.x, ME_Y - 80, 'OOF!', C.red, 16);
  }

  /** A hand creeps toward your cart, backs off, then lunges. The cart flashes and a "!" goes up. Swat it. */
  private sendRaid(): void {
    const [creep, back, wait, lunge] = this.st.raid;
    const spr = this.add.image(CART_X + 6, H + 50, this.st.hand).setScale(2).setDepth(62).setAngle(-90).setOrigin(1, 0.5);
    const chain = this.tweens.chain({
      targets: spr,
      tweens: [
        { y: CART_Y + 40, duration: creep, ease: 'Sine.Out' },
        { y: CART_Y + 64, duration: back, ease: 'Sine.InOut' },
        { y: CART_Y + 64, duration: wait },
        { y: CART_Y + 2, duration: lunge, ease: 'Quad.In' },
      ],
      onComplete: () => this.raidLands(),
    });
    // Telegraph it: a warning sign over the cart, the cart flashing red, and plain words.
    const sign = this.add.image(CART_X + 52, CART_Y - 36, 'warn').setScale(2).setDepth(90);
    this.tweens.add({ targets: sign, scale: 2.6, yoyo: true, repeat: -1, duration: 150 });
    const first = run.swats === 0 && !this.warnedRaid;
    this.warnedRaid = true;
    const label = txt(this, CART_X + 56, CART_Y - 104, TOUCH ? 'TAP THE\nHAND!' : 'CLICK THE\nHAND!', first ? 16 : 8, C.red, { align: 'center' }).setDepth(91);
    this.tweens.add({ targets: label, alpha: 0.4, yoyo: true, repeat: -1, duration: 200 });
    let on = false;
    const flash = this.time.addEvent({ delay: 160, loop: true, callback: () => ((on = !on) ? this.cart.setTint(hex(PAL.red)) : this.cart.clearTint()) });
    sfx.alarm();
    this.raid = { spr, chain, done: false, alarm: [sign, label], flash };
  }

  /** Take down the raid's warning sign, label and flashing. */
  private calmRaid(r: Raid): void {
    r.flash.remove();
    this.cart.clearTint();
    for (const o of r.alarm) o.destroy();
  }

  private swatRaid(): void {
    const r = this.raid;
    if (!r || r.done) return;
    r.done = true;
    r.chain.stop();
    this.calmRaid(r);
    run.swats++;
    run.score += 100;
    sfx.swat();
    this.cameras.main.shake(80, 0.008);
    pop(this, r.spr.x + 30, CART_Y - 20, line(SWAT), C.green, 16);
    say(this, CART_X + 80, CART_Y - 70, line(LOSER_WAILS), 1400);
    this.tweens.add({ targets: r.spr, y: H + 80, angle: -90 + 40, duration: 260, onComplete: () => r.spr.destroy() });
    this.raid = null;
  }

  private raidLands(): void {
    const r = this.raid;
    if (!r || r.done) return;
    r.done = true;
    this.calmRaid(r);
    this.raid = null;
    if (this.count <= 0 || this.done) {
      this.tweens.add({ targets: r.spr, y: H + 80, duration: 300, onComplete: () => r.spr.destroy() });
      return;
    }
    this.count -= 1;
    this.refreshCart();
    sfx.lose();
    const stolen = this.add.image(r.spr.x - 6, CART_Y, this.item).setScale(1.6).setDepth(63);
    pop(this, CART_X + 30, CART_Y - 60, 'HEY!! -1', C.red, 16);
    say(this, CART_X + 80, CART_Y - 70, line(STOLE_FROM_CART), 1400);
    this.tweens.add({ targets: [r.spr, stolen], y: '+=120', duration: 500, ease: 'Quad.In', onComplete: () => (r.spr.destroy(), stolen.destroy()) });
  }

  /* ---------- Flow ---------- */

  private checkQuota(): void {
    // The forecast changes mid-aisle. It always gets worse.
    if (this.item === 'bread' && run.breadQuota === LEVEL1.breadQuota && this.count >= 6) {
      run.breadQuota += LEVEL1.breadBump;
      this.hud.breakingNews(`NOW 0.3 IN!! BREAD +${LEVEL1.breadBump}`);
      sfx.alarm();
      this.cameras.main.shake(400, 0.015);
      pop(this, W / 2, 150, 'FORECAST UPDATE!', C.red, 16);
      this.refreshCart();
    }
    if (this.count >= this.quota && !this.done) this.complete();
  }

  private complete(): void {
    this.done = true;
    this.bump?.timer.remove();
    if (this.bump) this.bump.body.destroy(), this.bump.sign.destroy();
    this.bump = null;
    if (this.raid) this.raid.chain.stop(), this.calmRaid(this.raid), this.raid.spr.destroy();
    this.raid = null;
    for (const h of this.hands) if (h.state !== 'gone') this.retreatHand(h, 200);
    sfx.win();
    const t = txt(this, W / 2, 180, this.item === 'milk' ? 'MILK:\nSECURED!' : 'BREAD:\nSECURED!', 24, C.gold, { align: 'center' }).setDepth(900);
    t.setScale(3);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
    pop(this, W / 2, 260, this.item === 'milk' ? 'IS IT ENOUGH? NO. NEVER.' : 'CARBS: STOCKPILED', C.text);
    this.time.delayedCall(1700, () => {
      this.cameras.main.fadeOut(220);
      this.time.delayedCall(230, () => {
        if (this.item === 'milk') this.scene.start('Dash', { leg: 1 });
        else this.scene.start('Verdict', { fail: false });
      });
    });
  }

  update(_t: number, ms: number): void {
    const dt = Math.min(ms, 50) / 1000;
    this.hud.update(dt);
    if (!this.started || this.done) return;
    run.timeLeft -= dt;
    if (run.timeLeft <= 0) {
      this.done = true;
      this.scene.start('Verdict', { fail: true });
      return;
    }
    this.stun = Math.max(0, this.stun - dt);
    if (!this.tweens.isTweening(this.me)) this.me.setPosition(ME_X, ME_Y).setAngle(0);
    this.me.setAlpha(this.stun > 0 ? (Math.floor(this.stun * 12) % 2 ? 0.5 : 1) : 1);
    if (this.tug) {
      this.updateTug(dt);
      return;
    }
    this.restockIn -= dt;
    if (this.restockIn <= 0) {
      this.restock();
      this.restockIn = this.st.restock;
    }
    this.nextEvent -= dt;
    if (this.nextEvent <= 0) this.schedule();
    this.hands = this.hands.filter((h) => h.state !== 'gone' || h.spr.active);
  }
}
