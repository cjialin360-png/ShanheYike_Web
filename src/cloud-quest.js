import skyUrl from './assets/cloud-sea.png';
import cloudUrl from './assets/valley-mist.png';
import leftUrl from './assets/forest-left.png';
import rightUrl from './assets/forest-right.png';
import { mountMaidenEncounter } from './maiden-encounter.js';
import { loadCast } from './ink-actors.js';
import { paintDeparture, paintStrike } from './first-strike.js';

const width = 591;
const height = 1182;

function button(label, url, className) {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.setAttribute('aria-label', label);
  const icon = new Image();
  icon.draggable = false;
  icon.alt = '';
  icon.src = url;
  node.append(icon);
  return node;
}

// The moving foreground spans the actual paper bounds, including the gutter.
// Percentages keep it registered with both scrolls when the window resizes.
function surface(host, label, first = host, last = host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cloud-action';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  const box = host.getBoundingClientRect();
  const a = first.getBoundingClientRect();
  const b = last.getBoundingClientRect();
  const span = (b.right - a.left) / a.width * width;
  const origin = (b.left - a.left) / a.width * width;
  canvas.width = Math.round(span * 1.5);
  canvas.height = height * 1.5;
  Object.assign(canvas.style, {
    left: (a.left - box.left) / box.width * 100 + '%',
    top: (a.top - box.top) / box.height * 100 + '%',
    width: (b.right - a.left) / box.width * 100 + '%',
    height: a.height / box.height * 100 + '%',
  });
  host.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / span, canvas.height / height);
  return { canvas, ctx, origin, span };
}

