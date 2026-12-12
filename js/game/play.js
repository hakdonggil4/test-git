import {
  B,
  HK,
  KL,
  L2,
  MID,
  PL,
  PS,
  REG,
  W2,
  aimReg,
  arcPos,
  camTo,
  clampSide,
  drawTraj,
  follow,
  hideAim,
  markEl,
  markId,
  oppPos,
  padPt,
  padX,
  pick,
  place,
  setAng,
  setBall,
  sgn,
  showBall,
  showMark,
  showZone,
  standFor,
  stride,
  svg,
  swing,
  trajEl,
  walk,
} from './court.js';
import { burst, confetti, footprint, impact, ring, tapRipple } from './effects.js';
import {
  addHit,
  hideBottom,
  powsEl,
  qcard,
  setHint,
  setProg,
  setScore,
  setTurn,
  shotName,
  shots,
  showPlayCue,
  subEl,
  toast,
  turnEl,
} from './hud.js';
import { DEC, HINT, RALLIES, formation } from './scenario.js';
import { handsAction, handsContactPlan, handsGesture, handsTarget } from './hands.js';
import { recordPlay } from './personality.js';
import {
  S,
  classify,
  contactH,
  flight,
  isATP,
  isPop,
  overNet,
  popTo,
  shotOf,
  validShot,
} from './scoring.js';
import { showResult } from '../result/view.js';
import { $, buzz, easeOut, hud, resetSpeed, skipTap, sleep, tween, wait } from '../util.js';

export let phase = null,
  aim = null,
  onAim = null,
  onFire = null,
  cur = 0,
  CR = null;
export const clearPhase = () => {
  phase = null;
};
svg.addEventListener('pointerdown', (e) => {
  if (phase === 'auto') {
    skipTap();
    return;
  }
  if (!phase || phase === 'hands') return;
  svg.setPointerCapture(e.pointerId);
  tapRipple(e.clientX, e.clientY);
  aimAt(pick(e), false);
});
svg.addEventListener('pointermove', (e) => {
  if ((phase === 'aim' || phase === 'move') && svg.hasPointerCapture(e.pointerId)) aimAt(pick(e), false);
});
svg.addEventListener('pointerup', (e) => {
  if ((phase === 'aim' || phase === 'move') && svg.hasPointerCapture(e.pointerId)) aimAt(pick(e), true);
});
hud.addEventListener('pointerdown', (e) => {
  if (phase === 'auto' && e.target.closest('#top, #board, #turn')) skipTap();
});

function aimAt(p, up) {
  const dec = curDec;
  if (phase === 'move') {
    const ok = p.z >= KL && p.z <= L2 && Math.abs(p.x) <= W2;
    if (!ok) {
      if (up) {
        setHint('키친 밖, 밝은 곳을 탭해 주세요', true);
        badMark(p);
        buzz(10);
      }
      return;
    }
    aim = p;
    showMark(p.x, p.z, 'move', !up);
    if (up) {
      buzz(10);
      onAim?.(p);
    }
    return;
  }
  if (!validShot(p.x, p.z, dec)) {
    if (up) {
      setHint(
        dec.kind === 'serve'
          ? '서브는 대각선 칸(키친 너머)에만 넣을 수 있어요'
          : '상대 코트 안을 탭해 주세요',
        true,
      );
      badMark(p);
      buzz(10);
    }
    return;
  }
  aim = p;
  showMark(p.x, p.z, 'aim', !up);
  if (phase === 'aim') {
    showPad();
    if (up) {
      if (shots.hidden) {
        shots.hidden = false;
        camTo(aimReg(), 350);
      }
      setHint(stepHint());
    }
  }
  if (up) {
    buzz(10);
  }
}

const WEAK = 0.25,
  LONG = 0.6;
let curDec = null,
  swipe = null,
  tut = null;

