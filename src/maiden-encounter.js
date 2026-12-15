import posesUrl from './assets/maiden-poses.png';
import mistUrl from './assets/valley-mist.png';
import bubbleUrl from './assets/tang-speech-bubble.png';
import riceUrl from './assets/rice-bowl.png';

// Stage coordinates follow the 591 × 1182 continuation of the cave painting.
const WIDTH = 591;
const HEIGHT = 1182;
const END = 10.5;
const mix = (a, b, t) => a + (b - a) * t;
function ease(t, a, b) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// Isolate the painted parts once. Coordinates and pivot points are in the
// original pose sheet so the ink lines meet again exactly in the resting pose.
function cut(sheet, x, y, w, h, outline) {
  const part = document.createElement('canvas');
  part.width = w;
  part.height = h;
  const ctx = part.getContext('2d');
  ctx.translate(-x, -y);
  if (outline) ctx.clip(new Path2D(outline));
  ctx.drawImage(sheet, 0, 0);
  return (target, px = x, py = y, angle = 0) => {
    target.save();
    target.translate(px, py);
    target.rotate(angle);
    target.drawImage(part, x - px, y - py);
    target.restore();
  };
}

function makePuppet(sheet) {
  return {
    head: cut(sheet, 78, 20, 156, 158, 'M78 20H234V140L203 136L190 147H163L132 136L96 178H78Z'),
    startled: cut(sheet, 1208, 45, 166, 135, 'M1208 45H1374V161H1324L1304 166L1282 153H1241L1208 180Z'),
    smile: cut(sheet, 20, 693, 245, 256, 'M20 693H265V910L222 898L189 908L142 885L97 884L55 949H20Z'),
    bodice: cut(sheet, 94, 136, 206, 309,
      'M166 136L184 143L201 136L241 145L300 213V445H247L236 353H108L126 264L96 242L125 183L143 149Z'),
    sleeve: cut(sheet, 43, 215, 103, 188,
      'M43 218H136L130 266L114 356L111 403H95L85 373L74 377L69 403H43Z'),
    skirt: cut(sheet, 61, 348, 201, 311,
      'M104 348H236L243 410L262 519L235 649L182 637L178 616L151 655L61 636V537L100 481L105 429Z'),
    sash: cut(sheet, 6, 427, 116, 148, 'M121 427L107 464L70 497L49 560L6 575V471Z'),
    shoe: cut(sheet, 146, 608, 41, 68, 'M152 608L183 613L179 676H146Z'),
    flask: cut(sheet, 55, 372, 48, 69, 'M73 372H86L89 391L103 412L96 441H55V396L73 390Z'),
    // The third standing pose faces right on the sheet. Mirror the whole rig
    // toward the travellers, keeping the hands and their vessel together.
    robe: cut(sheet, 583, 227, 257, 439,
      'M583 251L650 227L701 287L735 470L750 574L781 621L840 634V666H583Z'),
    torso: cut(sheet, 628, 60, 202, 271,
      'M628 60H830V202L786 205L797 269L725 284L677 329L638 274Z'),
    sleeves: cut(sheet, 652, 204, 238, 244,
      'M658 297Q676 295 705 263Q720 249 741 264L790 249L790 204H890V448H704Z'),
    offering: cut(sheet, 583, 60, 306, 606,
      'M583 60H889V459H759L750 574L781 621L840 634V666H583Z'),
  };
}

function drawWalk(ctx, puppet, t, step, stride, bow) {
  const surprise = ease(t, 3, 3.22) - ease(t, 3.94, 4.27);
  const smile = ease(t, 4.02, 4.21) - ease(t, 5.38, 5.57);
  const sway = Math.sin(step) * stride;
  const lift = Math.abs(sway);
  ctx.save();
  ctx.translate(-170, -670);

  // Alternate foot contact. Each free foot rises under the hem before the
  // upper body transfers its weight. The hanging flask lags the arm swing.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (13 + 7 * sway), -Math.max(0, side * sway) * 21 - 3 * lift - (side === 1 ? 8 : 0));
    puppet.shoe(ctx, 166, 615, side * sway * .1);
    ctx.restore();
  }
  ctx.translate(5 * sway, -8 * lift + 6 * surprise);
  puppet.sash(ctx, 109, 450, .1 * Math.sin(step - .8) * stride + .04 * surprise);
  ctx.save();
  ctx.translate(173, 349);
  ctx.rotate(-.065 * surprise + .22 * bow + .023 * sway);
  ctx.translate(-173, -349);
  ctx.translate(122, 231);
  ctx.rotate(-.52 * bow + .045 * sway);
  ctx.translate(-122, -231);
  puppet.flask(ctx, 81, 375, .24 * Math.sin(step - .65) * stride - .1 * surprise + .3 * bow);
  puppet.sleeve(ctx);
  ctx.restore();
  puppet.skirt(ctx, 174, 362, .047 * sway);
  ctx.translate(173, 349 + 23 * bow);
  ctx.rotate(-.065 * surprise + .22 * bow + .023 * sway);
  ctx.translate(-173, -349);
  puppet.bodice(ctx);

  ctx.translate(183, 143);
  ctx.rotate(-.15 * surprise + .13 * smile + .025 * sway + .15 * bow);
  // Change the face at the peak of the turn, never superimpose two faces.
  if (surprise > .5) {
    ctx.scale(-.91, .91);
    ctx.translate(-1304, -160);
    puppet.startled(ctx);
  } else if (smile > .5) {
    ctx.scale(.54, .54);
    ctx.translate(-185, -901);
    puppet.smile(ctx);
  } else {
    ctx.translate(-183, -143);
    puppet.head(ctx);
  }
  ctx.restore();
}

