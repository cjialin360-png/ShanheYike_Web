import tang from './assets/tang-poses.png';
import bajie from './assets/bajie-poses.png';
import wujing from './assets/wujing-poses.png';

const width = 887;
const height = 1774;

// Coordinates are in the original pose sheets. The outlines exclude adjacent
// poses. Each break in the lower part separates independently swinging legs.
const poses = [
  {
    src: wujing, crop: [0, 10, 268, 610],
    outline: 'M0 10H210V192L251 252L266 313V610H0Z',
    joints: [55, 137], pivot: 492, step: .15,
    start: -690, x: 100, y: 696, size: 675, exit: [-30, 146], delay: 430,
    valley: [8, 1430, .51],
  },
  {
    src: tang, crop: [0, 10, 440, 540],
    outline: 'M0 10H440V337L406 410V550H0Z',
    joints: [102, 225, 304], pivot: 385, step: .14,
    start: -443, x: 170, y: 634, size: 710, exit: [78, 178], delay: 0,
    valley: [154, 1475, .52],
  },
  {
    src: bajie, crop: [1120, 74, 328, 574],
    outline: 'M1165 74H1448V648H1120V450L1138 370L1165 317Z',
    joints: [1312], pivot: 532, step: .2,
    start: -534, x: 201, y: 927, size: 590, exit: [61, 148], delay: 200,
    valley: [144, 1700, .51],
  },
];

function canvas(w, h) {
  const node = document.createElement('canvas');
  node.width = w;
  node.height = h;
  return node;
}

function loadPose(pose) {
  const image = new Image();
  image.src = pose.src;
  const [x, y, w, h] = pose.crop;
  const sprite = canvas(w, h);
  return {
    ...pose, sprite,
    async ready() {
      await image.decode();
      const ctx = sprite.getContext('2d');
      ctx.translate(-x, -y);
      ctx.clip(new Path2D(pose.outline));
      ctx.drawImage(image, 0, 0);
    },
  };
}

function drawActor(ctx, actor, x, y, phase, stride, size = actor.size) {
  const { sprite, crop, pivot, step, joints } = actor;
  const scale = size / sprite.height;
  const hinge = pivot - crop[1];
  const edges = [0, ...joints.map(v => v - crop[0]), sprite.width];
  ctx.save();
  ctx.translate(x, y - 9 * stride * Math.abs(Math.sin(phase)));
  ctx.scale(scale, scale);
  ctx.drawImage(sprite, 0, 0, sprite.width, hinge, 0, 0, sprite.width, hinge);
  for (let i = 0; i < edges.length - 1; i++) {
    const left = edges[i];
    const w = edges[i + 1] - left;
    const h = sprite.height - hinge;
    const swing = Math.sin(phase) * stride * (i % 2 ? -1 : 1);
    ctx.save();
    ctx.translate(left, hinge);
    // Keep the staff planted along the robe and lift the advancing foot.
    if (actor.src !== wujing || i !== 0) {
      ctx.transform(1, 0, swing * step, 1 - Math.max(0, swing) * .065, 0, 0);
    }
    ctx.drawImage(sprite, left, hinge - 1, w, h + 1, 0, -1, w, h + 1);
    ctx.restore();
  }
  ctx.restore();
}

const clamp = n => Math.min(1, Math.max(0, n));
const smooth = n => n * n * (3 - 2 * n);

export function createTravellers(forest, signal) {
  const actors = poses.map(loadPose);
  const back = canvas(width, height);
  const front = canvas(width, height);
  back.className = 'travellers';
  front.className = 'travellers is-in-front';
  const rearCtx = back.getContext('2d');
  const frontCtx = front.getContext('2d');
  let frame;
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    back.remove();
    front.remove();
  }, { once: true });

  function walk(mode, host = forest) {
    if (signal.aborted) return;
    const exiting = mode === 'emerge';
    const valley = mode === 'valley';
    if (mode === 'enter') host.append(back);
    if (exiting) host.append(front);
    const duration = { enter: 2630, leave: 2120, emerge: 1730, valley: 2230 }[mode];
    const start = performance.now();
    return new Promise(resolve => {
      function tick(now) {
        rearCtx.clearRect(0, 0, width, height);
        frontCtx.clearRect(0, 0, width, height);
        let finished = true;
        for (const actor of actors) {
          const t = clamp((now - start - actor.delay) / duration);
          if (t < 1) finished = false;
          const p = smooth(t);
          const stride = Math.min(1, 8 * t, 6 * (1 - t));
          const phase = t * Math.PI * (exiting ? 4 : 7);
          if (valley) {
            // Reverse the cave zoom around the same point as the distant opening.
            const [left, ground, fraction] = actor.valley;
            const size = actor.size / 2.75 * (1 - p) + height * fraction * p;
            const startX = width * .64 + (actor.x + actor.exit[0] - width * .64) / 2.75;
            const feet = actor.y + actor.exit[1] + actor.size;
            const startY = height * .73 + (feet - height * .73) / 2.75;
            drawActor(frontCtx, actor, startX + (left - startX) * p,
              startY + (ground - startY) * p - size, phase, stride, size);
            continue;
          }
          if (mode === 'leave') {
            const distance = (width + 30 - actor.x) * t * t * (2 - t);
            drawActor(rearCtx, actor, actor.x + distance, actor.y, phase, stride);
            continue;
          }
          // Pass through the open centre before spreading out onto the rocks.
          const arc = actor.src === wujing ? 98 : actor.src === tang ? -42 : 0;
          const x = exiting
            ? actor.x + actor.exit[0] * p + arc * Math.sin(Math.PI * p)
            : actor.start + (actor.x - actor.start) * t * (1.5 - .5 * t * t);
          const y = exiting ? actor.y + actor.exit[1] * p : actor.y + 20 * (1 - p);
          // Cross the rock lip at different times, with exactly the same
          // pose, coordinates and size on both sides of the cave.
          const crossing = exiting ? smooth(clamp((p - .21) / .4)) : 0;
          if (crossing < 1) drawActor(rearCtx, actor, x, y, phase, stride);
          if (crossing > 0) {
            frontCtx.globalAlpha = crossing;
            drawActor(frontCtx, actor, x, y, phase, stride);
          }
        }
        if (finished) {
          if (exiting || mode === 'leave') back.remove();
          resolve();
        } else frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    });
  }
  return {
    ready: () => Promise.all(actors.map(actor => actor.ready())),
    enter: host => walk('enter', host),
    leave: () => walk('leave'),
    emerge: host => walk('emerge', host),
    async valley() {
      // Hold the last frame until the new camera position is reached.
      front.style.transformOrigin = '64% 73%';
      const retreat = front.animate([{ transform: 'scale(1)' }, { transform: 'scale(.363636)' }],
        { duration: 1050, easing: 'cubic-bezier(.42,0,.18,1)', fill: 'forwards' });
      signal.addEventListener('abort', () => retreat.cancel(), { once: true });
      await retreat.finished;
      retreat.cancel();
      return walk('valley');
    },
  };
}