const cutLock = (dec) => dec.kind !== 'serve' && contactH(dec, 0.5) >= 1.5;
const stepHint = () => tut?.hint || '위로 밀면 드라이브, 아래로 밀면 커트';
function preview(p, c) {
  const dec = curDec,
    atp = isATP(dec, aim, p),
    from = dec.scene ? runSpot(dec, p, atp).hit : B;
  const tags = classify(aim.x, aim.z, aim.body, dec, shotOf(p, c), oppPos()),
    f = flight(dec, aim, p, c, false, tags, atp, from);
  drawTraj(from, { x: aim.x, y: f.y ?? 0.09, z: aim.z }, f.via);
  trajEl.classList.remove('over');
}
function showPad() {
  const hands = phase === 'hands';
  powsEl.setAttribute('aria-label', hands
    ? '네트 앞에서 가운데를 탭하면 발리, 아래 끝에서 위 끝까지 밀면 바운드 후 백핸드예요. 키보드는 Enter와 위 화살표를 사용해요.'
    : '치기 상자 — 위로 밀면 드라이브, 아래로 밀면 커트. 짧게 밀면 약하게, 길게 밀면 강하게 쳐요.');
  powsEl.innerHTML = hands
    ? `<div class="sq glass hands"><svg viewBox="0 0 100 100" aria-hidden="true"><path class="hands-guide" d="M50 0V100"/><line class="tr"/></svg><div class="hands-center" aria-hidden="true"><svg viewBox="0 0 64 64"><g transform="rotate(38 29 36)"><rect x="26" y="39" width="6" height="16" rx="3" fill="#f4f4f4"/><ellipse cx="29" cy="29" rx="12" ry="15" fill="#f4f4f4"/><ellipse cx="29" cy="29" rx="9" ry="12" fill="#74777d"/></g><circle cx="47" cy="17" r="6" fill="#c6ff1a"/><path d="M43 27l-3 3M49 28v4M39 22h-4" fill="none" stroke="#f4f4f4" stroke-width="2" stroke-linecap="round"/></svg></div><div class="hands-up">↑ 아래 끝에서 위 끝까지 · 백핸드</div>${tut?.demo ? `<i class="ghost ${tut.demo}"></i>` : ''}</div>`
    : `<div class="sq glass"><span class="tl">↖ 드라이브</span><span class="bl">↙ 커트</span><svg viewBox="0 0 100 100" aria-hidden="true"><path class="cross" d="M50 0V100M0 50H100"/><line class="tr"/></svg>${tut?.demo ? `<i class="ghost ${tut.demo}"></i>` : ''}</div>`;
  if (aim && phase === 'aim') preview(WEAK, false);
}
function readSwipe(e) {
  const { r, x0, y0 } = swipe,
    x = (e.clientX - r.left) / r.width,
    y = (e.clientY - r.top) / r.height,
    len = Math.hypot(x - x0, y - y0),
    cut = y > y0,
    lock = cut && len >= LONG && cutLock(curDec);
  return {
    x,
    y,
    len,
    cut,
    lock,
    p: lock ? 0.49 : Math.max(0, Math.min(0.999, (len - 0.12) / 0.96)),
    ok: len >= 0.12 && Math.abs(y - y0) >= len * 0.3,
  };
}
function drawSwipe(s) {
  const { x0, y0 } = swipe,
    sq = $('.sq', powsEl),
    u = (v) => (v * 100).toFixed(1);
  const tr = $('.tr', sq);
  tr.setAttribute('x1', u(x0));
  tr.setAttribute('y1', u(y0));
  tr.setAttribute('x2', u(s.x));
  tr.setAttribute('y2', u(s.y));
  tr.classList.toggle('drawing', s.len > 0.01);
  sq.dataset.k = s.ok ? (s.cut ? 'cut' : 'drive') : '';
  if (!s.ok) return;
  preview(s.p, s.cut);
}
function fire(p, cut) {
  $('.sq', powsEl)?.classList.add('fire');
  buzz(15);
  setAng(PL.me, (15 + 65 * p) * sgn(PL.me));
  onFire?.({ p, cut });
}
function fireHands(style) {
  $('.sq', powsEl)?.classList.add('fire');
  buzz(15);
  setAng(PL.me, (style === 'backhand' ? 65 : 15) * sgn(PL.me));
  onFire?.(handsAction(style));
}
function handsPointer(e) {
  const { r, x0, y0 } = swipe;
  return { x0, y0, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}
powsEl.addEventListener('pointerdown', (e) => {
  const sq = e.target.closest('.sq');
  if (!sq || (phase !== 'aim' && phase !== 'hands')) return;
  e.preventDefault();
  if (phase === 'aim' && !aim) {
    setHint('먼저 보낼 곳을 탭해 주세요', true);
    buzz(10);
    return;
  }
  const r = sq.getBoundingClientRect();
  swipe = { r, id: e.pointerId, x0: (e.clientX - r.left) / r.width, y0: (e.clientY - r.top) / r.height };
  $('.tr', sq).classList.remove('drawing');
  sq.classList.add('on');
  try {
    sq.setPointerCapture(e.pointerId);
  } catch {}
  buzz(5);
});
addEventListener(
  'pointermove',
  (e) => {
    if (swipe?.id === e.pointerId) {
      e.preventDefault();
      if (phase === 'hands') {
        const pos = handsPointer(e), tr = $('.tr', powsEl);
        for (const [key, value] of Object.entries({ x1: pos.x0, y1: pos.y0, x2: pos.x, y2: pos.y }))
          tr.setAttribute(key, (value * 100).toFixed(1));
        tr.classList.toggle('drawing', Math.hypot(pos.x - pos.x0, pos.y - pos.y0) > 0.01);
      } else drawSwipe((swipe.s = readSwipe(e)));
    }
  },
  { passive: false },
);
addEventListener('pointerup', (e) => {
  if (swipe?.id !== e.pointerId) return;
  if (phase === 'hands') {
    const style = handsGesture(handsPointer(e));
    swipe = null;
    if (style) return fireHands(style);
    showPad();
    setHint('가운데를 탭하거나 아래 끝에서 위 끝까지 밀어 주세요', true);
    buzz(10);
    return;
  }
  const s = swipe.s?.ok ? swipe.s : readSwipe(e);
  swipe = null;
  if (phase !== 'aim') return;
  if (s.ok) return fire(s.p, s.cut);
  showPad();
  setHint(s.len < 0.12 ? '손가락으로 밀어서 쳐요' : '대각선으로 밀어 주세요', true);
  buzz(10);
});
addEventListener('pointercancel', (e) => {
  if (swipe?.id !== e.pointerId) return;
  swipe = null;
  showPad();
});

addEventListener('keydown', (e) => {
  if (!phase || phase === 'auto' || e.repeat) return;
  if (phase === 'hands') {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') {
      e.preventDefault();
      fireHands(e.key === 'ArrowUp' ? 'backhand' : 'tap');
    }
    return;
  }
  if (phase === 'aim' && aim && /^[0-9]$/.test(e.key)) {
    const n = e.key === '0' ? 10 : Number(e.key),
      cut = n > 5,
      strength = ((n - 1) % 5 + 0.5) / 5;
    fire(cut && cutLock(curDec) ? Math.min(strength, 0.49) : strength, cut);
  }
  const step = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3] }[e.key];
  if (step) {
    e.preventDefault();
    const base =
      aim || (phase === 'move' ? { x: 0, z: 3 } : { x: curDec.kind === 'serve' ? -1.5 : 0, z: -4 });
    const p = { x: base.x + step[0], z: base.z + step[1], body: -1 };
    if (phase === 'aim') aimAt(p, true);
    else {
      aimAt(p, false);
      aim = p;
    }
  }
  if (e.key === 'Enter' && aim && phase === 'move') aimAt(aim, true);
});

