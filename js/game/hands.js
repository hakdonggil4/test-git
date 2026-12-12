// Coordinates are fractions of the control box, independent of screen size.
export function handsGesture({ x0, y0, x, y }) {
  const dx = x - x0, dy = y - y0;
  if (x0 < 0.2 || x0 > 0.8) return null;
  if (y0 >= 0.2 && y0 <= 0.8 && Math.hypot(dx, dy) < 0.12) return 'tap';
  if (y0 >= 0.85 && y0 <= 1 && y <= 0.15 && x >= 0.2 && x <= 0.8 && Math.abs(dx) <= 0.25) return 'backhand';
  return null;
}

// A return lands on the opposite court without requiring a target selection.
export function handsTarget(random = Math.random) {
  return { x: -2.75 + random() * 5.5, z: -0.35 - random() * 6, body: -1 };
}

export const handsAction = (style) => ({
  p: style === 'backhand' ? 0.8 : 0.25,
  cut: false,
  handsStyle: style,
});

// The volley is struck directly; the backhand first lands on our side and
// rises again as the player moves behind it.
export function handsContactPlan(style, ball, { kitchen, baseline }) {
  if (style === 'tap') return { bounce: null, hit: null };
  const bounce = { x: ball.x, z: Math.min(baseline - 0.55, Math.max(kitchen + 0.18, ball.z + 0.2)), y: 0.09 };
  return { bounce, hit: { x: bounce.x, z: Math.min(baseline - 0.15, bounce.z + 0.25), y: 0.7 } };
}
