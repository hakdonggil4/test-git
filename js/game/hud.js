import { COLOR, INI, NAME, PL, midEl, zoneEl } from './court.js';
import { $, $$, REDUCE, wait } from '../util.js';

export const turnEl = $('#turn'),
  hint = $('#hint'),
  shots = $('#shots'),
  powsEl = $('#pows'),
  toastEl = $('#toast');
export function setHint(t, warn) {
  // Keep tutorial guidance and actionable errors, but don't cover the court
  // with the ordinary gesture description while the control box is open.
  hint.hidden = !t || (!shots.hidden && !$('#hud').classList.contains('tut') && !warn);
  hint.textContent = t || '';
  hint.classList.remove('warn');
  if (warn) {
    void hint.offsetWidth;
    hint.classList.add('warn');
  }
}
export function hideBottom() {
  zoneEl.style.display = midEl.style.display = 'none';
  shots.hidden = true;
  setHint('');
}
let toastId = 0;
export async function toast(main, sub, ms = 1000, tone = '') {
  const id = ++toastId;
  toastEl.className = tone;
  toastEl.innerHTML = `<div class="pill glass"><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  toastEl.hidden = false;
  await wait(ms);
  if (id !== toastId) return;
  toastEl.classList.add('out');
  await wait(260);
  if (id === toastId) toastEl.hidden = true;
}

export const qcard = $('#qcard'),
  subEl = $('#sub'),
  qintro = $('#qintro');

function fitQuestionCard() {
  if (qcard.hidden) return;
  const question = $('.cue-question', qcard);
  if (!question?.firstChild) return;
  // Measure at the available width first, then remove the unused space left
  // beside the longest rendered line without changing where it wraps.
  qcard.style.width = '';
  const range = document.createRange();
  range.selectNodeContents(question);
  const lines = [...range.getClientRects()];
  if (!lines.length) return;
  const unused = question.getBoundingClientRect().width - Math.max(...lines.map((line) => line.width));
  if (unused > 1) qcard.style.width = `${Math.ceil(qcard.getBoundingClientRect().width - unused + 1)}px`;
}
addEventListener('resize', fitQuestionCard);
document.fonts?.addEventListener('loadingdone', fitQuestionCard);

export function showPlayCue(title, current, total) {
  const cardNumber = document.createElement('span');
  cardNumber.className = 'cue-number';
  cardNumber.textContent = `${current} / ${total}`;
  const cardQuestion = document.createElement('span');
  cardQuestion.className = 'cue-question';
  cardQuestion.textContent = title;
  qcard.replaceChildren(cardNumber, cardQuestion);
  qcard.hidden = false;
  fitQuestionCard();

  const panel = document.createElement('div');
  panel.className = 'cue-panel';
  const number = document.createElement('div');
  number.className = 'cue-number';
  number.textContent = `상황 ${current} / ${total}`;
  const question = document.createElement('p');
  question.className = 'cue-question';
  question.textContent = title;
  const countdown = document.createElement('button');
  countdown.type = 'button';
  countdown.className = 'cue-countdown';
  countdown.setAttribute('aria-label', '화면을 두 번 눌러 바로 플레이');
  countdown.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="cue-ring-track" cx="32" cy="32" r="28"/><circle class="cue-ring-progress" cx="32" cy="32" r="28" pathLength="100"/></svg><span class="cue-count" aria-hidden="true">3</span>`;
  const hint = document.createElement('span');
  hint.className = 'cue-hint';
  hint.textContent = '화면을 두 번 눌러 바로 시작';
  panel.append(number, question, countdown, hint);
  qintro.replaceChildren(panel);
  qintro.classList.remove('exit');
  qintro.hidden = false;
  subEl.hidden = true;
  const count = $('.cue-count', countdown);
  return new Promise((resolve) => {
    let armed = false, closing = false;
    const timers = [
      setTimeout(() => { if (!armed) count.textContent = '2'; }, 1000),
      setTimeout(() => { if (!armed) count.textContent = '1'; }, 2000),
    ];
    const handleClick = () => {
      if (armed) return finish(true);
      armed = true;
      count.textContent = '→';
      countdown.setAttribute('aria-label', '화면을 한 번 더 눌러 바로 플레이');
      hint.textContent = '화면을 한 번 더 누르면 시작';
    };
    const finish = (skipped) => {
      if (closing) return;
      closing = true;
      timers.forEach(clearTimeout);
      qintro.removeEventListener('click', handleClick);
      countdown.disabled = true;
      qintro.classList.add('exit');
      setTimeout(() => {
        qintro.hidden = true;
        resolve(skipped);
      }, 200);
    };
    timers.push(setTimeout(() => finish(false), 3000));
    qintro.addEventListener('click', handleClick);
  });
}

function showSub(key, text) {
  subEl.innerHTML = `<i style="background:${COLOR[key]}"></i><b>${NAME[key]}</b><span>${text}</span>`;
  subEl.hidden = false;
  subEl.style.animation = 'none';
  void subEl.offsetWidth;
  subEl.style.animation = '';
}
export const shotName = (n) => (n === 1 ? '서브' : n === 2 ? '리턴' : `${n}구째`);

export function setTurn(key, { no = '', title = '', chips = [], mp = false } = {}) {
  turnEl.hidden = false;
  turnEl.dataset.who = key;
  turnEl.classList.toggle('mini', !chips.length);
  turnEl.classList.toggle('mp', mp);
  $('.av span', turnEl).textContent = INI[key];
  $('.who', turnEl).textContent = key === 'me' ? '내 차례' : `${NAME[key]} 차례`;
  $('.no', turnEl).textContent = no;
  $('h3', turnEl).textContent = title;
  $('.chips', turnEl).innerHTML = chips.map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
  turnEl.classList.remove('swap');
  void turnEl.offsetWidth;
  turnEl.classList.add('swap');
  for (const p of Object.values(PL)) p.g.classList.toggle('on', p.key === key);
  if (title && !chips.length) showSub(key, title);
}
export function addHit(p, rally) {
  rally.hits++;
  const h = $('.hits', turnEl);
  h.insertAdjacentHTML('beforeend', `<i style="background:${COLOR[p.key]}"></i>`);
  while (h.children.length > 12) h.firstElementChild.remove();
}
function roll(e, v) {
  const old = e.dataset.v;
  e.dataset.v = String(v);
  if (old === undefined || old === String(v) || REDUCE) {
    e.textContent = v;
    return;
  }
  e.innerHTML = `<span class="o">${old}</span><span class="n">${v}</span>`;
}
export function setScore(call, serve) {
  const [a, b, sv] = call,
    us = serve === 'me' ? a : b,
    them = serve === 'me' ? b : a;
  roll($('#scUs'), us);
  roll($('#scThem'), them);
  $('.team.us').classList.toggle('serving', serve === 'me');
  $('.team.them').classList.toggle('serving', serve !== 'me');
  $('#callTxt').textContent = `콜 ${call.join('-')}`;
  $('#srvTxt').textContent = `${serve === 'me' ? '우리' : '상대'} 서브 · ${sv}번 서버`;
}
export function setProg(i) {
  $$('#prog i').forEach((e, j) => {
    e.classList.toggle('done', j < i);
    e.classList.toggle('cur', j === i);
  });
}
