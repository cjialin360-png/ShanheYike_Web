import left2 from './assets/valley-left-2.webp';
import left1 from './assets/valley-left-1.webp';
import right1 from './assets/valley-right-1.webp';
import right2 from './assets/valley-right-2.webp';
import apology from './assets/wukong-apology.webp';
import disciples from './assets/disciples-reunion.webp';
import { pose } from './ink-actors.js';
import { step, pulse, mix, halo, mist } from './first-strike.js';

// The two original paintings stay in place. Moving the joined pair selects
// a different four-paper window on the same six-part mountain range.
const valley = [left2, left1, null, null, right1, right2];

async function picture(src) {
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.src = src;
  await img.decode();
  return img;
}

export async function prepareReunion(papers, slot) {
  const views = valley.slice(2 - slot, 6 - slot);
  const [sun, friends, panels] = await Promise.all([
    picture(apology), picture(disciples),
    Promise.all(views.map(src => src && picture(src))),
  ]);
  return {
    cast: reunionCast(sun, friends),
    reveal() {
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1650;
      return Promise.all(panels.map((img, i) => {
        if (!img) return;
        img.className = 'valley-extension';
        papers[i].append(img);
        return img.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration, easing: 'ease-in-out',
        }).finished;
      }));
    },
  };
}

// Contact points refer to the shoes or, for the three low poses, the knees.
// The hands, head and cuffs pivot within the painted outlines of each pose.
function reunionCast(sun, friends) {
  return {
    explain: pose(sun, [77, 0, 378, 510], [261, 497, 490], null, {
      head: [251, 112, 'M157 0H320V95L257 119L208 102H157Z'],
      arm: [350, 198, 'M335 182L395 119H455V217L350 217Z', 29],
      hand: [160, 220, 'M77 218L157 200L180 248L116 322H77Z', 25],
    }),
    ache: pose(sun, [577, 47, 344, 459], [727, 493, 493], null, {
      scarf: [696, 127, 'M577 49H702L690 159L643 261L577 242Z', 25],
    }),
    kneel: pose(sun, [1081, 104, 342, 390], [1289, 479, 494], null, {
      scarf: [1186, 225, 'M1081 155H1180L1200 252L1137 349H1081Z', 26],
    }),
    plead: pose(sun, [132, 545, 289, 458], [305, 987, 500], null, {
      head: [289, 655, 'M170 545H331V635L305 663L273 664L231 653H170Z'],
      scarf: [212, 771, 'M132 759H227L210 812L171 897H132Z'],
    }),
    bowLow: pose(sun, [511, 720, 460, 286], [849, 963, 507]),
    offer: pose(sun, [1041, 501, 397, 519], [1198, 1001, 496], null, {
      head: [1220, 593, 'M1141 501H1292V587L1232 604L1192 586L1141 592Z'],
      arm: [1292, 664, 'M1275 621L1306 554H1438V700L1303 709Z', 38],
      scarf: [1147, 665, 'M1041 604L1132 623L1158 671L1117 756H1041Z'],
    }),
    curious: pose(friends, [115, 0, 292, 503], [267, 487, 469], null, {
      head: [263, 141, 'M156 0H364V154L270 143L215 124H156Z', 20],
    }),
    accuse: pose(friends, [68, 527, 407, 490], [243, 1000, 467], null, {
      head: [246, 652, 'M115 527H327V662L279 667L216 647L115 642Z', 26],
      arm: [369, 665, 'M358 643L396 598H475V690L386 701L374 680Z', 27],
    }),
    support: pose(friends, [524, 12, 458, 492], [719, 488, 465], null, {
      head: [797, 129, 'M664 12H886V157L823 161L772 125L736 103H664Z', 22],
      hand: [898, 226, 'M878 210L946 179H982V290L913 268Z', 19],
    }),
    invite: pose(friends, [514, 508, 415, 506], [644, 1002, 479], null, {
      head: [734, 604, 'M596 508H821V635L755 635L703 604L661 581H596Z'],
      arm: [830, 684, 'M804 673L873 628H928V707L815 701Z'],
    }),
    inspect: pose(friends, [1077, 0, 316, 492], [1235, 480, 481], null, {
      head: [1300, 126, 'M1214 0H1393V175L1329 151L1284 118L1243 110Z', 17],
    }),
    accept: pose(friends, [941, 493, 538, 527], [1217, 1007, 511], null, {
      head: [1257, 571, 'M1188 493H1315V593L1280 594L1247 568L1209 577Z', 16],
      arm: [1341, 622, 'M1322 616L1377 565H1426V626L1369 625L1336 640Z', 17],
      tail: [1054, 763, 'M941 726L1065 713L1040 791L999 987H941Z', 42],
    }),
  };
}

