import { LEVEL1 } from '../config';

/** Everything about the current run, shared by every scene. */
export interface Run {
  timeLeft: number;
  milk: number;
  bread: number;
  milkQuota: number;
  breadQuota: number;
  score: number;
  swats: number;
  tugsWon: number;
  tugsLost: number;
  bounces: number;
  drops: number;
  rams: number;
  crashes: number;
  coupons: number;
  /** Which part of the level we're on: dash 0, milk, dash 1, bread. */
  stage: number;
}

export const run: Run = fresh();

function fresh(): Run {
  return {
    timeLeft: LEVEL1.snowSeconds,
    milk: 0,
    bread: 0,
    milkQuota: LEVEL1.milkQuota,
    breadQuota: LEVEL1.breadQuota,
    score: 0,
    swats: 0,
    tugsWon: 0,
    tugsLost: 0,
    bounces: 0,
    drops: 0,
    rams: 0,
    crashes: 0,
    coupons: 0,
    stage: 0,
  };
}

export function resetRun(): void {
  Object.assign(run, fresh());
}

export function temperature(): number {
  const t = 1 - run.timeLeft / LEVEL1.snowSeconds;
  return Math.round(LEVEL1.tempStart + (LEVEL1.tempEnd - LEVEL1.tempStart) * t);
}