const outK = (p, [x, z]) => [x, p.team === 'us' ? Math.max(KL + 0.15, z) : Math.min(-KL - 0.15, z)];
const nearestOpp = () =>
  [PL.a, PL.b].reduce((m, o) =>
    Math.hypot(o.x - B.x, o.z - B.z) < Math.hypot(m.x - B.x, m.z - B.z) ? o : m,
  );

async function reach(p) {
  if (B.held === p) return;
  if (B.post) {
    const { x, z, dx, dz } = B.post,
      n = Math.hypot(dx, dz) || 1,
      c = { x: x + (dx / n) * 0.9, y: 0.55, z: z + (dz / n) * 0.9 };
    const to = clampSide(p, standFor(p, c)),
      ms = Math.max(350, Math.min(800, Math.hypot(to[0] - p.x, to[1] - p.z) * 320)),
      b0 = { x, y: 0.09, z };
    B.post = null;
    await Promise.all([walk(p, to, ms), tween(ms, (k) => setBall(arcPos(b0, c, 0.3, k)))]);
  } else {
    const to = clampSide(p, standFor(p, B)),
      d = Math.hypot(to[0] - p.x, to[1] - p.z);
    if (d > 0.05) await walk(p, to, Math.min(380, d * 260 + 120));
  }
}
async function flyTo(stop, { bounce, h = 1, ms = 1100 }) {
  const a = { x: B.x, y: B.y, z: B.z };
  B.post = null;
  if (bounce) {
    const bp = { x: bounce[0], y: 0.09, z: bounce[1] };
    h = overNet(a, bp, h);
    await tween(ms * 0.55, (k) => setBall(arcPos(a, bp, h, k)));
    ring(bp.x, bp.z);
    await tween(ms * 0.45 * 1.5, (k) => setBall(arcPos(bp, stop, 0.35, easeOut(k))));
  } else {
    h = overNet(a, stop, h);
    await tween(ms * 1.2, (k) => setBall(arcPos(a, stop, h, easeOut(k))));
  }
}

async function aiHit(st) {
  const p = st.by === 'near' ? nearestOpp() : PL[st.by];
  turnEl.hidden = true;
  camTo(REG.full, 500);
  await reach(p);
  B.held = null;
  const hard = (st.ms || 1100) <= 800 && (st.h ?? 1) <= 0.3;
  if (p.team !== 'us') CR.inc = { say: st.say, info: st.info, mod: !!st.mod };
  await swing(p);
  if (hard) impact(true, B);
  else {
    burst(B.x, B.z - B.y * HK);
    buzz(8);
  }
  addHit(p, CR);
  const stop = { x: st.stop[0], z: st.stop[1], y: st.stop[2] ?? 0.6 },
    ms = st.ms || 1100;
  if (!st.bounce && Math.abs(stop.z) < KL + 0.05) stop.z = Math.sign(stop.z) * (KL + 0.05);
  const runs = Object.entries(st.run || {}).map(([k, pos]) => walk(PL[k], pos, ms * 0.9));
  if (!st.run?.[p.key] && Math.abs(p.z) < KL + 0.15) runs.push(walk(p, outK(p, [p.x, p.z]), ms * 0.6));
  if (st.rcv) runs.push(walk(PL[st.rcv], clampSide(PL[st.rcv], standFor(PL[st.rcv], stop)), ms * 0.85));
  await flyTo(stop, st);
  await Promise.all(runs);
}

