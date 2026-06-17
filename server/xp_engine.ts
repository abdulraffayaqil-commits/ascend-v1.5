export const LEVEL_CURVE: Record<number, number> = { 1: 0 };

let cumulative = 0;
for (let lvl = 2; lvl <= 100; lvl++) {
  let step = 0;
  if (lvl <= 10) {
    step = Math.floor(150 * Math.pow(1.15, lvl - 1));
  } else if (lvl <= 30) {
    step = Math.floor(400 * Math.pow(1.08, lvl - 10));
  } else {
    step = 900 + (lvl - 30) * 40;
  }
  cumulative += step;
  LEVEL_CURVE[lvl] = cumulative;
}

const RANK_THRESHOLDS = [
  { rank: 'MYTHIC', min_level: 100 },
  { rank: 'SS', min_level: 85 },
  { rank: 'S', min_level: 68 },
  { rank: 'A', min_level: 50 },
  { rank: 'B', min_level: 35 },
  { rank: 'C', min_level: 22 },
  { rank: 'D', min_level: 12 },
  { rank: 'E', min_level: 5 },
  { rank: 'F', min_level: 1 },
];

export function computeLevel(xp: number): number {
  let computedLvl = 1;
  // sort levels to check thresholds bottom-up
  const lvls = Object.keys(LEVEL_CURVE).map(Number).sort((a,b)=>a-b);
  for (const lvl of lvls) {
    if (LEVEL_CURVE[lvl] <= xp) {
      computedLvl = lvl;
    } else {
      break;
    }
  }
  return computedLvl;
}

export function computeRank(level: number): string {
  for (const t of RANK_THRESHOLDS) {
    if (level >= t.min_level) return t.rank;
  }
  return 'F';
}

export function computeMultiplier(streak: number): number {
  if (streak >= 100) return 3.00;
  if (streak >= 30) return 2.00;
  if (streak >= 7) return 1.50;
  if (streak >= 3) return 1.20;
  return 1.00;
}
