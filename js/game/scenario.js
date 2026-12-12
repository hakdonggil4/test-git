import { PL } from './court.js';
import { $ } from '../util.js';
import { QUESTIONS } from '../data/questions.js';
import { MATCH_SCHEDULE, MOMENTS } from '../data/moments.js';

const SV = (by, bx, bz, rcv) => ({
  by,
  say: '서브 — 대각선으로',
  bounce: [bx, bz],
  stop: [bx * 1.12, bz + Math.sign(bz) * 1.3, 0.6],
  h: 1.4,
  ms: 1300,
  rcv,
});
export const RALLIES = [
  {
    name: '상대 서브 — 내 리턴',
    serve: 'them',
    server: 'a',
    call: [0, 0, 2],
    win: true,
    steps: [
      SV('a', 1.2, 5.0, 'me'),
      0,
      1,
      {
        by: 'near',
        say: '3구째 드롭 — 키친에 떨구고 올라와요',
        bounce: [-0.9, 1.3],
        stop: [-1.0, 2.1, 0.4],
        h: 1.3,
        ms: 1500,
        rcv: 'mate',
        run: { a: [-1.35, -2.45], b: [1.35, -2.45] },
      },
      { by: 'mate', say: '딩크', bounce: [1.0, -1.25], stop: [1.1, -2.1, 0.35], h: 0.9, ms: 1050, rcv: 'b' },
      {
        by: 'b',
        say: '딩크 — 내 앞으로',
        bounce: [1.0, 1.3],
        stop: [1.3, 2.1, 0.3],
        h: 0.9,
        ms: 1100,
        rcv: 'me',
      },
      2,
      { by: 'near', fixed: true, say: '받아 넘긴 공이 살짝 떠요', stop: [1.5, 2.2, 0.95], h: 0.7, ms: 950, rcv: 'me' },
      3,
      {
        by: 'near',
        fixed: true,
        say: '스피드업 — 내 몸쪽으로!',
        stop: [1.45, 2.25, 1.25],
        h: 0.15,
        ms: 600,
        rcv: 'me',
        onDink: {
          say: '상대가 낮은 딩크를 무리하게 감아 올렸어요',
          info: ['조금 느리게 와요'],
          stop: [1.45, 2.25, 1.35],
          h: 0.45,
          ms: 800,
        },
      },
      4,
      { by: 'near', say: '맞받아쳐요!', stop: [1.45, 2.25, 1.4], h: 0.1, ms: 520, rcv: 'me' },
      5,
      { by: 'near', say: '한 번 더!', stop: [1.45, 2.25, 1.2], h: 0.12, ms: 480, rcv: 'me' },
      6,
    ],
  },
  {
    name: '우리 서브 — 내 서브',
    serve: 'me',
    server: 'me',
    call: [0, 0, 1],
    final: true,
    steps: [
      7,
      {
        by: 'a',
        say: '리턴 — 깊게 보내고 키친으로 달려와요',
        bounce: [1.1, 5.6],
        stop: [1.45, 6.5, 0.65],
        h: 1.1,
        ms: 1250,
        rcv: 'me',
        run: { a: [-1.35, -2.45] },
      },
      8,
      9,
      {
        by: 'near',
        say: '딩크 — 파트너 쪽으로',
        bounce: [-1.0, 1.25],
        stop: [-1.05, 2.1, 0.35],
        h: 0.9,
        ms: 1150,
        rcv: 'mate',
        run: { me: [1.2, 2.5] },
      },
      {
        by: 'mate',
        say: '딩크',
        bounce: [-1.0, -1.25],
        stop: [-1.0, -2.1, 0.35],
        h: 0.9,
        ms: 1050,
        rcv: 'a',
      },
      { by: 'a', say: '로브 — 내 머리 위로!', stop: [1.1, 3.4, 3.6], h: 1.6, ms: 1300 },
      10,
      11,
      {
        by: 'near',
        say: '받아 넘겨요 — 다시 딩크 싸움',
        bounce: [-1.0, 1.25],
        stop: [-1.05, 2.1, 0.35],
        h: 1.0,
        ms: 1250,
        rcv: 'mate',
      },
      { by: 'mate', say: '딩크', bounce: [-1.0, -1.2], stop: [-1.0, -2.1, 0.4], h: 0.9, ms: 1050, rcv: 'a' },
      {
        by: 'a',
        say: '크로스 딩크 — 사이드라인 밖으로 빠져요!',
        bounce: [2.5, 1.0],
        stop: [3.75, 1.9, 0.45],
        h: 0.9,
        ms: 1300,
        rcv: 'me',
      },
      12,
      {
        by: 'near',
        fixed: true,
        say: '겨우 걷어 올린 공이 높게 떴어요!',
        stop: [1.25, 2.9, 1.7],
        h: 1.2,
        ms: 1250,
        rcv: 'me',
      },
      13,
    ],
  },
];