async function myFly(to, { h = 1, ms = 1100, via = null, y = 0.09 } = {}, rcv = null) {
  hideAim();
  B.held = null;
  const land = y < 0.2 || to.z > -KL,
    a = { x: B.x, y: B.y, z: B.z },
    b = { x: to.x, y: land ? 0.09 : y, z: land ? to.z : Math.min(to.z, -KL - 0.05) },
    dx = b.x - (via || a).x,
    dz = b.z - (via || a).z,
    n = Math.hypot(dx, dz) || 1,
    c = land ? { x: b.x + (dx / n) * 0.9, z: b.z + (dz / n) * 0.9 } : b,
    o =
      rcv ||
      [PL.a, PL.b].reduce((m, q) =>
        Math.hypot(q.x - c.x, q.z - c.z) < Math.hypot(m.x - c.x, m.z - c.z) ? q : m,
      ),
    [tx, tz] = outK(o, clampSide(o, standFor(o, c)));
  await Promise.all([
    tween(ms, (k) => setBall(arcPos(a, b, h, 1 - (1 - k) ** 1.7, via))),
    walk(o, [o.x + (tx - o.x) * 0.6, o.z + (tz - o.z) * 0.6], ms * 0.9),
  ]);
  if (land) {
    ring(b.x, b.z);
    B.post = { x: b.x, z: b.z, dx, dz };
  } else B.post = null;
}

const REPLY = {
  pop: { say: '내 공이 떠서 상대가 세게 내리쳤어요', info: ['빠르게 와요'], h: 0.12, sp: 0.6 },
  lob: {
    say: '상대가 로브를 쫓아가 겨우 넘겼어요',
    info: ['공이 높아요', '느리게 와요'],
    y: 1.7,
    h: 2.0,
    sp: 1.3,
  },
  jam: { say: '상대가 몸쪽 공을 겨우 막았어요', info: ['공이 떠요'], y: 1.4, h: 0.9, sp: 1.1 },
  drive: {
    say: '상대가 드라이브를 막아 낮게 떨궜어요',
    info: ['낮은 공', '한 번 튀어서 와요'],
    y: 0.35,
    h: 0.6,
    sp: 1.1,
    low: true,
  },
  slice: { say: '상대가 낮게 깔린 커트를 퍼 올렸어요', info: ['살짝 떠요'], y: 1.0, h: 1.0, sp: 1.15 },
  dink: {
    say: '상대도 딩크로 받았어요',
    info: ['낮은 공', '한 번 튀어서 와요'],
    y: 0.35,
    h: 0.9,
    sp: 1,
    low: true,
  },
  cutDink: {
    say: '상대가 커트 딩크를 겨우 퍼 올렸어요',
    info: ['네트 높이쯤 와요'],
    y: 0.8,
    h: 1.0,
    sp: 1.1,
  },
  slow: { say: '느린 공이라 상대가 기다렸다 세게 쳤어요', info: ['빠르게 와요'], y: 0.9, h: 0.2, sp: 0.75 },
  block: { say: '막은 공을 상대가 다시 공격했어요', info: ['몸쪽으로 와요'], y: 1.15, h: 0.15, sp: 1 },
  cutBlock: {
    say: '깎아 막은 공이 낮아서 상대가 띄워 넘겼어요',
    info: ['공이 떠요'],
    y: 1.05,
    h: 0.4,
    sp: 1.2,
  },
  counter: { say: '상대가 맞받아쳤어요', info: ['빠르게 와요'], y: 1.35, h: 0.1, sp: 0.85 },
  cutCounter: {
    say: '깎인 맞받기에 상대가 타이밍을 놓쳤어요',
    info: ['공이 떠요'],
    y: 1.55,
    h: 0.35,
    sp: 1.15,
  },
  counterBody: { say: '몸쪽 맞받기에 상대가 겨우 댔어요', info: ['공이 떠요'], y: 1.75, h: 0.5, sp: 1.25 },
};
function myKind(L) {
  const t = L.tags,
    hard = L.shot.startsWith('hard'),
    cut = L.shot.endsWith('spin');
  if (t.includes('pop')) return 'pop';
  if (L.hands)
    return L.hands === 'block'
      ? cut
        ? 'cutBlock'
        : 'block'
      : t.includes('body')
        ? 'counterBody'
        : cut
          ? 'cutCounter'
          : 'counter';
  if (t.includes('lob')) return 'lob';
  if (hard) return t.includes('body') || t.includes('feet') ? 'jam' : cut ? 'slice' : 'drive';
  return t.includes('kitchen') ? (cut ? 'cutDink' : 'dink') : 'slow';
}
function reply(st) {
  if (!CR.fresh || st.by === 'mate') return st;
  CR.fresh = false;
  if (st.fixed)
    return st.onDink && ['dink', 'cutDink'].includes(myKind(CR.last))
      ? { ...st, ...st.onDink, mod: true }
      : st;
  if (CR.hits <= 1) return st;
  const r = REPLY[myKind(CR.last)],
    [sx, sz, sy] = st.stop;
  const bounce = r.low ? st.bounce || [sx * 0.9, sz - 0.85] : r.sp < 1 ? undefined : st.bounce;
  return {
    ...st,
    say: r.say,
    info: r.info,
    stop: [sx, sz, r.y ?? sy],
    h: r.h,
    ms: Math.round((st.ms || 1100) * r.sp),
    bounce,
    mod: true,
  };
}

