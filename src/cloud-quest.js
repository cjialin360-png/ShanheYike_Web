import skyUrl from './assets/cloud-sea.png';
import cloudUrl from './assets/valley-mist.png';
import ridgeUrl from './assets/white-tiger-ridge.png';
import minusUrl from './assets/zoom-control.png';
import plusUrl from './assets/zoom-in.png';
import upUrl from './assets/white-bone-up.png';
import downUrl from './assets/white-bone-down.png';
import { mountMaidenEncounter } from './maiden-encounter.js';
import { loadCast } from './ink-actors.js';
import { paintDeparture, paintStrike } from './first-strike.js';
import { prepareReunion, paintReunion, reunionDuration } from './reunion.js';
import { writeEndingTitle } from './ending-title.js';
import { guide } from './action-guide.js';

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
  const density = span > width * 3 ? Math.min(1.5, Math.max(.7, a.width * devicePixelRatio / width)) : 1.5;
  canvas.width = Math.round(span * density);
  canvas.height = Math.round(height * density);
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
  // Keep the original travellers and landscape together, including the exact
  // frame where they stopped. Only the outer page changes scale.
  const valley = document.createElement('div');
  valley.className = 'valley-page';
  valley.append(...party.children);
  const ridge = new Image();
  ridge.className = 'ridge-page';
  ridge.alt = '白虎岭';
  ridge.draggable = false;
  ridge.src = ridgeUrl;
  const sky = document.createElement('div');
  sky.className = 'cloud-page';
  sky.style.setProperty('--sky', 'url("' + skyUrl + '")');
  const cloud = button('把筋斗云拖到悟空脚下', cloudUrl, 'riding-cloud');
  sky.append(cloud);
  const controls = document.createElement('div');
  controls.className = 'peach-controls cloud-controls';
  const minus = button('缩小山凹，返回白虎岭', minusUrl, 'bone-control');
  const plus = button('放大山凹，返回师徒三人', plusUrl, 'bone-control');
  const up = button('向上进入云端', upUrl, 'bone-control');
  const down = button('向下返回白虎岭', downUrl, 'bone-control');
  controls.append(minus, plus, up, down);
  controls.addEventListener('pointerdown', e => e.stopPropagation(), { signal });
  party.append(ridge, valley, sky, controls);

  let scene = valley;
  let turns = [];
  let landscapeFades = [];
  let aligned = false;
  let offered = false;
  let flown = false;
  let drag, drawing, frame, cast;
  let generation = 0;
  const maiden = mountMaidenEncounter(stage, panorama.panels[2], signal, () => {
    offered = true;
    checkAlignment();
  });

  function guideQuest(leftSlot, rightSlot) {
    if (turns.length || panorama.index < 0) return guide();

    // If the player went up the ridge first, help them finish the cloud
    // puzzle there. Otherwise lead them to the maiden before fetching it.
    if (!flown && (offered || scene !== valley)) {
      if (panorama.index > 0) return guide(panorama.left);
      if (scene === valley) return guide(minus);
      if (scene === ridge) return guide(up);
      return guide(cloud, {
        size: 66, x: .4,
        drop: () => ({ target: forest, y: .86, size: 66 }),
      });
    }
    if (scene === sky) return guide(down);
    if (scene === ridge) return guide(plus);
    if (panorama.index < 2) return guide(panorama.right);

    // Sliding to the right landscape is only half of the puzzle. Choose
    // a valid adjacent slot, including when the pair are in reverse order.
    const reversed = leftSlot === rightSlot + 1;
    const moveParty = reversed || leftSlot === 3;
    let slot = leftSlot + 1;
    if (reversed) slot = rightSlot;
    else if (moveParty) slot = rightSlot === 0 ? 1 : rightSlot - 1;
    const source = (moveParty ? party : forest).closest('.artwork');
    const paper = stage.querySelector('.scroll[data-slot="' + slot + '"] .paper');
    guide(source, { y: .43, size: 74, drop: () => ({ target: paper, size: 74 }) });
  }

  function checkAlignment() {
    if (signal.aborted) return;
    const leftSlot = Number(party.closest('.scroll')?.dataset.slot);
    const rightSlot = Number(forest.closest('.scroll')?.dataset.slot);
    const ready = !turns.length && scene === valley && panorama.index === 2 && rightSlot === leftSlot + 1;
    const moving = !!document.querySelector('.artwork.is-dragging');
    stage.classList.toggle('is-valley-aligned', ready && !moving);
    if (moving || stage.inert || drag) return;
    const matched = ready && !aligned;
    aligned = ready;
    if (ready && offered && flown) {
      playSequence('strike');
    } else if (!offered && matched) {
      guide();
      stage.dispatchEvent(new CustomEvent('valley-aligned', {
        bubbles: true, detail: { leftSlot, rightSlot },
      }));
    } else {
      guideQuest(leftSlot, rightSlot);
    }
  }

  function showPage(page) {
    scene = page;
    valley.hidden = page !== valley;
    ridge.hidden = page !== ridge;
    sky.hidden = sky.inert = page !== sky;
    minus.hidden = page !== valley;
    plus.hidden = page === valley;
    up.hidden = page === sky;
    down.hidden = page !== sky;
    plus.disabled = page === sky;
    up.disabled = page === valley;
    controls.inert = false;
  }

  async function changePage(next) {
    if (turns.length || drag || stage.inert || next === scene) return;
    if (next === sky && !cast) {
      cast = loadCast();
      cast.catch(() => { cast = null; });
    }
    const id = generation;
    const vertical = scene === sky || next === sky;
    const options = {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : vertical ? 790 : 960,
      direction: next === ridge ? 'reverse' : 'normal',
      easing: 'cubic-bezier(.42,0,.18,1)',
    };
    controls.inert = true;
    sky.inert = true;
    next.hidden = false;
    // The sky wipes down from the top, as in the first visit. The valley
    // opens from the centre of the ridge and closes back into the same spot.
    turns = vertical ? [
      sky.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], options),
    ] : [
      ridge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.65)' }], options),
      valley.animate([
        { transform: 'scale(.04)', opacity: 0 },
        { opacity: 1, offset: .46 },
        { transform: 'scale(1)', opacity: 1 },
      ], options),
    ];
    checkAlignment();
    try { await Promise.all(turns.map(animation => animation.finished)); }
    catch (error) {
      if (error.name === 'AbortError') return;
      throw error;
    }
    if (generation !== id || signal.aborted) return;
    turns = [];
    showPage(next);
    checkAlignment();
  }
  showPage(valley);
  minus.addEventListener('click', () => changePage(ridge), { signal });
  plus.addEventListener('click', () => changePage(valley), { signal });
  up.addEventListener('click', () => changePage(sky), { signal });
  down.addEventListener('click', () => changePage(ridge), { signal });

  function run(duration, paint, finish) {
    let previous;
    let t = 0;
    const { ctx, span, origin, canvas } = drawing;
    function tick() {
      // The first RAF timestamp can predate the synchronous draw after reveal().
      // Sample the same monotonic clock for both draws.
      const now = performance.now();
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
    tick();
  }

  async function playSequence(part, drop) {
    const id = generation;
    guide();
    stage.inert = true;
    stage.dataset.story = part;
    try {
      cast ??= loadCast();
      const art = await cast;
      if (signal.aborted || generation !== id) return;
      if (part === 'strike') {
        drawing = surface(stage, '悟空火眼识妖，白骨精化作云烟消散', party, forest);
        stage.classList.add('is-striking');
        const papers = [...stage.querySelectorAll('.scroll > .paper')];
        const slot = papers.indexOf(party.closest('.paper'));
        // Decode just the two needed panels during the strike. Keep the last
        // frame on its original papers until both extensions are ready.
        const [ending] = await Promise.all([
          prepareReunion(papers, slot),
          new Promise(resolve => run(25, (ctx, t, origin) => paintStrike(ctx, art, t, origin), resolve)),
        ]);
        if (signal.aborted || generation !== id) return;
        stage.dataset.story = 'unfolding';
        await ending.reveal();
        if (signal.aborted || generation !== id) return;
        drawing.canvas.remove();
        drawing = surface(stage, '沙僧扶师，八戒进言，悟空跪拜赔礼、献桃', papers[0], papers[3]);
        const first = papers[0].getBoundingClientRect();
        const edges = papers.map(p => (p.getBoundingClientRect().left - first.left) * width / first.width);
        stage.dataset.story = 'reunion';
        await new Promise(resolve => run(reunionDuration,
          (ctx, t) => paintReunion(ctx, art, ending.cast, t, edges, slot), resolve));
        if (signal.aborted || generation !== id) return;
        drawing.canvas.remove();
        drawing = null;
        // Fade just the four paintings. The inscription sits above them on the paper.
        stage.dataset.story = 'fading';
        const landscapes = [party, forest, ...stage.querySelectorAll('.valley-extension')];
        const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000;
        landscapeFades = landscapes.map(layer => layer.animate(
          [{ opacity: 1 }, { opacity: .6 }],
          { duration, easing: 'ease-in-out', fill: 'forwards' },
        ));
        await Promise.all(landscapeFades.map(animation => animation.finished));
        if (signal.aborted || generation !== id) return;
        stage.dataset.story = 'inscription';
        await writeEndingTitle(papers);
        if (!signal.aborted && generation === id) stage.dataset.story = 'held';
        return;
      }
      drawing = surface(panorama.panels[0], '悟空捧桃驾云飞走');
      picking.hidden = true;
      run(5, (ctx, t) => paintDeparture(ctx, art, t, drop), () => {
        flown = true;
        drawing.canvas.remove();
        drawing = null;
        // Leave both papers where the player put them. Only a later manual
        // page change or scroll drop can bring the two landscapes together.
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
    if (drag || turns.length || scene !== sky || !event.isPrimary || event.button !== 0) return;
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
    if (!e.detail && !drag && !flown && !stage.inert && panorama.index === 0 && scene === sky) {
      cloud.hidden = true;
      playSequence('departure', { x: 300, y: 1020, w: 440 });
    }
  }, { signal });

  function reset() {
    generation++;
    guide();
    for (const animation of turns) animation.cancel();
    turns = [];
    for (const animation of landscapeFades) animation.cancel();
    landscapeFades = [];
    cancelAnimationFrame(frame);
    release({ type: 'blur' });
    drawing?.canvas.remove();
    drawing = null;
    for (const panel of stage.querySelectorAll('.valley-extension')) panel.remove();
    for (const title of stage.querySelectorAll('.ending-title')) {
      for (const animation of title.getAnimations({ subtree: true })) animation.cancel();
      title.remove();
    }
    stage.inert = false;
    stage.classList.remove('is-striking', 'is-valley-aligned');
    delete stage.dataset.story;
    aligned = offered = flown = false;
    picking.hidden = cloud.hidden = false;
    showPage(valley);
    if (!signal.aborted) checkAlignment();
  }

  const observer = new MutationObserver(checkAlignment);
  for (const paper of stage.querySelectorAll('.paper')) observer.observe(paper, { childList: true });
  document.querySelector('#reset').addEventListener('click', reset, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    reset();
    controls.remove();
    sky.remove();
    ridge.remove();
    maiden.remove();
  }, { once: true });
  checkAlignment();
  return { checkAlignment };
}
