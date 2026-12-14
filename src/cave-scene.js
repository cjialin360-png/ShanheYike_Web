import mountainsUrl from './assets/forest-mountains.png';
import farUrl from './assets/cave-far.png';
import nearUrl from './assets/cave-near.png';
import pickingUrl from './assets/scene-10.webm';
import leftLandscape from './assets/peach-landscape-left.png';
import middleLandscape from './assets/peach-landscape-middle.png';
import rightLandscape from './assets/peach-landscape-right.png';
import leftArrow from './assets/forest-left.png';
import rightArrow from './assets/forest-right.png';
import { createTravellers } from './travellers.js';
import { mountMaidenEncounter } from './maiden-encounter.js';
import './cave-scene.css';

function picture(src, className) {
  const image = new Image();
  image.className = className;
  image.alt = '';
  image.draggable = false;
  image.src = src;
  return image;
}

function preparePeachPanorama(signal, onLastPanelChange) {
  const track = document.createElement('div');
  track.className = 'peach-track';
  const panels = [leftLandscape, middleLandscape, rightLandscape].map((src, index) => {
    const panel = document.createElement('div');
    panel.className = 'peach-panel';
    panel.hidden = index !== 0;
    panel.append(picture(src, 'peach-landscape'));
    track.append(panel);
    return panel;
  });

  const controls = document.createElement('div');
  controls.className = 'peach-controls';
  controls.addEventListener('pointerdown', event => event.stopPropagation(), { signal });
  function arrow(src, label, direction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bone-control';
    button.setAttribute('aria-label', label);
    button.append(picture(src, 'peach-arrow'));
    button.addEventListener('click', () => slide(direction), { signal });
    controls.append(button);
    return button;
  }

  const left = arrow(leftArrow, '向左查看上一幅山景', -1);
  const right = arrow(rightArrow, '向右查看下一幅山景', 1);
  left.hidden = true;
  let current = 0;
  let sliding = false;

  async function slide(direction) {
    const next = current + direction;
    if (sliding || !panels[next]) return;
    sliding = true;
    if (current === panels.length - 1) onLastPanelChange(false);
    // Move both panels together inside the same clipped artwork.
    panels[next].style.left = `${direction * 100}%`;
    panels[next].hidden = false;
    await track.animate([
      { transform: 'translateX(0)' },
      { transform: `translateX(${-direction * 100}%)` },
    ], {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650,
      easing: 'cubic-bezier(.42,0,.18,1)',
    }).finished;
    if (signal.aborted) return;
    panels[current].hidden = true;
    panels[next].style.left = '';
    current = next;
    left.hidden = current === 0;
    right.hidden = current === panels.length - 1;
    sliding = false;
    if (current === panels.length - 1) onLastPanelChange(true);
  }

  return async (forest, mountains, picking) => {
    await Promise.all([...track.querySelectorAll('img'), ...controls.querySelectorAll('img')]
      .map(image => image.decode()));
    if (signal.aborted) return;
    // Keep the original paused video on the left panel, including its last frame.
    mountains.replaceWith(track);
    panels[0].append(picking);
    forest.append(controls);
  };
}

