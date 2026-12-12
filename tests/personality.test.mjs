import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../js/data/questions.js';
import { MATCH_SCHEDULE, MOMENTS } from '../js/data/moments.js';
import { AXES, axesFromScores, createPlayAnalysis, recordPlay } from '../js/game/personality.js';
import { handsAction, handsContactPlan, handsGesture, handsTarget } from '../js/game/hands.js';

const court = { kitchen: 2.134, baseline: 6.705, halfWidth: 3.05 };
const shot = (overrides = {}) => ({ kind: 'shot', p: 0.5, cut: false, x: 0, z: -4, tags: [], ...overrides });

test('twelve varied moments retain the original topics without duplicates', () => {
  assert.equal(QUESTIONS.length, 24);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 24);
  for (const axis of AXES) assert.equal(QUESTIONS.filter((q) => q.axis === axis.k).length, 6);
  assert.equal(MATCH_SCHEDULE.length, 12);
  assert.equal(new Set(MATCH_SCHEDULE).size, 12);
  assert.deepEqual(MATCH_SCHEDULE, [7, 1, 8, 19, 13, 6, 10, 2, 17, 22, 11, 24]);
  for (const id of MATCH_SCHEDULE) assert.ok(MOMENTS[id]?.endsWith('?'));
});

test('continuous court positions and power affect observations without five fixed bins', () => {
  const a = createPlayAnalysis(), b = createPlayAnalysis();
  recordPlay(a, 1, { kind: 'move', z: 3 }, court);
  recordPlay(b, 1, { kind: 'move', z: 3.01 }, court);
  assert.notEqual(a.score.nb, b.score.nb);
  recordPlay(a, 2, shot({ p: 0.51 }), court);
  recordPlay(b, 2, shot({ p: 0.52 }), court);
  assert.notEqual(a.score.ar, b.score.ar);
  assert.throws(() => recordPlay(a, 1, { kind: 'move', z: 4 }, court), /already recorded/);
});

test('a shot can contribute to several axes; variation is relative to prior shots', () => {
  const state = createPlayAnalysis();
  recordPlay(state, 1, shot({ p: 0.8, x: 0, z: -4, comparison: 'deep' }), court);
  assert.equal(state.evidence.dc.length, 0);
  recordPlay(state, 2, shot({ p: 0.8, x: 0, z: -4, comparison: 'deep' }), court);
  assert.equal(state.evidence.dc[0], 1);
  assert.equal(state.evidence.ar.length, 2);
  recordPlay(state, 3, shot({ p: 0.3, cut: true, x: 2, z: -2, comparison: 'deep' }), court);
  assert.ok(state.evidence.dc[1] < 0);
  assert.equal(state.evidence.ar.length, 3);
  recordPlay(state, 4, shot({ kind: 'hands', ...handsAction('backhand') }), court);
  assert.ok(state.evidence.sq[0] > 0);
  assert.equal(state.evidence.ar.length, 3);
  assert.equal(state.evidence.dc.length, 2);
});

test('variation compares shots only within the same situation', () => {
  const state = createPlayAnalysis();
  recordPlay(state, 1, shot({ comparison: 'deep', x: -2 }), court);
  recordPlay(state, 2, shot({ comparison: 'low', x: 2, cut: true }), court);
  assert.equal(state.evidence.dc.length, 0);
  recordPlay(state, 3, shot({ comparison: 'deep', x: -2 }), court);
  assert.deepEqual(state.evidence.dc, [1]);
  recordPlay(state, 4, shot({ comparison: 'low', x: -2 }), court);
  assert.equal(state.evidence.dc.length, 2);
  assert.ok(state.evidence.dc[1] < 0);
});

test('hands returns distinguish a center tap from a vertical backhand swipe', () => {
  assert.equal(handsGesture({ x0: 0.5, y0: 0.5, x: 0.51, y: 0.49 }), 'tap');
  assert.equal(handsGesture({ x0: 0.5, y0: 0.92, x: 0.52, y: 0.08 }), 'backhand');
  assert.equal(handsGesture({ x0: 0.5, y0: 0.85, x: 0.52, y: 0.3 }), null);
  assert.equal(handsGesture({ x0: 0.5, y0: 0.7, x: 0.5, y: 0.1 }), null);
  assert.equal(handsGesture({ x0: 0.05, y0: 0.5, x: 0.05, y: 0.5 }), null);
  assert.equal(handsGesture({ x0: 0.5, y0: 0.3, x: 0.5, y: 0.8 }), null);
  assert.equal(handsGesture({ x0: 0.5, y0: 0.8, x: 0.9, y: 0.55 }), null);
  assert.ok(handsAction('tap').p < 0.5);
  assert.ok(handsAction('backhand').p > 0.5);
  for (const n of [0, 0.25, 0.5, 0.75, 1]) {
    const target = handsTarget(() => n);
    assert.ok(Math.abs(target.x) < court.halfWidth);
    assert.ok(target.z < 0 && target.z > -court.baseline);
  }
  assert.ok(handsTarget(() => 0).z > -court.kitchen);
  assert.ok(handsTarget(() => 1).z < -6);
});