async function intro(R, ri) {
  CR = R;
  R.hits = 0;
  R.last = null;
  R.fresh = false;
  R.inc = null;
  phase = 'auto';
  resetSpeed();
  turnEl.hidden = true;
  subEl.hidden = qcard.hidden = true;
  hideBottom();
  hideAim();
  showBall(false);
  $('.hits', turnEl).innerHTML = '';
  setScore(R.call, R.serve);
  camTo(REG.full, 800);
  const { pos } = formation(R);
  for (const p of Object.values(PL)) {
    setAng(p, 0);
    p.g.classList.remove('on');
  }
  if (ri) await Promise.all(Object.values(PL).map((p) => walk(p, pos[p.key], 1000)));
  else {
    const pls = $('#pls', svg);
    pls.style.opacity = 0;
    await wait(260);
    for (const p of Object.values(PL)) {
      [p.x, p.z] = pos[p.key];
      place(p);
      stride(p, null);
    }
    pls.style.opacity = 1;
  }
  B.held = PL[R.server];
  showBall(true);
  await wait(700);
  resetSpeed();
}

async function runDecision(i) {
  cur = i;
  const dec = DEC[i];
  curDec = dec;
  resetSpeed();
  aim = null;
  setProg(i);
  phase = 'auto';
  hideBottom();
  hideAim();
  if (dec.kind === 'hands') await moveToVolleyPosition();
  const title = dec.cap;
  setTurn('me', {
    no: dec.kind === 'move' ? '자리 잡기' : shotName(CR.hits + 1),
    title,
    chips: [],
    mp: false,
  });
  const reg = () => (dec.kind === 'move' ? REG.move : aimReg());
  setHint(HINT[dec.kind]);
  turnEl.classList.add('mini');
  const cue = showPlayCue(title, i + 1, DEC.length);
  camTo(reg(), 450);
  if (await cue) await camTo(reg(), 0);
  const action = dec.kind === 'move' ? await doMove() :
    dec.kind === 'hands' ? await doHands(dec) : await doShot(dec);
  recordPlay(S, dec.question.id, { ...action, kind: dec.kind, comparison: dec.comparison }, { kitchen: KL, baseline: L2, halfWidth: W2 });
  phase = 'auto';
  hideBottom();
  qcard.hidden = true;
}
async function doShot(dec) {
  phase = 'aim';
  showZone(dec.kind);
  const action = await new Promise((r) => { onFire = r; });
  const { p, cut: c } = action;
  onFire = null;
  phase = 'auto';
  const shot = shotOf(p, c),
    opp = oppPos(),
    tags = classify(aim.x, aim.z, aim.body, dec, shot, opp);
  const atp = isATP(dec, aim, p),
    pop = !atp && isPop(dec, aim, p, c);
  if (pop) tags.push('pop');
  S.shots.push(shot);
  S.taps.push({ x: aim.x, z: aim.z });
  if (dec.kind !== 'serve') S.shotTags.push(tags);
  dec.last = CR.last = { shot, tags };
  CR.fresh = true;
  hideBottom();
  hideAim();
  await wait(120);
  if (dec.scene) await runTo(dec, p, atp);
  B.held = null;
  await follow(PL.me);
  impact(p >= 0.5, B);
  addHit(PL.me, CR);
  camTo(REG.full, 800);
  const to = pop ? popTo(aim, CR.hits) : aim,
    f = flight(dec, to, p, c, pop, tags, atp);
  await myFly(to, pop ? { ...f, y: to.y } : f, dec.kind === 'serve' ? PL[formation(CR).rcv] : null);
  if (atp) await toast('ATP!', '네트 기둥을 돌아 꽂았어요', 1000, 'good big');
  await wait(500);
  return { p, cut: c, x: aim.x, z: aim.z, tags };
}
function prepareHandsPad() {
  phase = 'hands';
  hideAim();
  showPad();
  shots.hidden = false;
  setHint(tut?.hint || HINT.hands);
  camTo(aimReg(), 350);
}
async function moveToVolleyPosition() {
  const me = PL.me, target = clampSide(me, standFor(me, B));
  // Feet stay outside the non-volley zone and close to its line.
  target[1] = Math.max(KL + 0.18, Math.min(KL + 0.65, target[1]));
  if (Math.hypot(target[0] - me.x, target[1] - me.z) > 0.03) await walk(me, target, 380);
}
async function playHandsContact(style) {
  const me = PL.me, { bounce, hit } = handsContactPlan(style, B, { kitchen: KL, baseline: L2 });
  B.held = null;
  if (bounce) {
    const start = { x: B.x, y: B.y, z: B.z };
    await tween(360, (k) => setBall(arcPos(start, bounce, 0, k)));
    ring(bounce.x, bounce.z);
    await Promise.all([
      walk(me, clampSide(me, standFor(me, hit)), 360),
      tween(360, (k) => setBall(arcPos(bounce, hit, 0.12, easeOut(k)))),
    ]);
  }
  await swing(me);
  impact(style === 'backhand', B);
}
async function doHands(dec) {
  prepareHandsPad();
  const action = await new Promise((r) => { onFire = r; });
  const { p, cut: c, handsStyle } = action,
    volley = handsStyle === 'tap',
    opponent = nearestOpp(),
    target = volley ? { x: opponent.x, z: -KL - 0.38, body: -1 } : handsTarget();
  onFire = null;
  phase = 'auto';
  hideBottom();
  hideAim();
  const opp = oppPos();
  const body = opp.some((o) => Math.hypot(target.x - o[0], target.z - o[1]) < 0.6);
  S.hands.push(handsStyle);
  const tags = body ? ['body'] : [];
  CR.last = { shot: shotOf(p, c), tags, hands: volley ? 'block' : 'counter' };
  CR.fresh = true;
  camTo(REG.full, 350);
  await playHandsContact(handsStyle);
  addHit(PL.me, CR);
  const f = flight(dec, target, p, c, false);
  // A soft volley reaches the opponent in the air for an immediate reply.
  await myFly(target, volley ? { ...f, y: 1.1 } : f, volley ? opponent : null);
  await wait(250);
  return { p, cut: c, handsStyle, x: target.x, z: target.z, tags };
}

