// One visible, playable question per original topic. The response is the
// player's actual court action; no answer buttons or questionnaire are shown.
export const MOMENTS = {
  1: '리턴 후, 어디서 준비할까요?',
  2: '파트너와 어디를 나눠 지킬까요?',
  3: '파트너 뒤를 어디서 지킬까요?',
  4: '파트너 다음, 어디서 압박할까요?',
  5: '파트너가 전진! 어디로 갈까요?',
  6: '높은 공을 넘긴 뒤, 어디로 갈까요?',
  7: '깊은 서브! 어디로 리턴할까요?',
  8: '짧은 딩크! 어디로 보낼까요?',
  9: '깊은 공! 어떻게 받아칠까요?',
  10: '깊은 리턴! 어디로 보낼까요?',
  11: '사이드로 빠진 공! 어떻게 살릴까요?',
  12: '내 서브! 어디로 보낼까요?',
  13: '뜬 공! 어떻게 넘길까요?',
  14: '낮은 딩크! 어떻게 이어갈까요?',
  15: '높이 뜬 공! 어떻게 칠까요?',
  16: '상대의 리턴! 어떻게 칠까요?',
  17: '머리 위 로브! 어떻게 받을까요?',
  18: '높이 온 공! 어떻게 마무리할까요?',
  19: '몸쪽 공격! 어떻게 받아칠까요?',
  20: '네트 앞 빠른 공! 어떻게 받을까요?',
  21: '맞받아친 공! 어떻게 대응할까요?',
  22: '연속 공격! 어떻게 받아칠까요?',
  23: '네트 앞 강타! 어떻게 받을까요?',
  24: '마지막 반격! 어떻게 받을까요?',
};

// Groups correspond to the original rally's playable moments; each original
// topic appears once while the added actions receive their own exchange.
export const MATCH_SCHEDULE = [
  [7, 9], [1], [8], [13, 5, 14], [19, 20], [21, 23], [22],
  [12], [10, 16], [2], [17, 4, 15], [6], [11, 3], [18, 24],
];
