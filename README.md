# PBTI — 피클볼 패들 유형 테스트

코트에서 14번 공을 치면, 고른 샷으로 32유형 중 내 유형과 어울리는 패들을 알려 줘요.

https://hakdonggil4.github.io/test-git/

## 구조

```
index.html
css/
  base.css      토큰 · 공통 컴포넌트 · 화면
  game.css      코트 · HUD · 샷 입력
  result.css    리포트 · 결과 · 미리 보기
js/
  main.js       진입점
  util.js       DOM · 트윈 · 진동
  data/         32유형 · 패들, 닮은 동물
  game/         코트 렌더링, 효과, HUD, 경기 대본, 판정 · 점수, 경기 진행
  result/       리포트, 결과 화면, 저장 이미지, F9 미리 보기
assets/         동물 · 패들 이미지, 파비콘
```

## 로컬 실행

ES 모듈을 쓰기 때문에 파일을 직접 열지 말고 로컬 서버로 열어요.

```
npx serve .
```

`?debug`를 붙이면 판정 경계가 코트에 표시돼요.