test('volley contacts the ball directly; backhand waits for a bounce on our court', () => {
  const ball = { x: 1.2, y: 0.9, z: 2.35 };
  assert.equal(handsContactPlan('tap', ball, court).bounce, null);
  const { bounce, hit } = handsContactPlan('backhand', ball, court);
  assert.equal(bounce.y, 0.09);
  assert.ok(bounce.z > court.kitchen && bounce.z < court.baseline);
  assert.ok(hit.y > bounce.y && hit.z > bounce.z);
  const speed = createPlayAnalysis(), stable = createPlayAnalysis();
  recordPlay(speed, 1, shot({ kind: 'hands', ...handsAction('tap') }), court);
  recordPlay(stable, 1, shot({ kind: 'hands', ...handsAction('backhand') }), court);
  assert.equal(axesFromScores(speed.score).L.sq, 'Q');
  assert.equal(axesFromScores(stable.score).L.sq, 'S');
});

test('automatic hands destinations do not change shot variation scores', () => {
  const a = createPlayAnalysis(), b = createPlayAnalysis();
  for (const state of [a, b]) recordPlay(state, 1, shot({ x: 0.5, comparison: 'deep' }), court);
  recordPlay(a, 2, shot({ kind: 'hands', ...handsAction('tap'), x: -2.5, z: -2.5 }), court);
  recordPlay(b, 2, shot({ kind: 'hands', ...handsAction('tap'), x: 2.5, z: -6.2 }), court);
  for (const state of [a, b]) recordPlay(state, 3, shot({ x: 0.5, comparison: 'deep' }), court);
  assert.deepEqual(a.evidence.dc, b.evidence.dc);
  assert.deepEqual(a.evidence.sq, b.evidence.sq);
  assert.equal(a.evidence.dc[0], 1);
});

test('contrasting 12-play patterns yield contrasting profiles', () => {
  function playMatch(creative) {
    const state = createPlayAnalysis();
    let id = 0;
    for (let i = 0; i < 3; i++) recordPlay(state, ++id, { kind: 'move', z: creative ? 6.7 : 2.134 }, court);
    for (let i = 0; i < 6; i++) {
      recordPlay(state, ++id, shot(creative
        ? { p: 0.1, x: i % 2 ? 2.5 : -2.5, z: i % 2 ? -6 : -2, cut: !!(i % 2), tags: ['kitchen'], comparison: 'deep' }
        : { p: 0.9, x: 0, z: -4, cut: false, comparison: 'deep' }), court);
    }
    for (let i = 0; i < 3; i++) {
      recordPlay(state, ++id, shot(creative
        ? { kind: 'hands', ...handsAction('tap'), x: i % 2 ? 2.5 : -2.5 }
        : { kind: 'hands', ...handsAction('backhand'), x: 0, z: -4 }), court);
    }
    assert.equal(state.plays.length, 12);
    return axesFromScores(state.score);
  }
  assert.deepEqual(playMatch(false).L, { nb: 'N', dc: 'D', ar: 'A', sq: 'S' });
  assert.deepEqual(playMatch(true).L, { nb: 'B', dc: 'C', ar: 'R', sq: 'Q' });
});

test('a displayed 50:50 tie selects the left-hand letter without extra play', () => {
  const { L, P } = axesFromScores({ nb: 0, dc: -0.01, ar: -6, sq: 12 });
  assert.deepEqual(L, { nb: 'N', dc: 'D', ar: 'R', sq: 'S' });
  assert.deepEqual(P, { nb: 50, dc: 50, ar: 75, sq: 100 });
  assert.equal(axesFromScores({ nb: -0.13, dc: 0, ar: 0, sq: 0 }).L.nb, 'B');
});
