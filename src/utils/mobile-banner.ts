export const computeScrollProgress = (
  scrollY: number,
  distance = 260
): number => {
  if (!Number.isFinite(scrollY) || scrollY <= 0 || distance <= 0) {
    return 0;
  }
  return Math.min(scrollY / distance, 1);
};

export interface IntroSweepStep {
  albumIndex: number;
  atMs: number;
  wipeMs: number;
  isFinale: boolean;
}

/**
 * Builds a decelerating reel sequence that sweeps through every featured
 * photo once and lands cleanly on index 0 as the finale cover.
 */
export const buildIntroSweepSchedule = (count: number): IntroSweepStep[] => {
  if (!Number.isFinite(count) || count <= 1) {
    return [];
  }

  const total = Math.floor(count);
  const steps: IntroSweepStep[] = [];
  // Order: 1, 2, ..., total - 1, 0 (every photo appears once, landing on 0)
  let elapsed = 0;

  for (let orderPos = 0; orderPos < total; orderPos += 1) {
    const isFirst = orderPos === 0;
    const isFinale = orderPos === total - 1;
    const albumIndex = isFinale ? 0 : orderPos + 1;

    if (!isFirst) {
      // Crisp decelerating shutter-burst gaps: 85 -> 95 -> 110 -> 130ms
      const gap = Math.round(85 + (orderPos - 1) * 12 + (isFinale ? 10 : 0));
      elapsed += gap;
    }

    const wipeMs = isFirst ? 0 : isFinale ? 330 : 140 + (orderPos - 1) * 15;
    steps.push({
      albumIndex,
      atMs: elapsed,
      wipeMs,
      isFinale,
    });
  }

  return steps;
};