function runSpot(dec, p, atp) {
  const lob = dec.scene === 'lob',
    over = lob && p >= 0.5;
  const [go, hy] = lob
    ? over
      ? [[0.75, 3.75], 2.3]
      : [[0.7, 6.1], 0.8]
    : atp
      ? [[3.95, 2.1], 0.35]
      : aim.x < 0
        ? [[3.25, 2.1], 0.4]
        : [[3.7, 2.45], 0.45];
  return { go, hit: { x: go[0] + padX(PL.me), y: hy, z: go[1] - 0.14 * PS } };
}
async function runTo(dec, p, atp) {
  const me = PL.me,
    a = { x: B.x, y: B.y, z: B.z },
    lob = dec.scene === 'lob',
    over = lob && p >= 0.5,
    { go, hit } = runSpot(dec, p, atp);
  camTo(dec.view, 600);
  if (lob && !over) {
    const bp = { x: 1.0, y: 0.09, z: 5.3 };
    await Promise.all([
      walk(me, go, 700),
      (async () => {
        await tween(650, (k) => setBall(arcPos(a, bp, 0.15, k)));
        ring(bp.x, bp.z);
        await tween(450, (k) => setBall(arcPos(bp, hit, 0.45, easeOut(k))));
      })(),
    ]);
  } else await Promise.all([walk(me, go, 520), tween(520, (k) => setBall(arcPos(a, hit, 0.1, k)))]);
}
async function doMove() {
  phase = 'move';
  showZone('move');
  const p = await new Promise((r) => { onAim = r; });
  onAim = null;
  phase = 'auto';
  hideBottom();
  hideAim();
  S.moves.push({ x: p.x, z: p.z });
  const me = PL.me,
    x0 = me.x,
    z0 = me.z;
  for (let s = 1; s <= 6; s++)
    footprint(x0 + ((p.x - x0) * s) / 6 + (s % 2 ? 0.08 : -0.08), z0 + ((p.z - z0) * s) / 6, s);
  buzz(10);

  await walk(me, [p.x, Math.max(KL + 0.15, p.z)], 650);
  return p;
}

