import { language, onLanguageChange } from './language.js';
import { mountAnchorReveal, mountTooltips } from './sv-tooltip.js';

type Stride = 8 | 16 | 32;

const label = (en: string, zh: string) => language === 'zh' ? zh : en;

// Row-major FP32 tensors from both cameras, stored in [eye, y, x, channel] order.
async function featureMaps(stride: Stride) {
  const url = new URL('./content/pickup-stereo/layer' + stride + '.bin', import.meta.url);
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('Missing feature maps');
  const floats = new Float32Array(await new Response(
    response.body.pipeThrough(new DecompressionStream('deflate')),
  ).arrayBuffer());
  const width = 640 / stride, height = 480 / stride, channels = 16 * stride;
  if (floats.length !== 2 * width * height * channels) throw new Error('Unexpected feature map size');
  return { floats, width, height, channels };
}

function nearest(map: Awaited<ReturnType<typeof featureMaps>>, column: number, row: number) {
  const { floats, width, height, channels } = map;
  const start = (row * width + column) * channels;
  const query = floats.subarray(start, start + channels);
  const norm = Math.sqrt(query.reduce((s, v) => s + v * v, 0));
  const scores = new Float64Array(width * height);
  let best = 0;
  for (let j = 0; j < scores.length; j++) {
    const offset = (scores.length + j) * channels;
    let dot = 0, squared = 0;
    for (let i = 0; i < channels; i++) {
      const v = floats[offset + i];
      dot += v * query[i];
      squared += v * v;
    }
    scores[j] = dot / Math.max(1e-12, norm * Math.sqrt(squared));
    if (scores[j] > scores[best]) best = j;
  }
  return { query, scores, best };
}

function cross(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  for (const sign of [-1, 1]) {
    ctx.moveTo(sign * 24, 0); ctx.lineTo(sign * 7, 0);
    ctx.moveTo(0, sign * 24); ctx.lineTo(0, sign * 7);
  }
  ctx.lineWidth = 6; ctx.strokeStyle = '#273b43'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
  ctx.restore();
}

// Reuse the lossless images already embedded in the static illustration.
async function frames(url: string) {
  const svg = new DOMParser().parseFromString(await (await fetch(url)).text(), 'image/svg+xml');
  const pair = Array.from(svg.querySelectorAll('image'));
  if (pair.length !== 2) throw new Error('Source pair missing');
  return Promise.all(pair.map(async item => {
    const image = new Image();
    const href = item.getAttribute('xlink:href');
    if (!href?.startsWith('data:image/png;base64,')) throw new Error('Invalid source frame');
    image.src = href;
    await image.decode();
    return image;
  }));
}

