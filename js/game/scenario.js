import { PL } from './court.js';
import { $ } from '../util.js';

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
      { by: 'near', say: '받아 넘긴 공이 살짝 떠요', stop: [1.5, 2.2, 0.95], h: 0.7, ms: 950, rcv: 'me' },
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

export const DEC = [
  {
    r: 0,
    kind: 'shot',
    cap: '상대 서브, 어디로 리턴할까요?',
    info: ['한 번 튄 뒤 쳐요(투 바운스)', '상대 둘 다 베이스라인'],
  },
  {
    r: 0,
    kind: 'move',
    cap: '리턴하고 어디에 설까요?',
    info: ['파트너는 키친 라인', '리턴 팀은 바로 올라가도 돼요'],
  },
  {
    r: 0,
    kind: 'shot',
    cap: '내 앞으로 온 딩크, 어디로 보낼까요?',
    info: ['네 명 모두 키친 라인'],
  },
  {
    r: 0,
    kind: 'shot',
    cap: '스피드업할까요, 또 딩크할까요?',
    info: ['상대는 키친 라인'],
    ball: ['공이 살짝 떠요'],
  },
  {
    r: 0,
    kind: 'hands',
    cap: '몸쪽으로 빠르게 온 공, 어떻게 받을까요?',
    info: ['약하게 = 막기 · 리셋', '강하게 = 맞받아치기 · 몸쪽을 노려요'],
  },
  { r: 0, kind: 'hands', cap: '더 빨라진 공, 이번엔 어떻게 받을까요?', info: ['손싸움 2번째'] },
  { r: 0, kind: 'hands', cap: '마지막 한 번, 어떻게 받을까요?', info: ['손싸움 3번째'] },
  {
    r: 1,
    kind: 'serve',
    cap: '내 서브, 어디로 넣을까요?',
    info: ['키친 너머 대각선 칸에 넣어야 인', '상대 리턴 선수: 베이스라인', '언더핸드로 허리 아래에서 쳐요'],
  },
  {
    r: 1,
    kind: 'shot',
    cap: '깊게 온 리턴, 어디로 보낼까요?',
    info: ['한 번 튄 뒤 쳐요(투 바운스)', '상대 둘 다 키친 라인'],
  },
  {
    r: 1,
    kind: 'move',
    cap: '이제 어디에 설까요?',
    info: ['앞 · 뒤'],
  },
  {
    r: 1,
    kind: 'shot',
    scene: 'lob',
    cap: '머리 위로 넘어가는 로브, 어떻게 받을까요?',
    info: ['강하게 = 뒤로 뛰어 오버헤드', '약하게 = 튀긴 뒤 허리 높이에서', '상대: 키친 라인'],
    view: [-3.5, -7.8, 3.5, 6.9],
  },
  {
    r: 1,
    kind: 'move',
    cap: '이번엔 어디에 설까요?',
    info: ['앞 · 뒤'],
  },
  {
    r: 1,
    kind: 'shot',
    scene: 'wide',
    cap: '사이드라인 밖으로 빠지는 공, 어디로 칠까요?',
    info: ['같은 쪽으로 강하게 = 기둥 돌려 치기(ATP)', '상대: 키친 라인'],
    view: [-3.4, -7.7, 4.8, 3.4],
  },
  {
    r: 1,
    kind: 'shot',
    mult: 1.5,
    cap: '높게 뜬 공, 어디로 끝낼까요?',
    info: ['상대 둘 다 키친 라인', '점수 1.5배'],
  },
];
export const HINT = {
  serve: '대각선 서비스 칸을 탭해요',
  shot: '상대 코트를 탭해요',
  hands: '상대 코트를 탭해요',
  move: '앞이나 뒤, 설 곳을 탭해요',
};
// 추가 장면도 기존 코트 이동과 타구 조작을 그대로 사용한다.
const extra = [
  { kind: 'move', axis: 'position', cap: '파트너가 앞을 지켜요. 다음 공은 어디서 준비할까요?' },
  { kind: 'move', axis: 'position', cap: '짧은 공을 처리했어요. 다음 위치를 정해요' },
  { kind: 'move', axis: 'position', cap: '상대가 받아 넘겨요. 앞과 뒤 중 어디를 지킬까요?' },
  { kind: 'shot', axis: 'style', cap: '다시 온 공, 직선과 커트 중 어떻게 보낼까요?' },
  { kind: 'shot', axis: 'style', cap: '상대가 기다려요. 이번 공은 어떻게 칠까요?' },
  { kind: 'shot', axis: 'style', cap: '랠리가 이어져요. 어떤 구질로 보낼까요?' },
  { kind: 'shot', axis: 'strategy', cap: '공이 조금 떠요. 공격할까요, 이어 갈까요?' },
  { kind: 'shot', axis: 'strategy', cap: '상대가 버티고 있어요. 어떻게 기회를 만들까요?' },
  { kind: 'hands', axis: 'response', cap: '빠른 공! 막을까요, 맞받을까요?' },
  { kind: 'hands', axis: 'response', cap: '다시 빠른 공! 어떻게 대응할까요?' },
];
const axisForOriginal = ['style','position','style','strategy','response','response','response','style','strategy','position','strategy','position','style','strategy'];
DEC.forEach((d, i) => { d.axis = axisForOriginal[i]; });
extra.forEach((d) => DEC.push({ r: 1, info: [], ...d }));
const incoming = (hands) => ({ by: 'near', say: hands ? '빠른 공이 와요!' : '상대가 다시 받아 넘겨요', stop: [1.3, 2.3, hands ? 1.2 : 0.75], h: hands ? 0.15 : 0.9, ms: hands ? 650 : 1050, rcv: 'me' });
const inserted = [];
extra.forEach((d, i) => {
  if (d.kind !== 'move') inserted.push(incoming(d.kind === 'hands'));
  inserted.push(14 + i);
});
// 마지막 결정타 직전에 추가 장면을 넣는다.
RALLIES[1].steps.splice(RALLIES[1].steps.length - 1, 0, ...inserted);
const lastDecision = DEC.splice(13, 1)[0];
DEC.push(lastDecision);
for (const rally of RALLIES) rally.steps = rally.steps.map((step) => typeof step !== 'number' ? step : step === 13 ? 23 : step > 13 ? step - 1 : step);
$('#prog').innerHTML = DEC.map((d, i) => `<i class="${i && d.r !== DEC[i - 1].r ? 'gap' : ''}"></i>`).join(
  '',
);