async function finish(R) {
  phase = 'auto';
  hideBottom();
  hideAim();
  const lastC = R.last,
    strong =
      lastC?.tags &&
      lastC.shot.startsWith('hard') &&
      lastC.tags.some((t) => ['body', 'feet', 'gap', 'line'].includes(t));
  let why;
  if (!R.win && (strong || Math.random() < 0.3)) {
    const o = nearestOpp(),
      { x, z, dx, dz } = B.post || { x: B.x, z: B.z, dx: 0, dz: -1 },
      n = Math.hypot(dx, dz) || 1;
    turnEl.hidden = true;
    const a = { x: B.x, y: B.y, z: B.z },
      end = { x: x + (dx / n) * 2.6, y: 0.09, z: z + (dz / n) * 2.6 };
    B.post = null;
    await Promise.all([
      tween(700, (k) => setBall(arcPos(a, end, 0.35, k))),
      walk(
        o,
        outK(o, clampSide(o, [o.x + Math.sign(end.x - o.x) * 0.5, o.z + Math.sign(end.z - o.z) * 0.4])),
        450,
      ),
    ]);
    why = '위너!';
  } else if (R.win || Math.random() < 0.55) {
    await aiHit({ by: 'near', say: '받아 넘기려다…', stop: [B.x * 0.6, -0.12, 0.5], h: 0.25, ms: 650 });
    const a = { x: B.x, y: B.y, z: B.z };
    await tween(350, (k) => setBall(arcPos(a, { x: a.x, y: 0.09, z: -0.45 }, 0.05, k)));
    why = '상대 공이 네트에 걸렸어요!';
  } else {
    const ox = Math.max(-2.6, Math.min(2.6, B.x * 0.5));
    await aiHit({
      by: 'near',
      say: '세게 받아쳐요…',
      bounce: [ox, 7.4],
      stop: [ox * 1.1, 8.3, 0.1],
      h: 0.5,
      ms: 800,
    });
    why = '아웃! 공이 길었어요';
  }

  const [a, b, sv] = R.call,
    [next, line] =
      R.serve === 'me'
        ? [[[a + 1, b, sv], 'me'], `득점! 우리 ${a + 1} : ${b} 상대`]
        : [[[b, a, 1], 'me'], '사이드 아웃! 서브권을 가져왔어요'];
  S.rallies.push({ name: R.name, won: true });
  setScore(...next);
  buzz([30, 40, 30]);
  if (R.final) confetti();
  await toast(why, line, 1700, 'good big');
  showBall(false);
  for (const q of Object.values(PL)) q.g.classList.remove('on');
}

const TUT = { kind: 'shot' };
const TUT_STEPS = [
  {
    cut: false,
    hard: true,
    demo: 'drive',
    hint: '오른쪽 아래에서 왼쪽 위로 길게 밀어요. 강하게 드라이브!',
    done: ['좋아요!', '길게 밀면 강하게 쳐요'],
  },
  {
    cut: false,
    hard: false,
    demo: 'driveS',
    hint: '이번엔 같은 방향으로 짧게 밀어요. 약하게 드라이브!',
    done: ['좋아요!', '짧게 밀면 약하게 쳐요'],
  },
  {
    cut: true,
    hard: true,
    demo: 'cutL',
    hint: '오른쪽 위에서 왼쪽 아래로 길게 밀어요. 강하게 커트!',
    done: ['공이 휘었죠?', '커트는 옆으로 휘어서 가요'],
  },
  {
    cut: true,
    hard: false,
    demo: 'cut',
    hint: '같은 방향으로 짧게 밀어요. 약하게 커트!',
    done: ['좋아요!', '이제 빠른 공을 받아치는 방법도 연습해요'],
  },
];
async function tutorial() {
  curDec = TUT;
  cur = 0;
  hud.classList.add('tut');
  const me = PL.me,
    pos = { me: [1.3, 6.2], mate: [-1.3, 2.55], a: [-1.3, -6.7], b: [1.3, -2.45] };
  async function receiveServe() {
    for (const [k, p] of Object.entries(pos)) {
      [PL[k].x, PL[k].z] = p;
      setAng(PL[k], 0);
      place(PL[k]);
    }
    aim = null;
    phase = 'auto';
    hideBottom();
    hideAim();
    B.held = PL.a;
    showBall(true);
    setHint('상대의 서브가 들어와요');
    camTo(REG.full, 400);
    await swing(PL.a);
    B.held = null;
    await flyTo(padPt(me, 0.7), { bounce: [1.2, 5.0], h: 1.4, ms: 1000 });
  }
  async function receiveNetAttack() {
    await receiveServe();
    setHint('리턴을 넘기고 네트 앞으로 이동해요');
    camTo(REG.full, 400);
    await swing(me);
    await myFly({ x: -1.2, z: -4.4 }, { h: 1.1, ms: 850, y: 0.09 }, PL.a);
    // The return bounces before the opponent replies, then we approach the
    // non-volley line for the fast exchange.
    await reach(PL.a);
    await swing(PL.a);
    const ready = [1.15, KL + 0.3],
      contact = { x: ready[0] + padX(me), z: ready[1] - 0.14 * PS, y: 0.9 };
    await Promise.all([walk(me, ready, 650), flyTo(contact, { h: 0.18, ms: 800 })]);
  }
  for (const st of TUT_STEPS) {
    tut = { hint: st.hint, demo: st.demo };
    await receiveServe();
    phase = 'aim';
    showZone('shot');
    setHint('먼저 상대 코트를 탭해서 보낼 곳을 정해요');
    await camTo(aimReg(), 450);
    let r;
    for (;;) {
      r = await new Promise((res) => {
        onFire = res;
      });
      if (r.cut === st.cut && r.p >= 0.5 === st.hard) break;
      setHint(
        r.cut !== st.cut
          ? '방향이 반대예요. 다시 밀어 볼까요?'
          : st.hard
            ? '조금 더 길게 밀어요'
            : '조금 더 짧게 밀어요',
        true,
      );
      buzz([20, 30, 20]);
      showPad();
    }
    onFire = null;
    phase = 'auto';
    hideBottom();
    await follow(me);
    impact(r.p >= 0.5, B);
    const tags = classify(aim.x, aim.z, aim.body, TUT, shotOf(r.p, r.cut), oppPos());
    await myFly(aim, flight(TUT, aim, r.p, r.cut, false, tags, false));
    await toast(st.done[0], st.done[1], 1100, 'tutorial');
  }
  curDec = { kind: 'hands' };
  for (const st of [
    { style: 'tap', demo: 'handsTap', hint: '키친 밖에서 가운데를 탭해 발리해요', done: '좋아요! 공이 뜬 채로 발리했어요' },
    { style: 'backhand', demo: 'handsUp', hint: '아래 끝에서 위 끝까지 밀어 바운드 후 백핸드!', done: '좋아요! 바운드 후 강하게 쳤어요' },
  ]) {
    tut = { hint: st.hint, demo: st.demo };
    await receiveNetAttack();
    await moveToVolleyPosition();
    prepareHandsPad();
    let action;
    for (;;) {
      action = await new Promise((resolve) => { onFire = resolve; });
      if (action.handsStyle === st.style) break;
      setHint(st.hint, true);
      showPad();
      buzz([20, 30, 20]);
    }
    onFire = null;
    phase = 'auto';
    hideBottom();
    const target = handsTarget();
    camTo(REG.full, 350);
    await playHandsContact(action.handsStyle);
    await myFly(target, flight(curDec, target, action.p, false, false, [], false));
    await toast(st.done, st.style === 'backhand' ? '준비 끝! 이제 경기를 시작해요' : '이번에는 백핸드를 연습해요', 1100, 'tutorial');
  }
  tut = null;
  hideAim();
  showBall(false);
  hud.classList.remove('tut');
}