export function mountCloudQuest(stage, party, forest, panorama, picking, signal) {
  const sky = document.createElement('div');
  sky.className = 'cloud-page';
  sky.style.setProperty('--sky', 'url("' + skyUrl + '")');
  const cloud = button('把筋斗云拖到悟空脚下', cloudUrl, 'riding-cloud');
  sky.append(cloud);
  const controls = document.createElement('div');
  controls.className = 'peach-controls cloud-controls';
  const back = button('向左返回云海', leftUrl, 'bone-control');
  const forward = button('向右返回师徒三人', rightUrl, 'bone-control');
  forward.hidden = true;
  controls.append(back, forward);
  controls.addEventListener('pointerdown', e => e.stopPropagation(), { signal });
  party.append(sky, controls);

  let skyOpen = false;
  let turning = false;
  let aligned = false;
  let offered = false;
  let flown = false;
  let drag, drawing, frame, turn, cast;
  let generation = 0;
  const maiden = mountMaidenEncounter(stage, panorama.panels[2], signal, () => {
    offered = true;
    checkAlignment();
  });

  function checkAlignment() {
    if (signal.aborted) return;
    const leftSlot = Number(party.closest('.scroll')?.dataset.slot);
    const rightSlot = Number(forest.closest('.scroll')?.dataset.slot);
    const ready = !turning && !skyOpen && panorama.index === 2 && rightSlot === leftSlot + 1;
    const moving = !!document.querySelector('.artwork.is-dragging');
    stage.classList.toggle('is-valley-aligned', ready && !moving);
    if (moving || stage.inert || drag) return;
    const matched = ready && !aligned;
    aligned = ready;
    if (!ready) return;
    if (offered && flown) {
      playSequence('strike');
    } else if (!offered && matched) {
      stage.dispatchEvent(new CustomEvent('valley-aligned', {
        bubbles: true, detail: { leftSlot, rightSlot },
      }));
    }
  }

  async function showSky(open) {
    if (turning || open === skyOpen || drag) return;
    if (open && !cast) {
      cast = loadCast();
      cast.catch(() => { cast = null; });
    }
    turning = true;
    checkAlignment();
    const from = 'translateX(-100%)';
    const to = 'translateX(0)';
    sky.inert = true;
    turn = sky.animate([{ transform: open ? from : to }, { transform: open ? to : from }], {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650,
      easing: 'cubic-bezier(.42,0,.18,1)',
    });
    try { await turn.finished; } catch { return; }
    skyOpen = open;
    sky.classList.toggle('is-open', open);
    sky.inert = !open;
    back.hidden = open;
    forward.hidden = !open;
    turning = false;
    checkAlignment();
  }
  sky.inert = true;
  back.addEventListener('click', () => showSky(true), { signal });
  forward.addEventListener('click', () => showSky(false), { signal });

  function run(duration, paint, finish) {
    let previous;
    let t = 0;
    const { ctx, span, origin, canvas } = drawing;
    function tick(now) {
      // Pausing a tab should not skip the performance on return.
      if (previous !== undefined) t = Math.min(duration, t + Math.min(100, now - previous) / 1000);
      previous = now;
      ctx.clearRect(0, 0, span, height);
      paint(ctx, t, origin);
      if (t < duration) frame = requestAnimationFrame(tick);
      else {
        canvas.dataset.state = 'held';
        finish();
      }
    }
    tick(performance.now());
  }

  async function playSequence(part, drop) {
    const id = generation;
    stage.inert = true;
    stage.dataset.story = part;
    try {
      cast ??= loadCast();
      const art = await cast;
      if (signal.aborted || generation !== id) return;
      if (part === 'strike') {
        drawing = surface(stage, '悟空火眼识妖，白骨精脱身而逃', party, forest);
        stage.classList.add('is-striking');
        run(25, (ctx, t, origin) => paintStrike(ctx, art, t, origin), () => {
          stage.dataset.story = 'held';
        });
        return;
      }
      drawing = surface(panorama.panels[0], '悟空捧桃驾云飞走');
      picking.hidden = true;
      run(5, (ctx, t) => paintDeparture(ctx, art, t, drop), async () => {
        flown = true;
        drawing.canvas.remove();
        drawing = null;
        await Promise.all([showSky(false), panorama.returnToValley()]);
        if (signal.aborted || generation !== id) return;
        stage.inert = false;
        delete stage.dataset.story;
        checkAlignment();
      });
    } catch (error) {
      if (signal.aborted || generation !== id) return;
      console.error('画卷动画加载失败', error);
      cast = null;
      reset();
    }
  }

  function move(event) {
    if (drag?.id !== event.pointerId) return;
    cloud.style.left = event.clientX - drag.dx + 'px';
    cloud.style.top = event.clientY - drag.dy + 'px';
  }

  function release(event) {
    if (!drag || (event.type !== 'blur' && event.pointerId !== drag.id)) return;
    const rect = cloud.getBoundingClientRect();
    const target = forest.getBoundingClientRect();
    const x = (rect.left + rect.width / 2 - target.left) / target.width;
    const y = (rect.top + rect.height / 2 - target.top) / target.height;
    const px = (event.clientX - target.left) / target.width;
    const py = (event.clientY - target.top) / target.height;
    const atFeet = (cx, cy) => cx >= .25 && cx <= .76 && cy > .68 && cy < 1.04;
    drag = null;
    forest.classList.remove('awaits-cloud');
    sky.append(cloud);
    cloud.classList.remove('is-lifted');
    cloud.removeAttribute('style');
    if (event.type === 'pointerup' && panorama.index === 0 && (atFeet(x, y) || atFeet(px, py))) {
      cloud.hidden = true;
      playSequence('departure', { x: x * width, y: y * height, w: rect.width / target.width * width });
    }
  }

  cloud.addEventListener('pointerdown', event => {
    event.stopPropagation();
    if (drag || turning || !skyOpen || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const rect = cloud.getBoundingClientRect();
    drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    cloud.style.width = rect.width + 'px';
    cloud.style.height = rect.height + 'px';
    cloud.classList.add('is-lifted');
    move(event);
    document.body.append(cloud);
    cloud.setPointerCapture(event.pointerId);
    if (panorama.index === 0) forest.classList.add('awaits-cloud');
  }, { signal });
  cloud.addEventListener('pointermove', move, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    cloud.addEventListener(type, release, { signal });
  }
  window.addEventListener('blur', release, { signal });
  cloud.addEventListener('click', e => {
    if (!e.detail && !drag && !flown && !stage.inert && panorama.index === 0 && skyOpen) {
      cloud.hidden = true;
      playSequence('departure', { x: 300, y: 1020, w: 440 });
    }
  }, { signal });

  function reset() {
    generation++;
    turn?.cancel();
    cancelAnimationFrame(frame);
    release({ type: 'blur' });
    drawing?.canvas.remove();
    drawing = null;
    stage.inert = false;
    stage.classList.remove('is-striking', 'is-valley-aligned');
    delete stage.dataset.story;
    aligned = offered = flown = skyOpen = turning = false;
    sky.classList.remove('is-open');
    sky.inert = true;
    forward.hidden = true;
    picking.hidden = cloud.hidden = back.hidden = false;
  }

  const observer = new MutationObserver(checkAlignment);
  for (const paper of stage.querySelectorAll('.paper')) observer.observe(paper, { childList: true });
  document.querySelector('#reset').addEventListener('click', reset, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    reset();
    controls.remove();
    sky.remove();
    maiden.remove();
  }, { once: true });
  checkAlignment();
  return { checkAlignment };
}
