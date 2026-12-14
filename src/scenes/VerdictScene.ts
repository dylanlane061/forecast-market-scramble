import Phaser from 'phaser';
import { hex, PAL } from '../art/palette';
import { C, H, TOUCH, W } from '../config';
import { sfx } from '../systems/audio';
import { resetRun, run } from '../systems/run';
import { title, txt } from '../systems/text';

const GRADES = [
  { min: 0, name: 'LIGHT DUSTING', note: 'You could survive. Barely. Pray.' },
  { min: 3000, name: 'MILD PANIC', note: 'Your mama would be proud. Mostly.' },
  { min: 3800, name: 'CASSEROLE READY', note: 'The church will hear of this.' },
  { min: 4600, name: 'FULL ARKANSAS', note: 'Legends will be told. In the Waffle House.' },
];

/** "Are you prepared for the snow?" The receipt, the grade and what happened next. */
export class VerdictScene extends Phaser.Scene {
  constructor() {
    super('Verdict');
  }

  create(d: { fail?: boolean }): void {
    this.cameras.main.fadeIn(300);
    this.cameras.main.setBackgroundColor(C.bg);
    this.add.image(0, 0, 'sky-tall').setOrigin(0).setScale(2);
    this.add.image(W - 30, 30, 'sun').setScale(2);
    for (let i = 0; i < 4; i++) {
      const f = this.add.image(Math.random() * W, Math.random() * H, 'flake').setAlpha(0.3 + Math.random() * 0.5);
      this.tweens.add({ targets: f, y: H + 10, duration: 3000 + Math.random() * 4000, repeat: -1, delay: -Math.random() * 5000, onRepeat: () => (f.y = -10) });
    }
    if (d.fail) this.failed();
    else this.won();
    const again = txt(this, W / 2, H - 34, TOUCH ? 'TAP TO PANIC AGAIN' : 'SPACE TO PANIC AGAIN', 8, C.text, { align: 'center' });
    this.tweens.add({ targets: again, alpha: 0.2, yoyo: true, repeat: -1, duration: 500 });
    this.time.delayedCall(1800, () => {
      const restart = (): void => {
        resetRun();
        this.scene.start('Title');
      };
      this.input.once('pointerdown', restart);
      this.input.keyboard?.once('keydown-SPACE', restart);
    });
  }

  private won(): void {
    const timeBonus = Math.max(0, Math.floor(run.timeLeft)) * 10;
    const total = run.score + timeBonus;
    const grade = [...GRADES].reverse().find((g) => total >= g.min)!;
    title(this, W / 2, 10, 'ARE YOU PREPARED\nFOR THE SNOW?', 24, C.text).setLineSpacing(-4);
    // The receipt.
    const g = this.add.graphics();
    g.fillStyle(hex(PAL.ink), 1).fillRect(28, 82, W - 56, 242);
    g.fillStyle(hex(PAL.white), 1).fillRect(30, 84, W - 60, 238);
    g.fillStyle(hex(PAL.white), 1);
    for (let x = 30; x < W - 30; x += 8) g.fillTriangle(x, 322, x + 4, 328, x + 8, 322);
    const ink = PAL.ink;
    txt(this, W / 2, 94, "BIG JIM'S SUPERMART", 8, ink, { align: 'center', stroke: false });
    txt(this, W / 2, 106, 'THANK YOU FOR PANICKING', 8, PAL.slate, { align: 'center', stroke: false });
    const rows: [string, string][] = [
      [`MILK x${run.milk}`, 'GAL'],
      [`BREAD x${run.bread}`, 'LOAVES'],
      [`CARTS RAMMED`, `${run.rams}`],
      [`HANDS SWATTED`, `${run.swats}`],
      [`TUGS WON`, `${run.tugsWon}`],
      [`SHOPPERS BOUNCED`, `${run.bounces}`],
      [`ITEMS DROPPED`, `${run.drops}`],
      [`COUPONS`, `${run.coupons}`],
      [`TIME LEFT BONUS`, `${timeBonus}`],
    ];
    rows.forEach(([a, b], i) => {
      const y = 126 + i * 16;
      this.time.delayedCall(150 * i, () => {
        txt(this, 42, y, a, 8, ink, { stroke: false });
        txt(this, W - 42, y, b, 8, ink, { align: 'right', stroke: false });
        sfx.tug();
      });
    });
    this.time.delayedCall(150 * rows.length + 100, () => {
      txt(this, 42, 280, 'TOTAL', 8, ink, { stroke: false });
      txt(this, W - 42, 280, `${total}`, 8, PAL.red, { align: 'right', stroke: false });
      txt(this, W / 2, 300, 'NO REFUNDS. NO REGRETS.', 8, PAL.slate, { align: 'center', stroke: false });
    });
    this.time.delayedCall(150 * rows.length + 600, () => {
      sfx.stamp();
      const stamp = title(this, W / 2, 196, grade.name, 28, PAL.red).setAngle(-12).setScale(3).setAlpha(0);
      this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 200, ease: 'Back.Out' });
      this.cameras.main.shake(150, 0.01);
      txt(this, W / 2, 338, grade.note, 8, C.gold, { align: 'center', wrap: 240 });
      txt(
        this,
        W / 2,
        372,
        `NEXT MORNING: 0.25 IN. OF SNOW FELL.\nIT MELTED BY 11:40 AM.\nYOU OWN ${run.milk} GALLONS OF MILK.\nIT EXPIRES FRIDAY.`,
        8,
        C.text,
        { align: 'center' },
      );
      this.time.delayedCall(600, () => sfx.win());
    });
  }

  private failed(): void {
    sfx.lose();
    title(this, W / 2, 56, 'THE SNOW', 44, C.text);
    title(this, W / 2, 100, 'HAS ARRIVED', 36, C.red);
    const short = [] as string[];
    if (run.milk < run.milkQuota) short.push(`${run.milkQuota - run.milk} GALLONS OF MILK`);
    if (run.bread < run.breadQuota) short.push(`${run.breadQuota - run.bread} LOAVES OF BREAD`);
    txt(this, W / 2, 160, short.length ? `YOU WERE SHORT\n${short.join('\nAND ')}.` : 'YOU WERE SO CLOSE.', 8, C.gold, { align: 'center' });
    txt(
      this,
      W / 2,
      220,
      'You did not make it out.\n\nYou live in aisle 5 now.\n\nThe church lady brings you\na casserole on Sundays.\n\nIt is fine. It is all fine.',
      8,
      C.text,
      { align: 'center' },
    );
    this.add.image(W / 2, 380, 'milk').setScale(3).setAngle(90);
    txt(this, W / 2, 404, `SNOW ON THE GROUND: 0.0 IN.`, 8, C.text, { align: 'center' });
  }
}