// The two artwork nodes can trade slots. Keep references to the paintings,
// never to the slot that happened to contain them when the scene started.
export function mountCaveScene(ridge, forest, arrow, zoomOut) {
  const controller = new AbortController();
  const { signal } = controller;
  const stage = document.querySelector('.scroll-stage');
  const original = ridge.querySelector('.topic-image');
  const mountains = picture(mountainsUrl, 'forest-mountains');
  const far = picture(farUrl, 'cave-far');
  const near = picture(nearUrl, 'cave-near');
  const party = createTravellers(forest, signal);
  const frame = forest.querySelector('.forest-frame');
  const picking = document.createElement('video');
  picking.src = pickingUrl;
  picking.className = 'peach-picking';
  picking.muted = true;
  picking.playsInline = true;
  picking.preload = 'auto';
  picking.setAttribute('aria-label', '孙悟空摘桃');
  let secondForest;
  let partyReady = false;
  let caveReady = false;
  let valleyReady = false;
  let lastPanelReady = false;
  let aligned = false;
  const animations = new Set();
  let hotspot;

  function checkAlignment() {
    if (!valleyReady || signal.aborted) return;
    // Suspend readiness while dragging. Releasing in place is not a new match.
    if (document.querySelector('.artwork.is-dragging')) {
      stage.classList.remove('is-valley-aligned');
      return;
    }
    const leftSlot = Number(secondForest.closest('.scroll')?.dataset.slot);
    const rightSlot = Number(forest.closest('.scroll')?.dataset.slot);
    const ready = lastPanelReady && rightSlot === leftSlot + 1;
    stage.classList.toggle('is-valley-aligned', ready);
    if (aligned === ready) return;
    aligned = ready;
    if (ready) {
      stage.dispatchEvent(new CustomEvent('valley-aligned', {
        bubbles: true, detail: { leftSlot, rightSlot },
      }));
    }
  }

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

  const advance = arrow.cloneNode(true);
  advance.setAttribute('aria-label', '师徒三人向前走，悟空摘桃');
  advance.addEventListener('pointerdown', event => event.stopPropagation());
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
    if (!signal.aborted) forest.append(advance);
  });

  next(advance, async () => {
    advance.remove();
    const showPanorama = preparePeachPanorama(signal, ready => {
      lastPanelReady = ready;
      checkAlignment();
    });
    await party.leave();
    if (signal.aborted) return;
    forest.append(picking);
    const ended = new Promise(resolve => {
      for (const type of ['ended', 'error', 'emptied']) {
        picking.addEventListener(type, resolve, { once: true });
      }
    });
    try {
      await picking.play();
      if (signal.aborted) return;
      enableSpot('ridge-center', '放大白虎岭，寻找山洞', revealCave);
      await animate(picking, [
        { transform: 'translateX(-155%)' },
        { transform: 'translateX(0)' },
      ], 850);
      await ended;
    } catch (error) {
      if (signal.aborted) return;
      console.error('摘桃动画播放失败', error);
      enableSpot('ridge-center', '放大白虎岭，寻找山洞', revealCave);
    }
    if (signal.aborted) return;
    picking.pause();
    // Only a successful drop of the foliage unlocks the panorama.
    makePortable(frame, forest, target => {
      if (!target || target === ridge || target === forest.parentElement ||
          target.querySelector('.forest-floating-layer')) return null;
      secondForest = document.createElement('div');
      secondForest.className = 'forest-floating-layer is-placed second-forest';
      secondForest.append(mountains.cloneNode());
      target.append(secondForest);
      return secondForest;
    }, async () => {
      showPanorama(forest, mountains, picking).catch(error => {
        if (!signal.aborted) console.error('摘桃山景加载失败', error);
      });
      await party.enter(secondForest);
      partyReady = true;
      enableMerge();
    });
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
    caveReady = true;
    enableMerge();
  }

  // The mountain zoom and the second forest entrance may finish in either order.
  function enableMerge() {
    if (signal.aborted || !partyReady || !caveReady) return;
    near.alt = '把山洞拖到有师徒三人的丛林画心上';
    makePortable(near, ridge,
      target => target === secondForest.parentElement ? secondForest : null,
      async () => {
        near.alt = '';
        await party.emerge(secondForest);
        if (!signal.aborted) secondForest.append(zoomOut);
      });
  }

  next(zoomOut, async () => {
    zoomOut.remove();
    mountMaidenEncounter(stage, forest, signal);
    // Use a fresh node so the previous zoom animation cannot override this one.
    const valley = picture(farUrl, 'cave-far');
    await valley.decode();
    if (signal.aborted) return;
    secondForest.append(valley);
    await Promise.all([
      animate(valley, [
        { transform: 'scale(2.75)', opacity: 0 },
        { opacity: 1, offset: .5 },
        { transform: 'scale(1)', opacity: 1 },
      ], 1050),
      animate(near, [
        { opacity: 1 }, { opacity: 0, offset: .55 }, { opacity: 0 },
      ], 1050),
      party.valley(),
    ]);
    if (signal.aborted) return;
    near.remove();
    valleyReady = true;
    // A drag, drop or reset reparents artwork nodes directly under .paper.
    const observer = new MutationObserver(checkAlignment);
    for (const paper of stage.querySelectorAll('.paper')) {
      observer.observe(paper, { childList: true });
    }
    signal.addEventListener('abort', () => {
      observer.disconnect();
      stage.classList.remove('is-valley-aligned');
    }, { once: true });
    checkAlignment();
  });

  function makePortable(layer, home, destination, onDrop) {
    let drag;
    layer.classList.add('is-portable');
    layer.addEventListener('pointerdown', grab, { signal });
    function grab(event) {
      if (drag || !event.isPrimary || event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      const rect = layer.getBoundingClientRect();
      drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
      layer.classList.add('is-lifted');
      layer.style.width = rect.width + 'px';
      layer.style.height = rect.height + 'px';
      move(event);
      document.body.append(layer);
      layer.setPointerCapture(event.pointerId);
    }

    function move(event) {
      if (event.pointerId !== drag?.id) return;
      layer.style.left = event.clientX - drag.dx + 'px';
      layer.style.top = event.clientY - drag.dy + 'px';
    }

    function release(event) {
      if (!drag || (event.type !== 'blur' && event.pointerId !== drag.id)) return;
      drag = null;
      const rect = layer.getBoundingClientRect();
      layer.classList.remove('is-lifted');
      layer.removeAttribute('style');
      // Hit-test the actual paper after removing the floating layer from view.
      home.append(layer);
      if (event.type !== 'pointerup') return;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.artwork');
      const host = destination(target);
      if (!host) return;
      layer.classList.remove('is-portable');
      layer.removeEventListener('pointerdown', grab);
      host.append(layer);
      const to = host.getBoundingClientRect();
      animate(layer, [
        { transform: `translate(${rect.left - to.left}px, ${rect.top - to.top}px)` },
        { transform: 'none' },
      ], 180).then(() => {
        if (!signal.aborted) return onDrop();
      }).catch(error => {
        if (!signal.aborted) console.error('画心吸附失败', error);
      });
    }

    layer.addEventListener('pointermove', move, { signal });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      layer.addEventListener(type, release, { signal });
    }
    window.addEventListener('blur', release, { signal });
  }

  return () => {
    controller.abort();
    for (const animation of animations) animation.cancel();
    picking.pause();
    picking.removeAttribute('src');
    picking.load();
    for (const node of [arrow, advance, zoomOut, picking, hotspot, frame, mountains, far, near, secondForest]) {
      node?.remove();
    }
  };
}