const { sin, abs, PI } = Math;
const still = 19;
const fade = still + 2;
export const reunionDuration = fade + 1.8;

// Adjacent drawings share a contact point. Only blend the two poses around
// a change of gesture, with live joint motion on either side of it.
function sequence(c, t, poses) {
  // Hold the first pose even if the frame precedes its first keyframe.
  let index = poses.length - 1;
  while (index > 0 && poses[index][0] > t) index--;
  const [at, draw, blend = .19] = poses[index];
  if (index === 0 || t >= at + blend) return draw();
  const amount = step(t, at, at + blend);
  const alpha = c.globalAlpha;
  c.globalAlpha = alpha * (1 - amount);
  poses[index - 1][1]();
  c.globalAlpha = alpha * amount;
  draw();
  c.globalAlpha = alpha;
}

function walk(t, start, from, to) {
  const [x, y, h] = from;
  const [end, ground, size] = to;
  const distance = Math.hypot(end - x, ground - y);
  const p = step(t, start, start + 1.45 + distance / 545);
  const weight = Math.min(1, p * 9, (1 - p) * 9);
  const stride = sin(PI * p * Math.ceil(distance / 135)) * weight;
  return {
    x: mix(x, end, p), y: mix(y, ground, p) - 9 * abs(stride),
    h: mix(h, size, p), stride, weight, direction: end < x ? -1 : 1,
  };
}

function bajie(c, a, b, t, start, ground) {
  const { x, y, h, stride, direction, weight } = walk(t, .12,
    [start + 198, 1133, 488], [301, ground, 507]);
  const peer = pulse(t, 4.05, 5.66, 7.27);
  const accuse = pulse(t, 7.15, 7.76, 8.42) + pulse(t, 8.42, 8.85, 9.62);
  const shrink = pulse(t, 10.16, 10.64, 12.3);
  const ease = step(t, 14.78, 16.2);
  const breath = .006 * sin(t * 3.2);
  halo(c, x, y + 6, 138, 14, '#653f2f', .29);
  sequence(c, t, [
    [0, () => a.startled(c, x, y, h, {
      face: a.angry, head: .09 - .14 * step(t, 0, .45), hand: .19, rise: 1 + breath,
    })],
    [.3, () => a.startled(c, x, y, h, {
      facing: direction, walk: [495, 1312, stride], hand: .18 * stride,
      lean: .056 * weight * direction, head: .075 * stride, rise: 1 + breath,
    })],
    [3.84, () => b.curious(c, x, y, h, {
      lean: .083 * peer, head: .13 * peer - .14 * step(t, 6, 7.2), rise: 1 + breath,
    })],
    [7.18, () => b.accuse(c, x, y, h, {
      lean: .057 * accuse, head: -.05 + .097 * accuse, arm: .2 - .39 * accuse, rise: 1 + breath,
    })],
    [10.2, () => a.startled(c, x, y, h, {
      head: -.1 * shrink + .13 * step(t, 11.9, 13.6), lean: -.092 * shrink, hand: .17 * shrink,
      rise: 1 + breath - .045 * shrink,
    })],
    [13.95, () => b.curious(c, x, y, h, {
      head: .08 - .32 * ease + .053 * sin(t * 3), lean: .055 * ease, rise: 1 + breath,
    })],
  ]);
}