export function formation(R) {
  const [a, b] = R.call,
    us = R.serve === 'me' ? a : b,
    them = R.serve === 'me' ? b : a;
  const side = { me: us % 2 ? -1 : 1, a: them % 2 ? 1 : -1 };
  side.mate = -side.me;
  side.b = -side.a;
  const srv = R.server,
    team = PL[srv].team;
  const rcv = Object.keys(side).find((k) => PL[k].team !== team && side[k] === -side[srv]);
  const pos = {};
  for (const k in side)
    pos[k] = [
      side[k] * 1.35,
      (PL[k].team === 'us' ? 1 : -1) * (PL[k].team !== team && k !== rcv ? 2.45 : k === srv ? 7.05 : 6.9),
    ];
  return { pos, rcv, side };
}

const GAME_DECISIONS = [
  { r: 0, kind: 'shot' },
  { r: 0, kind: 'move' },
  { r: 0, kind: 'shot' },
  { r: 0, kind: 'shot' },
  { r: 0, kind: 'hands' },
  { r: 0, kind: 'hands' },
  { r: 0, kind: 'hands' },
  { r: 1, kind: 'serve' },
  { r: 1, kind: 'shot' },
  { r: 1, kind: 'move' },
  { r: 1, kind: 'shot', scene: 'lob', view: [-3.5, -7.8, 3.5, 6.9] },
  { r: 1, kind: 'move' },
  { r: 1, kind: 'shot', scene: 'wide', view: [-3.4, -7.7, 4.8, 3.4] },
  { r: 1, kind: 'shot' },
];

// Added moments use different incoming balls so the questions correspond to
// an actual situation on court, including genuinely fast hands exchanges.
const ADDED_RETURNS = {
  9: { say: '상대가 깊게 리턴해요', bounce: [1.0, 5.0], stop: [1.2, 6.0, 0.65], h: 1.1, ms: 1150 },
  14: { say: '낮은 딩크로 다시 받아요', bounce: [1.0, 1.3], stop: [1.2, 2.35, 0.4], h: 0.9, ms: 1050 },
  15: { say: '상대가 공을 높게 띄웠어요', stop: [1.2, 2.5, 1.45], h: 1.0, ms: 1000 },
  16: { say: '상대가 깊게 받아 넘겨요', bounce: [1.0, 2.4], stop: [1.2, 3.2, 0.5], h: 1.0, ms: 1100 },
  20: { say: '상대가 방향을 바꿔 공격해요!', stop: [1.45, 2.35, 1.2], h: 0.12, ms: 600 },
  23: { say: '더 빠른 공이 와요!', stop: [1.5, 2.3, 1.25], h: 0.1, ms: 520 },
  24: { say: '상대가 마지막 반격을 해요!', stop: [1.3, 2.35, 1.2], h: 0.1, ms: 550 },
};

// Each original topic becomes a visible question and a direct court action.
export const DEC = [];
for (const rally of RALLIES) {
  rally.steps = rally.steps.flatMap((step) => {
    if (typeof step !== 'number') return [step];
    return MATCH_SCHEDULE[step].flatMap((id, index) => {
      const base = GAME_DECISIONS[step];
      const question = QUESTIONS[id - 1];
      const kind = index === 0 ? base.kind : question.axis === 'nb' ? 'move' : question.axis === 'sq' ? 'hands' : 'shot';
      const decision = { ...(index === 0 ? base : { r: base.r }), kind, question, cap: MOMENTS[id], info: [] };
      DEC.push(decision);
      const decisionIndex = DEC.length - 1;
      if (index === 0) return [decisionIndex];
      // Give each added choice a new live exchange rather than asking twice
      // while the same ball is frozen. Position choices follow a partner hit.
      const toMate = { by: 'near', say: '상대가 파트너에게 보내요', bounce: [-1.0, 1.3], stop: [-1.0, 2.3, 0.5], h: 1, ms: 950, rcv: 'mate' };
      const fromMate = { by: 'mate', say: '파트너가 다시 넘겨요', bounce: [-1.0, -1.3], stop: [-1.0, -2.4, 0.5], h: 1, ms: 950, rcv: 'a', run: id === 5 ? { mate: [-1.2, 2.45] } : undefined };
      const toMe = { by: 'near', rcv: 'me', fixed: true, ...ADDED_RETURNS[id] };
      return kind === 'move' ? [toMate, fromMate, decisionIndex] : [toMe, decisionIndex];
    });
  });
}
export const HINT = {
  serve: '대각선 서비스 칸을 탭해요',
  shot: '상대 코트를 탭해요',
  hands: '네트 앞 발리 또는 바운드 백핸드',
  move: '앞이나 뒤, 설 곳을 탭해요',
};
$('#prog').innerHTML = DEC.map((d, i) => `<i class="${i && d.r !== DEC[i - 1].r ? 'gap' : ''}"></i>`).join(
  '',
);
