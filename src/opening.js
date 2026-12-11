import boundScroll from './assets/bound-double-scroll.png';
import journeyMap from './assets/journey-map.png';

const DROP_DURATION = 1500;
const ALIGN_DURATION = 700;
const UNTIE_DURATION = 850;
const UNROLL_DURATION = 3600;
const SHAFT_TRAVEL = 0.3475;
const MAP_REVEAL_EDGE = 0.38;

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function waitForTransition(element, property, duration) {
  return new Promise((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      element.removeEventListener('transitionend', onEnd);
      window.clearTimeout(fallback);
      resolve();
    };
    const onEnd = (event) => {
      if (event.target === element && event.propertyName === property) finish();
    };
    const fallback = window.setTimeout(finish, duration + 100);
    element.addEventListener('transitionend', onEnd);
  });
}

function preload(url) {
  const image = new Image();
  image.src = url;
  return image.decode();
}

function makeImageLayer(className, source) {
  const layer = document.createElement('div');
  layer.className = className;
  const image = document.createElement('img');
  image.src = source;
  image.alt = '';
  image.draggable = false;
  layer.append(image);
  return layer;
}

function makeOpeningStage() {
  const stage = document.createElement('section');
  stage.className = 'opening-intro';
  stage.setAttribute('aria-label', '西游记地图卷轴开场');

  const mapReveal = document.createElement('div');
  mapReveal.className = 'opening-map-reveal';
  const mapImage = document.createElement('img');
  mapImage.src = journeyMap;
  mapImage.alt = '';
  mapImage.draggable = false;
  mapReveal.append(mapImage);

  const shafts = document.createElement('div');
  shafts.className = 'opening-shafts';
  const leftShaft = makeImageLayer('opening-shaft opening-shaft-left', boundScroll);
  const rightShaft = makeImageLayer('opening-shaft opening-shaft-right', boundScroll);
  shafts.append(leftShaft, rightShaft);

  const bundle = document.createElement('div');
  bundle.className = 'opening-bundle';
  const bundleImage = document.createElement('img');
  bundleImage.className = 'opening-bundle-image';
  bundleImage.src = boundScroll;
  bundleImage.alt = '';
  bundleImage.draggable = false;

  const belt = document.createElement('div');
  belt.className = 'opening-belt';
  belt.setAttribute('aria-hidden', 'true');
  const beltBand = document.createElement('span');
  beltBand.className = 'opening-belt-band';
  const knot = document.createElement('span');
  knot.className = 'opening-belt-knot';
  belt.append(beltBand, knot);

  const hitArea = document.createElement('button');
  hitArea.className = 'opening-bundle-hit-area';
  hitArea.type = 'button';
  hitArea.setAttribute('aria-label', '拖动旋转卷轴，点击解开并展开地图');
  hitArea.disabled = true;
  bundle.append(bundleImage, belt, hitArea);

  stage.append(mapReveal, shafts, bundle);
  return { stage, mapReveal, leftShaft, rightShaft, bundle, hitArea };
}

function setUnrollProgress(opening, progress) {
  const { stage, mapReveal, leftShaft, rightShaft } = opening;
  const edge = 50 - MAP_REVEAL_EDGE * progress * 100;
  mapReveal.style.clipPath = `inset(0 ${edge}% 0 ${edge}%)`;
  const travel = stage.getBoundingClientRect().width * SHAFT_TRAVEL * progress;
  leftShaft.style.transform = `translate3d(${-travel}px, 0, 0)`;
  rightShaft.style.transform = `translate3d(${travel}px, 0, 0)`;
}

function playUnroll(opening) {
  return new Promise((resolve) => {
    const startedAt = performance.now();
    const frame = (now) => {
      const raw = Math.min(1, (now - startedAt) / UNROLL_DURATION);
      const progress = raw < 0.5
        ? 4 * raw * raw * raw
        : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      setUnrollProgress(opening, progress);
      if (raw < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

export function mountOpening(game, { onComplete }) {
  const opening = makeOpeningStage();
  const { stage, bundle, hitArea } = opening;
  game.append(stage);
  setUnrollProgress(opening, 0);

  let phase = 'falling';
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let moved = false;
  let suppressClick = false;
  let tiltX = 0;
  let tiltY = 0;
  let tiltZ = 15;

  const setTilt = () => {
    bundle.style.setProperty('--tilt-x', `${tiltX}deg`);
    bundle.style.setProperty('--tilt-y', `${tiltY}deg`);
    bundle.style.setProperty('--tilt-z', `${tiltZ}deg`);
  };

  const sequence = async () => {
    try {
      await Promise.all([preload(boundScroll), preload(journeyMap)]);
    } catch (error) {
      console.error('地图开场素材加载失败：', error);
    }
    // Start the fall only after the transparent source is ready.
    bundle.classList.add('is-dropping');
    await wait(DROP_DURATION);
    bundle.classList.remove('is-dropping');
    bundle.classList.add('is-landed');
    phase = 'idle';
    hitArea.disabled = false;
  };
  sequence();

  hitArea.addEventListener('pointerdown', (event) => {
    if (phase !== 'idle') return;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    moved = false;
    bundle.classList.add('is-dragging');
    hitArea.setPointerCapture(pointerId);
    event.preventDefault();
  });

  hitArea.addEventListener('pointermove', (event) => {
    if (phase !== 'idle' || pointerId !== event.pointerId) return;
    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 4) moved = true;
    tiltY = Math.max(-68, Math.min(68, deltaX * 0.42));
    tiltX = Math.max(-58, Math.min(58, -deltaY * 0.42));
    tiltZ = Math.max(-28, Math.min(58, 15 + deltaX * 0.08));
    setTilt();
  });

  const finishDrag = (event) => {
    if (pointerId !== event.pointerId) return;
    pointerId = null;
    bundle.classList.remove('is-dragging');
    if (moved) {
      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 0);
    } else {
      tiltX = 0;
      tiltY = 0;
      tiltZ = 15;
      setTilt();
    }
  };
  hitArea.addEventListener('pointerup', finishDrag);
  hitArea.addEventListener('pointercancel', finishDrag);

  hitArea.addEventListener('click', async () => {
    if (phase !== 'idle' || suppressClick) return;
    phase = 'aligning';
    hitArea.disabled = true;
    const aligned = waitForTransition(bundle, 'transform', ALIGN_DURATION);
    bundle.classList.add('is-aligning');
    tiltX = 0;
    tiltY = 0;
    tiltZ = 0;
    setTilt();
    await aligned;

    phase = 'untying';
    const untied = waitForTransition(bundle.querySelector('.opening-belt-band'), 'transform', UNTIE_DURATION);
    stage.classList.add('is-untying');
    await untied;

    phase = 'unrolling';
    stage.classList.add('is-unrolling');
    await wait(220);
    await playUnroll(opening);

    // Reveal the exact final map underneath before removing the temporary reveal layer.
    onComplete();
    await wait(280);
    stage.remove();
  });

  return { root: stage };
}