function wujing(c, a, b, t, start, edge, ground) {
  const { x, y, h, stride, weight, direction } = walk(t, .46,
    [start + 142, 1014, 512], [edge + 361, ground, 552]);
  const reach = pulse(t, 4.73, 5.99, 7.75);
  const glance = pulse(t, 7.46, 8.17, 9.5);
  const nod = pulse(t, 13.17, 14.7, 15.86);
  const lift = pulse(t, 15.92, 16.86, 18.07);
  const breath = .005 * sin(t * 2.6);
  const sx = x + reach * 39 - 51 * step(t, 7.05, 8.61) - 49 * step(t, 12.78, 14.22);
  halo(c, sx, y + 4, 139, 20, '#66412d', .28 * step(t, 0, .63));
  sequence(c, t, [
    [0, () => a.ready(c, x, y, h, { lean: .032 * step(t, 0, .7), rise: 1 + breath })],
    [.53, () => a.ready(c, x, y, h, {
      facing: direction, walk: [449, 1230, stride], lean: .043 * weight * direction, rise: 1 + breath,
    })],
    [3.24, () => a.ready(c, x, y, h, { lean: .08 * reach, rise: 1 + breath })],
    [4.71, () => b.support(c, sx, y, h, {
      lean: .128 * reach, head: .085 * reach - .1 * glance, hand: -.27 * reach, rise: 1 + breath - .04 * reach,
    })],
    [7.72, () => a.ready(c, sx, y, h, { facing: -1, lean: -.063 * glance, rise: 1 + breath })],
    [9.17, () => a.watch(c, sx, y, h + 32, {
      face: a.vigilant, lean: .058 * step(t, 9.4, 11.75), head: .19 * step(t, 10, 12.5), rise: 1 + breath,
    })],
    [13.02, () => b.invite(c, sx, y, h, {
      lean: .091 * nod + .039 * lift, head: .105 * nod - .149 * lift,
      arm: .01 - .21 * lift + .18 * nod, rise: 1 + breath,
    })],
  ]);
}

function master(c, a, b, t, start, edge, ground) {
  const { x, y, h, stride, direction, weight } = walk(t, .32,
    [start + 347, 1023, 542], [edge + 224, ground, 564]);
  const bend = pulse(t, 5.23, 6.36, 7.94);
  const doubt = pulse(t, 7.35, 8.13, 9.2);
  const chant = step(t, 9.06, 9.85) - step(t, 11.79, 12.71);
  const relent = step(t, 13.63, 15.41);
  const mount = step(t, 15.58, 16.84);
  const take = step(t, 17.31, 18.88);
  const tx = x + mount * 74;
  const breath = .005 * sin(t * 2.9);
  halo(c, tx, y + 3, 118 + 135 * mount, 17, '#604831', .32 * step(t, 0, .55));
  sequence(c, t, [
    [0, () => a.stern(c, x, y, h, { head: .07 - .085 * step(t, 0, .76), face: a.frown })],
    [.43, () => a.stern(c, x, y, h, {
      facing: direction, head: .035 * stride, walk: [443, 534, stride * .58, 405, 596],
      lean: .035 * direction * weight, face: a.frown, rise: 1 + breath,
    })],
    [4.1, () => a.stern(c, x, y, h, { head: .18 * bend, face: a.frown, rise: 1 + breath })],
    [5.24, () => b.inspect(c, x, y, h, {
      lean: .063 * bend, head: .12 * bend - .085 * doubt, rise: 1 + breath - .041 * bend,
    })],
    [7.52, () => a.stern(c, x, y, h, { facing: -1, face: a.alarm, lean: .051 * doubt, head: -.069 * doubt })],
    [8.98, () => a.prayer(c, x, y, h, {
      head: .059 * chant + .037 * sin(t * 8) * chant, lean: .047 * chant, rise: 1 + breath,
    })],
    [12.27, () => a.stop(c, tx, y, h, {
      lean: .055 * (1 - relent), arm: .28 - .43 * pulse(t, 12.3, 12.94, 14.33) + .18 * relent,
      rise: 1 + breath,
    })],
    [15.23, () => a.prayer(c, tx, y - 115 * mount, h, { head: .11 * (1 - mount), rise: 1 + breath })],
    [16.03, () => b.accept(c, tx, y, 561, {
      head: .078 * take, arm: -.12 * take, tail: .095 * sin(t * 4), rise: .992 + breath + .008 * mount,
    }), .37],
  ]);
  mist(c, a, tx - 35, y - 127, 744, .81 * pulse(t, 15.74, 16.28, 17.13));
}

