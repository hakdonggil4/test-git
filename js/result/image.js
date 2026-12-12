import { AX, RESULT } from './view.js';
import { $, app, sleep } from '../util.js';

function card(withPic) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d'),
    F = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const bg = g.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#1c1c1c');
  bg.addColorStop(0.55, '#0d0d0d');
  bg.addColorStop(1, '#000');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = 'rgba(255,255,255,.08)';
  g.beginPath();
  g.roundRect(70, 90, 940, 1150, 56);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.2)';
  g.lineWidth = 2;
  g.stroke();
  g.save();
  g.translate(0, 60);
  const im = RESULT.pic;
  if (withPic && im.complete && im.naturalWidth) {
    const k = Math.min(700 / im.naturalWidth, 312.5 / im.naturalHeight),
      w = im.naturalWidth * k,
      h = im.naturalHeight * k;
    const glow = g.createRadialGradient(540, 352, 0, 540, 352, 230);
    glow.addColorStop(0, 'rgba(198,255,26,.3)');
    glow.addColorStop(1, 'rgba(198,255,26,0)');
    g.save();
    g.fillStyle = glow;
    g.translate(540, 352);
    g.scale(1, 0.18);
    g.translate(-540, -352);
    g.beginPath();
    g.arc(540, 352, 230, 0, 7);
    g.fill();
    g.restore();
    g.drawImage(im, 540 - w / 2, 362 - h, w, h);
  }
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,.72)';
  g.font = `600 34px ${F}`;
  g.fillText('내 피클볼 유형', 540, 418);
  g.fillStyle = '#c6ff1a';
  g.font = `900 150px ${F}`;
  g.fillText(RESULT.code, 540, 562);

  g.font = `900 54px ${F}`;
  g.textAlign = 'left';
  const parts = [
    [RESULT.t.nick, '#fff'],
    [' - ', 'rgba(255,255,255,.4)'],
    [RESULT.an[0], '#fff'],
  ];
  let nx = 540 - parts.reduce((s, [t]) => s + g.measureText(t).width, 0) / 2;
  for (const [t, col] of parts) {
    g.fillStyle = col;
    g.fillText(t, nx, 640);
    nx += g.measureText(t).width;
  }

  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,.72)';
  g.font = `500 28px ${F}`;
  const lines = [''];
  for (const wd of RESULT.an[1].split(' ')) {
    const t = lines.at(-1) ? lines.at(-1) + ' ' + wd : wd;
    if (g.measureText(t).width > 820 && lines.at(-1)) lines.push(wd);
    else lines[lines.length - 1] = t;
  }
  lines.slice(0, 2).forEach((t, i) => g.fillText(t, 540, 700 + i * 40));
  AX.forEach((ax, i) => {
    const win = RESULT.L[ax.k],
      pa = win === ax.a ? RESULT.P[ax.k] : 100 - RESULT.P[ax.k],
      y = 822 + i * 64;
    g.textAlign = 'center';
    g.font = `900 44px ${F}`;
    g.fillStyle = win === ax.a ? '#c6ff1a' : 'rgba(255,255,255,.35)';
    g.fillText(ax.a, 150, y + 16);
    g.fillStyle = win === ax.b ? '#c6ff1a' : 'rgba(255,255,255,.35)';
    g.fillText(ax.b, 930, y + 16);
    for (const [side, pct, on] of [
      [-1, pa, win === ax.a],
      [1, 100 - pa, win === ax.b],
    ]) {
      const w = (320 * pct) / 100;
      g.fillStyle = on ? '#c6ff1a' : 'rgba(255,255,255,.14)';
      g.beginPath();
      g.roundRect(side < 0 ? 540 - w : 540, y - 20, w, 40, side < 0 ? [12, 0, 0, 12] : [0, 12, 12, 0]);
      g.fill();
      g.fillStyle = on ? '#000' : 'rgba(255,255,255,.72)';
      g.font = `800 28px ${F}`;
      g.fillText(`${pct}%`, on ? 540 + (side * w) / 2 : 540 + side * (w + 40), y + 10);
    }
  });
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.fillRect(538, 794, 4, 312);
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.font = `500 28px ${F}`;
  g.fillText('PBTI · 피클볼 패들 유형 테스트', 540, 1300);
  return c;
}

const shareCard = () => {
  const c = card(true);
  try {
    c.getContext('2d').getImageData(0, 0, 1, 1);
    return c;
  } catch {
    return card(false);
  }
};
async function note(text) {
  const e = document.createElement('div');
  e.id = 'note';
  e.className = 'glass';
  e.textContent = text;
  app.append(e);
  await sleep(1600);
  e.remove();
}
const saveButton = $('#save'), preview = $('#savePreview');
let prepared = null, preparation = 0;
function showSavePreview(data) {
  $('img', preview).src = data;
  if (!preview.open) {
    if (typeof preview.showModal === 'function') preview.showModal();
    else preview.setAttribute('open', '');
  }
}
$('.save-preview-close', preview).onclick = () => {
  if (typeof preview.close === 'function') preview.close();
  else preview.removeAttribute('open');
};

// Prepare before the tap: iOS requires navigator.share to run directly inside
// the user gesture, without waiting for an image decode or canvas conversion.
addEventListener('pbti:result-ready', async () => {
  const id = ++preparation, result = RESULT;
  prepared = null;
  saveButton.disabled = true;
  saveButton.setAttribute('aria-busy', 'true');
  try {
    const ready = result.pic.complete ? Promise.resolve() :
      typeof result.pic.decode === 'function' ? result.pic.decode().catch(() => {}) :
        new Promise((resolve) => {
          result.pic.addEventListener('load', resolve, { once: true });
          result.pic.addEventListener('error', resolve, { once: true });
        });
    await Promise.race([ready, sleep(5000)]);
    if (id !== preparation || result !== RESULT) return;
    if (!result.pic.complete || !result.pic.naturalWidth) throw new Error('Result image not loaded');
    const data = shareCard().toDataURL('image/png'),
      raw = atob(data.split(',')[1]), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'image/png' }), name = `PBTI-${result.code}.png`;
    let file = null;
    try { if (typeof File === 'function') file = new File([blob], name, { type: 'image/png' }); } catch {}
    prepared = { result, data, blob, name, file };
  } catch {
    if (id === preparation) note('이미지를 준비하지 못했어요. 다시 시도해 주세요');
  } finally {
    if (id === preparation) {
      saveButton.disabled = false;
      saveButton.removeAttribute('aria-busy');
    }
  }
});
saveButton.onclick = () => {
  if (!prepared || prepared.result !== RESULT) {
    dispatchEvent(new Event('pbti:result-ready'));
    return;
  }
  const { data, blob, name, file } = prepared,
    ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) {
    const payload = file && { files: [file], title: 'PBTI 결과' };
    try {
      if (payload && navigator.share && navigator.canShare?.(payload)) {
        Promise.resolve(navigator.share(payload)).catch((error) => {
          if (error?.name !== 'AbortError') showSavePreview(data);
        });
        return;
      }
    } catch {}
    showSavePreview(data);
    return;
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  note('이미지 다운로드가 시작됐어요');
};
$('#again').onclick = () => location.reload();
