export const AXES = [
  { k: 'nb', a: 'N', b: 'B' },
  { k: 'dc', a: 'D', b: 'C' },
  { k: 'ar', a: 'A', b: 'R' },
  { k: 'sq', a: 'S', b: 'Q' },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
export function createPlayAnalysis() {
  return {
    score: { nb: 0, dc: 0, ar: 0, sq: 0 },
    evidence: { nb: [], dc: [], ar: [], sq: [] },
    plays: [],
  };
}

// Signals are bounded to [-1, 1] and averaged over the opportunities for each
// axis. They describe in-game choices; they are not reaction-time measurements
// or equivalent to answers on the original questionnaire.
export function recordPlay(state, decisionId, action, court) {
  if (state.plays.some((play) => play.id === decisionId)) throw new Error('Play already recorded');
  if (action.kind === 'move') {
    if (!Number.isFinite(action.z)) throw new Error('Invalid position');
    const position = clamp((action.z - court.kitchen) / (court.baseline - court.kitchen), 0, 1);
    state.evidence.nb.push(1 - 2 * position);
  } else {
    if (!Number.isFinite(action.p) || !Number.isFinite(action.x) || !Number.isFinite(action.z)) {
      throw new Error('Invalid shot');
    }
    const power = clamp(action.p, 0, 1);
    if (action.kind !== 'serve') {
      // Compare player-selected shots only within similar incoming-ball groups.
      const previous = action.comparison && [...state.plays].reverse().find((play) => play.kind === 'shot' && play.comparison === action.comparison);
      if (action.kind !== 'hands' && previous) {
        const sideways = clamp(Math.abs(action.x - previous.x) / court.halfWidth, 0, 1);
        const depth = clamp(Math.abs(action.z - previous.z) / court.baseline, 0, 1);
        const spinChange = action.cut !== previous.cut ? 1 : 0;
        const paceChange = Math.abs(power - previous.p);
        const change = 0.45 * sideways + 0.15 * depth + 0.3 * spinChange + 0.1 * paceChange;
        state.evidence.dc.push(1 - 2 * clamp(change / 0.45, 0, 1));
      }
      if (action.kind === 'hands') {
        // Direct net volley favours speed; a bounce before a backhand favours
        // stability. This observes a choice, not real-world reaction time.
        if (action.handsStyle !== 'tap' && action.handsStyle !== 'backhand') throw new Error('Invalid hands style');
        state.evidence.sq.push(action.handsStyle === 'tap' ? -1 : 1);
      } else {
        const pressure = action.tags?.some((tag) => tag === 'body' || tag === 'feet') ? 1 :
          action.tags?.includes('kitchen') ? -1 : 0;
        state.evidence.ar.push(clamp(0.8 * (2 * power - 1) + 0.2 * pressure, -1, 1));
      }
    }
  }
  state.plays.push({ id: decisionId, ...action });
  for (const axis of AXES) state.score[axis.k] = mean(state.evidence[axis.k]) * 12;
}

export function axesFromScores(score) {
  const L = {}, P = {};
  for (const axis of AXES) {
    const value = score[axis.k];
    if (!Number.isFinite(value) || value < -12.000001 || value > 12.000001) throw new Error('Invalid axis score');
    const first = Math.round(clamp((value + 12) / 24, 0, 1) * 100);
    const winner = first >= 50 ? axis.a : axis.b;
    L[axis.k] = winner;
    P[axis.k] = winner === axis.a ? first : 100 - first;
  }
  return { L, P };
}
