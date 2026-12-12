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
// Three fast exchanges are separated by other decisions. The partner sends a
// playable ball to an opponent waiting outside the kitchen before each attack.
const netExchange = (x = 1.3) => [
  { by: 'near', say: '상대가 파트너에게 넘겨요', bounce: [-1.0, 1.3], stop: [-1.0, 2.25, 0.5], h: 0.9, ms: 850, rcv: 'mate' },
  { by: 'mate', say: '파트너가 네트 앞으로 보내요', stop: [x, -2.5, 1.15], h: 0.5, ms: 850, run: { a: [-1.35, -2.45], b: [1.35, -2.45] } },
  { by: 'near', fixed: true, say: '상대가 네트 앞에서 공격해요!', stop: [x, 2.45, 1.05], h: 0.12, ms: 650, rcv: 'me' },
];
export const RALLIES = [
  {
    name: '상대 서브 — 내 리턴', serve: 'them', server: 'a', call: [0, 0, 2], win: true,
    steps: [
      SV('a', 1.2, 5.0, 'me'),
      0, 1,
      { by: 'near', fixed: true, say: '상대가 짧은 딩크를 보내요', bounce: [1.0, 1.3], stop: [1.2, 2.35, 0.4], h: 0.9, ms: 1050, rcv: 'me', run: { a: [-1.35, -2.45], b: [1.35, -2.45] } },
      2,
      ...netExchange(),
      3,
      { by: 'near', fixed: true, say: '상대가 공을 높이 띄웠어요', stop: [1.2, 2.5, 1.45], h: 1.0, ms: 1000, rcv: 'me' },
      4, 5,
    ],
  },
  {
    name: '우리 서브 — 내 플레이', serve: 'me', server: 'me', call: [0, 0, 1], final: true,
    steps: [
      SV('me', -1.2, -5.0, 'a'),
      { by: 'a', fixed: true, say: '상대가 깊게 리턴해요', bounce: [1.1, 5.6], stop: [1.3, 6.4, 0.65], h: 1.1, ms: 1200, rcv: 'me', run: { a: [-1.35, -2.45] } },
      6, 7,
      { by: 'near', fixed: true, say: '상대가 머리 위로 로브를 올려요', stop: [1.1, 3.4, 3.6], h: 1.6, ms: 1300 },
      8,
      ...netExchange(1.4),
      9,
      { by: 'near', fixed: true, say: '상대가 사이드로 낮게 보내요', bounce: [2.5, 1.0], stop: [3.75, 1.9, 0.45], h: 0.9, ms: 1300, rcv: 'me' },
      10,
      ...netExchange(1.2),
      11,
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

// Each pair in a comparison group presents a broadly similar incoming ball.
const GAME_DECISIONS = [
  { r: 0, kind: 'shot', comparison: 'deep' },
  { r: 0, kind: 'move' },
  { r: 0, kind: 'shot', comparison: 'low' },
  { r: 0, kind: 'hands' },
  { r: 0, kind: 'shot', comparison: 'high' },
  { r: 0, kind: 'move' },
  { r: 1, kind: 'shot', comparison: 'deep' },
  { r: 1, kind: 'move' },
  { r: 1, kind: 'shot', comparison: 'high', scene: 'lob', view: [-3.5, -7.8, 3.5, 6.9] },
  { r: 1, kind: 'hands' },
  { r: 1, kind: 'shot', comparison: 'low', scene: 'wide', view: [-3.4, -7.7, 4.8, 3.4] },
  { r: 1, kind: 'hands' },
];
export const DEC = GAME_DECISIONS.map((base, index) => {
  const id = MATCH_SCHEDULE[index];
  return { ...base, question: QUESTIONS[id - 1], cap: MOMENTS[id], info: [] };
});

export const HINT = {
  serve: '대각선 서비스 칸을 탭해요',
  shot: '상대 코트를 탭해요',
  hands: '네트 앞 발리 또는 바운드 백핸드',
  move: '앞이나 뒤, 설 곳을 탭해요',
};
$('#prog').innerHTML = DEC.map((d, i) => `<i class="${i && d.r !== DEC[i - 1].r ? 'gap' : ''}"></i>`).join(
  '',
);