function wukong(c, a, b, t, start, edge, ground) {
  const { x, y, h, stride, weight } = walk(t, 0,
    [start + 128, 894, 509], [edge + 278, ground, 503]);
  const gesture = pulse(t, 4.11, 4.89, 5.71) + pulse(t, 5.9, 6.47, 7.24);
  const object = pulse(t, 7.5, 8.36, 9.55);
  const pain = pulse(t, 9.38, 10.05, 10.48) + pulse(t, 10.48, 11.04, 11.59) + pulse(t, 11.59, 12, 12.45);
  const knees = step(t, 10.33, 10.98);
  const bow = pulse(t, 13.18, 14.12, 15.32);
  const rise = step(t, 15.32, 16.37);
  const offer = step(t, 16.63, 18.85);
  const wx = x - 48 * offer + 57 * bow;
  const wind = sin(4.4 * t);
  halo(c, wx, y + 4, 121 + bow * 120, 20, '#633d2a', .33);
  sequence(c, t, [
    [0, () => a.stand(c, x, y, h, {
      walk: [452, 132, stride * .76, 67], lean: .055 * weight, scarf: .1 * wind, head: -.074 * weight,
    })],
    [3.94, () => b.explain(c, x, y, h, {
      facing: -1, head: .11 * gesture - .125 * object, lean: -.056 * gesture + .05 * object,
      hand: -.16 * gesture, arm: .31 - .42 * gesture - .45 * object, rise: 1 + .006 * wind,
    })],
    [9.52, () => b.ache(c, x, y, h, {
      facing: -1, lean: -.11 * pain, rise: 1 - .064 * pain - .18 * knees, scarf: -.088 * wind,
    })],
    [10.67, () => b.kneel(c, x, y, h, {
      facing: -1, lean: -.125 * pain, rise: 1 - .055 * pain + .2 * (1 - knees), scarf: .076 * wind,
    })],
    [12.22, () => b.plead(c, x, y, h, {
      facing: -1, head: .27 * bow - .06 * rise, lean: -.39 * bow, rise: 1 - .16 * bow + .098 * rise,
      scarf: .06 * wind,
    })],
    [13.68, () => b.bowLow(c, wx, y, h, { rise: 1.41 - .46 * bow, lean: .083 * (1 - bow) }), .16],
    [14.58, () => b.plead(c, x, y, h, {
      facing: -1, head: .25 * bow, lean: -.39 * bow - .075 * rise, rise: 1 - .16 * bow + .098 * rise,
      scarf: .045 * wind,
    })],
    [15.87, () => b.offer(c, wx, y - 6 * sin(PI * offer), h, {
      facing: -1, rise: .83 + .17 * rise, lean: -.071 * offer, head: .083 * offer - .053 * rise,
      arm: .34 - .46 * offer, scarf: .064 * wind, walk: [882, 1183, .73 * sin(PI * offer * 2)],
    })],
  ]);
  // A restrained golden glint follows the fillet during the chant.
  if (pain > 0) {
    const bandY = y - h * mix(.76, .62, knees) + pain * 33;
    halo(c, x - 98 - pain * 43, bandY, 113, 44, '#ffc141', .71 * pain);
  }
}

// Chapter 27, after the first encounter. Foot heights follow the path on
// each of the six possible backgrounds, even when the action starts at an end.
const path = [1014, 1077, 1029, 947, 1080, 997];
export function paintReunion(c, a, b, elapsed, edges, slot) {
  const t = Math.min(still, elapsed);
  const ground = path.slice(2 - slot, 6 - slot);
  c.save();
  c.globalAlpha *= 1 - step(elapsed, fade, reunionDuration);
  // On the middle layout Tang follows the bend towards the foreground
  // as he mounts, bringing the fruit up towards his palm.
  const approach = slot === 1 ? step(t, 15.25, 17.68) : 0;
  wujing(c, a, b, t, edges[slot], edges[1], Math.max(ground[1] - 34, ground[2] - 70));
  master(c, a, b, t, edges[slot], edges[2], ground[2] + 107 * approach);
  bajie(c, a, b, t, edges[slot], ground[0] + 42);
  wukong(c, a, b, t, edges[slot + 1], edges[3], ground[3] + 16 - 87 * approach);
  c.restore();
}
