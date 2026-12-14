import mountainsUrl from './assets/forest-mountains.png';
import farUrl from './assets/cave-far.png';
import nearUrl from './assets/cave-near.png';
import { createTravellers } from './travellers.js';
import './cave-scene.css';

function picture(src, className) {
  const image = new Image();
  image.className = className;
  image.alt = '';
  image.draggable = false;
  image.src = src;
  return image;
}

// The two artwork nodes can trade slots. Keep references to the paintings,
// never to the slot that happened to contain them when the scene started.
export function mountCaveScene(ridge, forest, arrow) {
  const controller = new AbortController();
  const { signal } = controller;
  const original = ridge.querySelector('.topic-image');
  const mountains = picture(mountainsUrl, 'forest-mountains');
  const far = picture(farUrl, 'cave-far');
  const near = picture(nearUrl, 'cave-near');
  const party = createTravellers(forest, signal);
  const animations = new Set();
  let hotspot;
  let drag;

  function animate(element, frames, duration) {
    const animation = element.animate(frames, {
      duration, easing: 'cubic-bezier(.42,0,.18,1)', fill: 'forwards',
    });
    animations.add(animation);
    return animation.finished;
  }

  function next(button, action) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await action();
        button.remove();
      } catch (error) {
        if (signal.aborted) return;
        console.error('山洞场景加载失败', error);
        button.disabled = false;
      }
    }, { signal });
  }

  function enableSpot(name, label, action) {
    hotspot = document.createElement('button');
    hotspot.className = 'cave-spot ' + name;
    hotspot.type = 'button';
    hotspot.setAttribute('aria-label', label);
    hotspot.addEventListener('pointerdown', event => event.stopPropagation());
    ridge.append(hotspot);
    next(hotspot, action);
  }

  forest.append(arrow);
  next(arrow, async () => {
    await Promise.all([mountains.decode(), party.ready()]);
    if (signal.aborted) return;
    arrow.remove();
    forest.prepend(mountains);
    await animate(mountains, [
      { transform: 'translateX(-100%)', maskPosition: '100% 0' },
      { transform: 'translateX(0)', maskPosition: '0% 0' },
    ], 1050);
    await party.enter();
    if (!signal.aborted) enableSpot('ridge-center', '放大白虎岭，寻找山洞', revealCave);
  });

  async function revealCave() {
    await far.decode();
    if (signal.aborted) return;
    await animate(original, [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(1.85)', opacity: 1, offset: .55 },
      { transform: 'scale(3)', opacity: 0 },
    ], 720);
    ridge.append(far);
    await animate(far, [
      { transform: 'scale(.12)', opacity: 0 },
      { opacity: 1, offset: .32 },
      { transform: 'scale(1)', opacity: 1 },
    ], 790);
    enableSpot('cave-mouth', '靠近洞口', approachCave);
  }

  async function approachCave() {
    await near.decode();
    if (signal.aborted) return;
    ridge.append(near);
    await Promise.all([
      animate(far, [
        { transform: 'scale(1)', opacity: 1 },
        { opacity: 1, offset: .55 },
        { transform: 'scale(2.75)', opacity: 0 },
      ], 960),
      animate(near, [
        { opacity: 0, transform: 'scale(.86)' },
        { opacity: 0, offset: .42 },
        { opacity: 1, transform: 'scale(1)' },
      ], 960),
    ]);
    far.remove();
    near.classList.add('is-portable');
    near.alt = '把山洞拖到有师徒三人的丛林画心上';
    near.addEventListener('pointerdown', grab, { signal });
  }

  function grab(event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const rect = near.getBoundingClientRect();
    drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    near.classList.add('is-lifted');
    near.style.width = rect.width + 'px';
    near.style.height = rect.height + 'px';
    move(event);
    document.body.append(near);
    near.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (event.pointerId !== drag?.id) return;
    near.style.left = event.clientX - drag.dx + 'px';
    near.style.top = event.clientY - drag.dy + 'px';
  }

  function release(event) {
    if (!drag || (event.type !== 'blur' && event.pointerId !== drag.id)) return;
    drag = null;
    const target = forest.getBoundingClientRect();
    const valid = event.type === 'pointerup'
      && event.clientX >= target.left && event.clientX <= target.right
      && event.clientY >= target.top && event.clientY <= target.bottom;
    const rect = near.getBoundingClientRect();
    near.classList.remove('is-lifted');
    near.removeAttribute('style');
    if (!valid) {
      ridge.append(near);
      return;
    }
    near.classList.remove('is-portable');
    near.alt = '';
    near.removeEventListener('pointerdown', grab);
    forest.append(near);
    animate(near, [
      { transform: `translate(${rect.left - target.left}px, ${rect.top - target.top}px)` },
      { transform: 'none' },
    ], 180).then(() => party.emerge()).catch(error => {
      if (!signal.aborted) console.error(error);
    });
  }

  near.addEventListener('pointermove', move, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    near.addEventListener(type, release, { signal });
  }
  window.addEventListener('blur', release, { signal });

  return () => {
    controller.abort();
    for (const animation of animations) animation.cancel();
    for (const node of [arrow, hotspot, mountains, far, near]) node?.remove();
  };
}