function mount(root: HTMLElement) {
  if (typeof DecompressionStream === 'undefined') return;
  const get = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const btn = get<HTMLButtonElement>('[data-pair-toggle]');
  const demo = get('[data-pair-demo]'), fallback = get('[data-pair-static]');
  const left = get<HTMLCanvasElement>('[data-pair-left]'), right = get<HTMLCanvasElement>('[data-pair-right]');
  const chart = get<HTMLCanvasElement>('[data-pair-channels]');
  const layers = get<HTMLSelectElement>('select');
  const opacity = get<HTMLInputElement>('input');
  const status = get('[data-pair-status]');
  const values = get('[data-pair-values]');
  const cache = new Map<Stride, Awaited<ReturnType<typeof featureMaps>>>();
  let images: HTMLImageElement[] | undefined;
  let x = 168, y = 248, stride: Stride = 8, busy = false, failed = false;

  function render() {
    const map = cache.get(stride);
    const title = demo.hidden
      ? label('Explore the stereo pair', '点击左图查找对应位置')
      : label('Return to the figure', '回到静态图');
    btn.textContent = busy ? label('Loading features…', '正在载入特征…') : title;
    btn.setAttribute('aria-expanded', String(!demo.hidden));
    if (failed) {
      status.textContent = label('Could not load this layer. Try again.', '未能载入这层特征，可重试。');
      return;
    }
    if (!images || !map || demo.hidden) return;
    const col = Math.max(0, Math.min(map.width - 1, Math.round(x / stride)));
    const row = Math.max(0, Math.min(map.height - 1, Math.round(y / stride)));
    const { query, scores, best } = nearest(map, col, row);
    const x1 = col * stride, y1 = row * stride;
    const x2 = best % map.width * stride, y2 = Math.floor(best / map.width) * stride;
    const a = left.getContext('2d')!, b = right.getContext('2d')!;
    a.drawImage(images[0], 0, 0);
    b.drawImage(images[1], 0, 0);
    const rf = ({ 8: 99, 16: 211, 32: 435 })[stride];
    a.save();
    a.setLineDash([8, 5]); a.strokeStyle = '#94ffe0'; a.lineWidth = 2;
    a.strokeRect(x1 - (rf - 1) / 2, y1 - (rf - 1) / 2, rf, rf);
    a.restore();
    scores.forEach((score, j) => {
      const p = Math.max(0, score / Math.max(1e-12, scores[best])) ** 3;
      b.fillStyle = 'rgba(96, 196, 244, ' + p * Number(opacity.value) / 100 + ')';
      b.fillRect(j % map.width * stride - stride / 2, Math.floor(j / map.width) * stride - stride / 2, stride, stride);
    });
    cross(a, x1, y1, '#94ffe0');
    cross(b, x2, y2, '#ffd17b');
    const v = chart.getContext('2d')!, scale = Math.max(1e-9, ...query);
    v.clearRect(0, 0, chart.width, chart.height);
    query.forEach((value, i) => {
      const w = chart.width / query.length, h = (chart.height - 3) * value / scale;
      v.fillStyle = i < 8 ? '#4b9c80' : '#237ab2';
      v.fillRect(i * w, chart.height - h, 0.83 * w, h);
    });
    values.textContent = 'F[0, :, ' + row + ', ' + col + '] = [' +
      Array.from(query.slice(0, 8), z => z.toFixed(3)).join(', ') + ', …]';
    status.textContent = '(' + x1 + ', ' + y1 + ') → (' + x2 + ', ' + y2 + ') · ' +
      label('cosine ', '余弦相似度 ') + scores[best].toFixed(3) + ' · ' +
      label('receptive field ', '最大感受野 ') + rf + ' × ' + rf + ' px';
    left.setAttribute('aria-label', label('Click the left image or use the arrow keys', '点击左图或使用方向键'));
    right.setAttribute('aria-label', label('Best match on the right', '右图相似度最高的位置'));
    chart.setAttribute('aria-label', label('Channel activations', '各通道激活值'));
  }
  async function open() {
    if (busy) return;
    busy = btn.disabled = layers.disabled = true;
    failed = false;
    render();
    try {
      const next = Number(layers.value) as Stride;
      if (!images) images = await frames(get<HTMLImageElement>('[data-pair-static] img').src);
      if (!cache.has(next)) cache.set(next, await featureMaps(next));
      stride = next;
      fallback.hidden = true;
      demo.hidden = false;
    } catch {
      failed = true;
      layers.value = String(stride);
    } finally {
      busy = btn.disabled = layers.disabled = false;
      render();
    }
  }
  btn.hidden = false;
  btn.addEventListener('click', () => {
    if (demo.hidden) void open();
    else {
      demo.hidden = true; fallback.hidden = false; failed = false;
      status.textContent = '';
      render();
    }
  });
  layers.addEventListener('change', () => void open());
  opacity.addEventListener('input', render);
  left.addEventListener('click', e => {
    const rect = left.getBoundingClientRect();
    x = 640 * (e.clientX - rect.left) / rect.width;
    y = 480 * (e.clientY - rect.top) / rect.height;
    render();
  });
  left.addEventListener('keydown', e => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
    x = Math.max(0, Math.min(640 - stride, (Math.round(x / stride) + dx) * stride));
    y = Math.max(0, Math.min(480 - stride, (Math.round(y / stride) + dy) * stride));
    render();
  });
  for (const el of root.querySelectorAll<HTMLButtonElement>('[data-point]')) {
    el.addEventListener('click', () => {
      [x, y] = el.dataset.point!.split(',').map(Number);
      render();
    });
  }
  onLanguageChange(render);
  render();
}

const article = document.querySelector<HTMLElement>('.pickup-stereo');
if (article) {
  mountAnchorReveal(article);
  mountTooltips();
  article.querySelectorAll<HTMLElement>('[data-pair]').forEach(mount);
}