async function playGame(withTut) {
  $('#start').hidden = true;
  hud.hidden = false;
  await attractRun;
  showBall(false);
  if (withTut) await tutorial();
  for (let ri = 0; ri < RALLIES.length; ri++) {
    const R = RALLIES[ri];
    await intro(R, ri);
    for (const st of R.steps) await (typeof st === 'number' ? runDecision(st) : aiHit(reply(st)));
    await finish(R);
  }
  phase = null;
  turnEl.hidden = subEl.hidden = true;
  setProg(DEC.length);
  hud.hidden = true;
  const analysis = $('#analysis');
  analysis.hidden = false;
  await sleep(1200);
  // A result selected through F9 during the transition takes precedence.
  if (analysis.hidden) return;
  analysis.hidden = true;
  showResult();
}

let attract = true;
const attractRun = (async () => {
  const pos = { me: [1.3, 2.55], mate: [-1.3, 2.55], a: [-1.3, -2.45], b: [1.3, -2.45] };
  for (const [k, p] of Object.entries(pos)) {
    PL[k].x = p[0];
    PL[k].z = p[1];
    place(PL[k]);
  }
  B.held = PL.mate;
  showBall(true);
  const order = ['mate', 'a', 'me', 'b'];
  for (let i = 0; attract; i++) {
    const by = PL[order[i % 4]],
      to = PL[order[(i + 1) % 4]],
      stop = { ...padPt(to, 0.4) };
    B.held = null;
    await swing(by);
    await flyTo(stop, { bounce: [stop.x * 0.8, stop.z * 0.5], h: 0.9, ms: 1300 });
  }
})();

$('#go').onclick = async () => {
  const s = $('#start .sheet');
  s.classList.add('out');
  await sleep(230);
  s.hidden = true;
  $('#ask').hidden = false;
};
const begin = async (withTut) => {
  attract = false;
  $('#ask').classList.add('out');
  await sleep(230);
  playGame(withTut);
};
$('#tutGo').onclick = () => begin(true);
$('#tutSkip').onclick = () => begin(false);

function badMark(p) {
  showMark(p.x, p.z, 'bad', false);
  const s = $('.s', markEl),
    id = markId;
  tween(320, (k) => {
    if (id === markId)
      s.setAttribute('transform', `translate(${(Math.sin(k * Math.PI * 6) * 0.1 * (1 - k)).toFixed(3)} 0)`);
  }).then(() => {
    if (id !== markId) return;
    if (aim) {
      showMark(aim.x, aim.z, phase === 'move' ? 'move' : 'aim', false);
      if (phase === 'aim') showPad();
    } else hideAim();
  });
}