function drawOffering(ctx, puppet, t) {
  const bend = ease(t, 6.14, 7.33);
  const extend = ease(t, 6.13, 6.88);
  const settle = ease(t, 7.12, 7.94);
  ctx.save();
  ctx.translate(-674, -654);
  if (settle === 1) {
    // Hold the untouched full pose, with no animated pieces left underneath.
    puppet.offering(ctx);
  } else {
    const angle = -.33 * (1 - bend) + .036 * (bend - settle);
    puppet.robe(ctx, 674, 611, .045 * (1 - bend));
    puppet.torso(ctx, 665, 279, angle);
    // The wrists compensate for the bow to keep the food jar upright.
    ctx.translate(-62 * (1 - extend), -12 * (extend - settle));
    puppet.sleeves(ctx, 696, 276, .055 * (1 - extend));
  }
  ctx.restore();
}

function paint(ctx, art, t) {
  const { puppet, mist, bubble, rice } = art;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const arrival = ease(t, .72, 3.22);
  const approach = ease(t, 4.85, 6.35);
  const turn = ease(t, 5.82, 6.24);
  const x = 546 - 184 * arrival - 92 * approach;
  const y = 823 + 110 * arrival + 105 * approach;
  const scale = .48 + .31 * arrival + .23 * approach;
  const step = Math.PI * (5 * arrival + 2 * approach);
  const stride = ease(t, .74, 1.12) - ease(t, 2.81, 3.19)
    + ease(t, 4.86, 5.23) - ease(t, 5.94, 6.32);

  ctx.save();
  // Keep the near rocks in front of her as she rounds the bend in the path.
  ctx.clip(new Path2D('M0 0H591V733L555 755L497 808L464 864L448 925L382 962L345 990L299 1052L244 1100H0Z'));
  ctx.globalAlpha = ease(t, .78, 1.64);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-scale, scale);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 123);
  shadow.addColorStop(0, '#684c3390');
  shadow.addColorStop(1, '#72513700');
  ctx.save();
  ctx.scale(1, .14);
  ctx.fillStyle = shadow;
  ctx.fillRect(-123, -123, 246, 246);
  ctx.restore();
  if (t < 6.16) drawWalk(ctx, puppet, t, step, stride, turn);
  else drawOffering(ctx, puppet, t);
  ctx.restore();
  ctx.restore();

  if (t < 3.3) {
    ctx.save();
    ctx.globalAlpha = .68 * (ease(t, 0, .9) - ease(t, 1.28, 3.3));
    ctx.drawImage(mist, 238 - 87 * t, 635 + 17 * t, 560, 192);
    ctx.drawImage(mist, 365 - 75 * t, 755 + 22 * t, 422, 142);
    ctx.restore();
  }
  if (t >= 8 && t < END) {
    const enter = ease(t, 8, 8.32);
    const leave = ease(t, 10, END);
    ctx.save();
    ctx.globalAlpha = enter * (1 - leave);
    ctx.translate(137, 320 + 22 * (1 - enter) - 13 * leave);
    ctx.scale(-1, 1);
    ctx.drawImage(bubble, 254, 259, 747, 747, -93, -92, 186, 186);
    ctx.scale(-1, 1);
    ctx.globalAlpha *= ease(t, 8.23, 8.58);
    ctx.drawImage(rice, -47, -62, 95, 95);
    ctx.restore();
  }
}

export function mountMaidenEncounter(stage, panel, signal, onHeld) {
  const images = [posesUrl, mistUrl, bubbleUrl, riceUrl].map(src => {
    const image = new Image();
    image.src = src;
    return image;
  });
  const canvas = document.createElement('canvas');
  canvas.className = 'maiden-encounter';
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '白骨精化身的少女走近师徒，俯身献饭');
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  let frame;
  let run = 0;

  function clear() {
    run += 1;
    cancelAnimationFrame(frame);
    canvas.remove();
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    delete canvas.dataset.state;
    stage.inert = false;
    stage.classList.remove('is-offering');
  }

  async function start() {
    if (canvas.isConnected || signal.aborted) return;
    const id = ++run;
    stage.classList.add('is-offering');
    stage.inert = true;
    panel.append(canvas);
    try {
      await Promise.all(images.map(image => image.decode()));
      if (id !== run) return;
      const [sheet, mist, bubble, rice] = images;
      const art = { puppet: makePuppet(sheet), mist, bubble, rice };
      const startTime = performance.now();
      function tick(now) {
        const t = Math.min(END, (now - startTime) / 1000);
        paint(ctx, art, t);
        if (t < END) frame = requestAnimationFrame(tick);
        else {
          canvas.dataset.state = 'held';
          stage.classList.remove('is-offering');
          stage.inert = false;
          onHeld();
        }
      }
      frame = requestAnimationFrame(tick);
    } catch (error) {
      if (id !== run) return;
      clear();
      console.error('少女献饭场景加载失败', error);
    }
  }

  stage.addEventListener('valley-aligned', start, { signal });
  document.querySelector('#reset').addEventListener('click', clear, { signal });
  signal.addEventListener('abort', clear, { once: true });
  return canvas;
}
