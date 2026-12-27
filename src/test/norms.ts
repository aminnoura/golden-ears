/**
 * Rough typical upper hearing limits by age. These are approximate values
 * drawn from the general audiology literature on age-related high-frequency
 * loss (presbycusis); individuals vary widely. Not for medical use.
 */
const AGE_NORMS: { maxAge: number; hz: number }[] = [
  { maxAge: 19, hz: 17500 },
  { maxAge: 29, hz: 16500 },
  { maxAge: 39, hz: 15000 },
  { maxAge: 49, hz: 14000 },
  { maxAge: 59, hz: 12500 },
  { maxAge: Infinity, hz: 10000 },
];

export function ageNormHz(age: number): number {
  return AGE_NORMS.find((n) => age <= n.maxAge)!.hz;
}

export type Tier = { id: string; title: string; blurb: string; color: string; emoji: string };

export const TIERS: (Tier & { minHz: number })[] = [
  {
    minHz: 20000,
    id: 'golden',
    title: 'Golden Ears',
    blurb: 'You heard 20 kHz or above, the textbook edge of human hearing. Very few adults can.',
    color: '#F5B700',
    emoji: '🏆',
  },
  {
    minHz: 18500,
    id: 'exceptional',
    title: 'Exceptional',
    blurb: 'Well above what most adults can hear. Your high-frequency hearing is outstanding.',
    color: '#9B5DE5',
    emoji: '✨',
  },
  {
    minHz: 17000,
    id: 'sharp',
    title: 'Sharp',
    blurb: 'You can hear the "mosquito tone" range that many adults have lost.',
    color: '#00BBF9',
    emoji: '🎯',
  },
  {
    minHz: 15000,
    id: 'typical',
    title: 'Typical',
    blurb: 'A normal upper limit for many adults.',
    color: '#00C49A',
    emoji: '👂',
  },
  {
    minHz: 0,
    id: 'below',
    title: 'Below typical for young adults',
    blurb: 'Common with age, noise exposure, or headphones that cannot reproduce high frequencies.',
    color: '#8D99AE',
    emoji: '🔉',
  },
];

export function tierFor(maxHz: number | null): Tier {
  const hz = maxHz ?? 0;
  return TIERS.find((t) => hz >= t.minHz)!;
}

export function formatKHz(hz: number | null): string {
  if (hz == null) return '< 8 kHz';
  const k = hz / 1000;
  return `${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)} kHz`;
}
