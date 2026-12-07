import { B, KL, L2, W2 } from './court.js';

export const S = {
  score: { D: 0, K: 0, S: 0, F: 0, Q: 0, H: 0, N: 0, B: 0, L: 0, W: 0 },
  taps: [],
  moves: [],
  shots: [],
  hands: [],
  rallies: [],
  shotTags: [],
  mpDK: null,
};
export const add = (pts, mult = 1) => {
  for (const [k, v] of Object.entries(pts)) S.score[k] += v * mult;
};
export const TAG_PTS = {
  kitchen: { K: 2 },
  deep: { D: 1 },
  body: { D: 1, Q: 1 },
  feet: { F: 1 },
  gap: { F: 1 },
  line: { F: 1 },
  lob: { S: 1, L: 1 },
};
export const SERVE_PTS = {
  deepCenter: { K: 1 },
  body: { D: 1, Q: 1 },
  backhand: { F: 2 },
  shortAngle: { S: 2 },
};

export const shotPts = (p, cut) => ({ [p >= 0.5 ? 'D' : 'K']: 1, [cut ? 'S' : 'F']: 1 });
export const shotOf = (p, cut) => `${p >= 0.5 ? 'hard' : 'soft'}-${cut ? 'spin' : 'flat'}`;

export const NET = 0.86;
export const isATP = (dec, a, p) => dec.scene === 'wide' && a.x >= 1 && -a.z <= 4.5 && p >= 0.5;
export function contactH(dec, p) {
  if (dec.kind === 'serve') return 0.55;
  if (dec.scene === 'lob') return p >= 0.5 ? 2.3 : 0.8;
  return B.y;
}
function powerCap(dec, a, p, cut) {
  const h = contactH(dec, p);
  if (isATP(dec, a, p) || h >= NET + 0.3) return 1;
  const up = Math.max(0, (h - 0.15) / (NET + 0.15)),
    d = Math.max(0, -a.z);
  const ang = Math.abs(a.x - B.x) / Math.max(1, Math.abs(a.z - B.z));
  return Math.max(
    0.2,
    Math.min(
      1,
      0.25 + 0.45 * up + (0.35 * d) / L2 - 0.3 * Math.max(0, ang - 0.35) * (1 - up) - (cut ? 0.08 : 0),
    ),
  );
}
export const isPop = (dec, a, p, cut) => p - powerCap(dec, a, p, cut) > 0.05;

export const popTo = (a, hits) => ({ x: a.x, z: a.z, y: hits >= 3 ? 1.9 : 0.09 });
export function overNet(a, b, h) {
  if (a.z * b.z >= 0) return h;
  const k = a.z / (a.z - b.z),
    y = a.y + (b.y - a.y) * k + 4 * h * k * (1 - k),
    need = NET + 0.12;
  return y >= need ? h : h + (need - y) / (4 * k * (1 - k));
}
export const flight = (dec, a, p, cut, pop, tags, atp, from = B) => {
  const f = flight0(dec, a, p, cut, pop, tags, atp, from);
  return atp ? f : { ...f, h: overNet(from, { x: a.x, y: f.y ?? 0.09, z: a.z }, f.h) };
};
function flight0(dec, a, p, cut, pop, tags, atp, from) {
  const curve = cut
    ? {
        x: (from.x + a.x) / 2 + Math.hypot(a.x - from.x, a.z - from.z) * (p < 0.5 ? 0.2 : 0.15),
        z: (from.z + a.z) / 2,
      }
    : null;
  if (pop) return { h: 1.6, ms: 1400 };
  if (dec.kind === 'hands')
    return p < 0.5
      ? { h: 0.45, ms: 850, y: 0.09, via: curve }
      : { h: 0.1, ms: Math.round(560 - 200 * p), y: 1.0, via: curve };
  if (atp) return { h: 0.1, ms: 900, via: { x: 4.3, z: -0.2 } };
  if (dec.scene === 'lob' && p >= 0.5) return { h: 0.3, ms: 650 };
  if (tags.includes('lob')) return { h: 4.2, ms: 1800, via: curve };
  return {
    h: dec.kind === 'serve' ? 1.7 - 0.5 * p : 1.1 - 0.75 * p,
    ms: Math.round(1250 - 550 * p),
    via: curve,
  };
}

export function validShot(x, z, dec) {
  const d = -z;
  if (dec.kind === 'serve') return x >= -W2 && x <= 0 && d >= KL && d <= L2;
  return Math.abs(x) <= W2 && d > 0 && d <= L2;
}
export function classify(x, z, body, dec, shot, opp) {
  const d = -z,
    tags = [];
  if (dec.kind === 'serve') {
    const rc = opp[0];
    if (d > 4.5 && Math.abs(x) < 0.75) tags.push('deepCenter');
    if (body === 0 || Math.hypot(x - rc[0], z - rc[1]) < 0.6) tags.push('body');
    if (x > -0.5) tags.push('backhand');
    if (d < 4.5 && x < -W2 + 0.75) tags.push('shortAngle');
    return tags;
  }
  tags.push(d < KL ? 'kitchen' : d <= 4.5 ? 'transition' : 'deep');
  const dist = opp.map((o) => Math.hypot(x - o[0], z - o[1]));
  if (body >= 0 || Math.min(...dist) < 0.6) tags.push('body');
  if (
    opp.some((o) => {
      const od = -o[1];
      return Math.abs(x - o[0]) < 0.7 && od - d >= 0.6 && od - d <= 1.5;
    })
  )
    tags.push('feet');
  const mid = (opp[0][0] + opp[1][0]) / 2;
  if (Math.abs(x - mid) < 0.5 && dist.every((v) => v > 1.2)) tags.push('gap');
  if (Math.abs(x) > W2 - 0.5 || d > L2 - 0.5) tags.push('line');
  if (shot?.startsWith('soft') && tags.includes('deep') && opp.some((o) => -o[1] < 3))
    tags[tags.indexOf('deep')] = 'lob';
  return tags;
}
