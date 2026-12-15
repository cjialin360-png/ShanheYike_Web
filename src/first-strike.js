const { sin, cos, PI } = Math;
const mix = (a, b, f) => a + (b - a) * f;
function step(t, a, b) {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
const pulse = (t, a, b, c) => step(t, a, b) - step(t, b, c);
const blink = (t, at) => Math.abs(t - at) < .067;
const riderEyes = [[355, 179, 17], [425, 192, 10]];

function halo(c, x, y, rx, ry, color, opacity) {
  if (opacity <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  c.globalAlpha *= opacity;
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, color);
  shade.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = shade;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

function mist(c, art, x, y, width, alpha = 1, direction = 1) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(direction, 1);
  c.drawImage(art.cloud, -width / 2, -width * .2, width, width * .4);
  c.restore();
}

// Cloud curls follow the moving centre with a phase lag. The nearer curl
// covers the ankles, keeping the character grounded as the cloud rises.
function ride(c, art, x, y, size, t, motion, cloudWidth, vapor) {
  mist(c, art, x - size * .07, y, cloudWidth, vapor, -1);
  art.rider(c, x, y, size, motion);
  mist(c, art, x + sin(t * 3) * 9, y - 7, cloudWidth * .72, vapor, -1);
}

export function paintDeparture(c, art, t, start) {
  const dock = step(t, 0, .48);
  const look = pulse(t, .22, .82, 1.56);
  const bend = pulse(t, .66, 1.13, 1.66);
  const lift = step(t, 1.05, 2.5);
  const fly = step(t, 1.94, 4.86);
  const wind = sin(5 * t) * lift;
  const x = 298 + fly * 588;
  const y = 1016 + 14 * bend - lift * 109 - fly * 264 + wind * 7;
  const size = 486 - fly * 53;
  const w = mix(start.w, 358, dock);
  const cy = mix(start.y, y + 6, dock);
  const cx = mix(start.x, x, dock);
  halo(c, 298, 1020, 145, 22, '#745530', .23 * (1 - lift));
  mist(c, art, x - fly * 236, y + 20, 410, .38 * pulse(t, 1.88, 3.35, 4.87), -1);
  mist(c, art, cx, cy, w, 1, 1);
  art.rider(c, x, y, size, {
    facing: .957, head: .23 * look - .082 * lift,
    lean: .034 * bend + .093 * fly, rise: 1 - .065 * bend,
    scarf: .21 * fly + wind * .059, ribbon: .17 * lift + .06 * wind,
    blink: blink(t, .75) || blink(t, 2.31) ? riderEyes : null,
    wrist: -.13 * look + .08 * bend, foot: .17 * bend, heel: -.13 * bend,
  });
  mist(c, art, cx - 7, cy - 10, w * .74, step(t, .19, .65), -1);
}

function witnesses(c, a, t) {
  const turn = step(t, .35, 2.1);
  const notice = step(t, 4.3, 5.06);
  const intervene = step(t, 9.67, 11.1);
  const recoil = pulse(t, 18.51, 19.08, 20.65);
  const help = step(t, 19.05, 20.82);
  const settle = step(t, 21.87, 23.72);
  const breath = sin(t * 3.5) * .006 * (1 - settle);
  const look = step(t, 4.14, 5.43) - step(t, 6.36, 7.76);

  // Sha keeps his position behind the horse, then comes to Tang's side.
  const sx = 138 - 29 * turn + 86 * help;
  const sy = 953 + 41 * turn + 20 * help;
  const brace = pulse(t, 19.13, 19.49, 19.94);
  if (t < 19.46) {
    a.watch(c, sx, sy, 603 - turn * 71, {
      head: -.2 * look + .04 * notice, lean: .022 * sin(3 * t) * turn - .04 * recoil + .09 * brace,
      rise: 1 + breath - .1 * brace, face: t > 8.5 ? a.vigilant : null,
      blink: blink(t, 3.65) ? [[168, 156, 6]] : null,
    });
  } else if (t < 22.1) {
    a.steady(c, sx + 8, sy, 508, { facing: -1, lean: .11 * help, rise: 1 + breath - .05 * brace });
  } else {
    a.ready(c, sx - 53, sy, 512, { lean: .04 * (1 - settle), rise: 1 + breath });
  }

  // The party makes room on the path. Tang steps down behind Bajie.
  const tx = 353 - 51 * turn + 28 * intervene + 17 * help;
  const ty = 983 + 12 * turn - 27 * intervene + 55 * help;
  const bow = pulse(t, 1.33, 2.44, 3.95);
  const dismount = step(t, 1.09, 1.43);
  if (dismount < 1) {
    c.save();
    c.globalAlpha *= 1 - dismount;
    a.mounted(c, tx - 31 * turn, ty, 615 - turn * 80, { head: .14 * turn, lean: -.04 * turn });
    c.restore();
  }
  if (t < 9.92) {
    const reach = step(t, 9.61, 10.16);
    c.save();
    c.globalAlpha *= dismount;
    a.prayer(c, tx - 39 * (1 - dismount), ty, 557, { head: .105 * bow - .18 * look, lean: .064 * bow + .09 * reach,
      face: t > 4.88 ? a.alarm : null, rise: 1 + breath - .04 * pulse(t, 1.14, 1.45, 1.84) });
    c.restore();
  } else if (t < 18.91) {
    const tug = pulse(t, 10.2, 10.86, 11.58) + pulse(t, 12, 12.58, 13.73);
    a.stop(c, tx, ty, 555, { lean: .036 * tug - .11 * recoil, arm: -.17 * tug + .05 * sin(t * 4), rise: 1 + breath });
  } else if (t < 22.27) {
    a.shock(c, tx, ty, 525, { lean: -.13 * recoil + .038 * sin(t * 8) * (1 - help), rise: .96 + breath });
  } else {
    a.stern(c, tx, ty, 542, { head: -.07 + .14 * settle, face: a.frown, rise: 1 + breath });
  }

  const leanIn = step(t, .36, 3.78) - step(t, 4.23, 5.48);
  const hop = sin(PI * step(t, 4.3, 5.09));
  const px = 267 + 171 * leanIn - 96 * notice + 11 * intervene + 16 * help;
  const stretch = pulse(t, .34, .61, .99);
  const py = 1133 - 58 * leanIn - 60 * hop + 10 * recoil - 16 * stretch;
  halo(c, px, py + 6, 138, 14, '#653f2f', turn * .29);
  if (t > .59 && t < 4.65) {
    a.impatient(c, px, py - 12 * Math.abs(sin(t * 4)), 552 + 38 * stretch - 55 * notice, {
      lean: .102 * leanIn, head: .081 * sin(t * 4), foot: .24 * sin(t * 5), rise: 1 + breath });
  } else {
    a.startled(c, px, py, 603 - 115 * turn, { lean: -.11 * hop + .058 * recoil - .042 * stretch,
      head: -.18 * look + .09 * settle, hand: -.18 * recoil + .19 * settle,
      blink: blink(t, 5.1) || blink(t, 14.57) ? [[1324, 134, 8], [1351, 126, 6]] : null,
      face: t > 22.96 ? a.angry : null, rise: 1 + breath });
  }
  mist(c, a, 584 - 390 * turn, 892 - 83 * turn, 716, pulse(t, .64, 1.25, 2.14) * .82);
}

// Only Wukong's golden gaze reveals this silhouette.
function apparition(c, a, x, y, h, opacity, t) {
  if (opacity <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(.075 * sin(t * 3.6));
  c.globalAlpha *= opacity;
  halo(c, 0, 0, h * .45, h * .56, '#805253', .34);
  c.drawImage(a.spirit, -h * .272, -h / 2, h * .544, h);
  c.restore();
}

function maiden(c, a, t) {
  const offer = pulse(t, .12, 2.04, 4.95);
  const alert = step(t, 4.37, 5.82);
  const retreat = step(t, 8.48, 10.26);
  const back = step(t, 13.72, 17.48);
  const dissolve = step(t, 18.54, 18.95);
  const x = 270 - 23 * offer + 49 * retreat + 90 * back;
  const y = 1038 - 67 * retreat - 51 * back;
  const glimpse = step(t, 7.48, 8.12) - step(t, 8.66, 9.45);
  apparition(c, a, 362, 485 - glimpse * 68, 619, .71 * glimpse, t);
  halo(c, x, y, 126, 17, '#684c33', .49 * (1 - dissolve));
  if (t < 8.66) {
    const pull = step(t, 8.27, 8.79);
    a.bow(c, x + 47 * pull, y, 612, { facing: -1, lean: -.035 * offer + .067 * alert + .133 * pull,
      head: .094 * offer - .18 * alert, hand: -.1 * offer + .045 * alert,
      face: t > 5.19 ? a.glance : null, rise: 1 + sin(t * 3) * .005 });
  } else if (dissolve < 1) {
    const flinch = pulse(t, 8.57, 9, 9.62) + pulse(t, 17, 18.53, 19.12);
    c.save();
    c.globalAlpha *= 1 - dissolve;
    a.fear(c, x, y - 9 * sin(4 * PI * back), 587 - 48 * back, {
      lean: .065 * flinch - .013 * sin(t * 3), head: -.105 * flinch + .085 * sin(t * 2),
      ribbon: .24 * flinch + .073 * sin(t * 4) });
    c.restore();
  }
  // The cloud blooms at the impact point, then unwinds into the valley.
  if (t < 18.54 || t >= 22.8) return;
  const drift = step(t, 18.62, 22.8);
  const opacity = dissolve * (1 - step(t, 19.1, 22.8));
  c.save();
  c.translate(x - 32 - 92 * drift, y - 260 - 334 * drift);
  halo(c, 0, 0, 188 + drift * 128, 340, '#fff6e9', .92 * opacity);
  c.rotate(-.45 + .36 * drift);
  mist(c, a, 14 + 174 * drift, -83 - 88 * drift, 337 + 132 * dissolve, opacity * .69);
  c.rotate(.63);
  mist(c, a, -48 - 125 * drift, 85 + 56 * drift, 409 + 126 * drift, opacity * .65, -1);
  c.rotate(-.29);
  mist(c, a, 0, 0, 323 + 99 * dissolve + 168 * drift, opacity);
  c.restore();
}

function eyes(c, x, y, intensity) {
  if (intensity <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  halo(c, x, y, 46, 27, '#ff8812', intensity * .62);
  halo(c, x, y, 81, 4, '#ffc34c', intensity * .93);
  halo(c, x, y, 13, 8, '#ffff9b', intensity);
  c.restore();
}

function brushArc(c, t, x, y) {
  const power = pulse(t, 18.34, 18.64, 19.02);
  if (!power) return;
  c.save();
  c.translate(x, y);
  c.rotate(-.71 + step(t, 18.36, 18.84) * 1.83);
  for (let i = 0; i < 8; i++) {
    c.globalAlpha = power * (.68 - .077 * i);
    c.fillStyle = i < 2 ? '#68452b' : '#f7cc76';
    c.beginPath();
    const r = 423 - 8 * i;
    c.arc(0, 0, r, -2.61 + .11 * i, -.09);
    c.arc(0, 0, r - 8 + i, -.09, -2.61 + .11 * i, true);
    c.fill();
  }
  c.restore();
}

function monkeyReturn(c, a, t, edge) {
  if (t < 3.95) return;
  const approach = step(t, 3.95, 6.95);
  const land = step(t, 6.35, 7.49);
  const brake = pulse(t, 6.56, 7.09, 7.52);
  const look = step(t, 7.15, 7.93);
  const recoil = pulse(t, 9.55, 10.22, 10.96);
  const restrained = pulse(t, 10.49, 11.16, 12.83);
  const prepare = step(t, 13.51, 14.16);
  const jump = step(t, 14.55, 18.78);
  const fall = step(t, 17.37, 18.85);
  const settle = step(t, 19.19, 20.78);
  const wind = sin(t * 5);
  const x = -164 + 676 * approach + 27 * look + restrained * 18
    + 46 * recoil - prepare * 17 + (edge - 342) * jump - 52 * settle;
  const ground = 976 - 34 * jump - 48 * settle;
  const y = 552 - 69 * sin(PI * approach) + (ground - 552) * land;
  const h = 333 + 140 * approach + 36 * land;

  if (t < 7.08) {
    mist(c, a, x - 210, y + 16, 540, .45 * (1 - land), -1);
    ride(c, a, x, y, h, t, {
      scarf: .24 + .12 * wind, ribbon: .22 + .13 * wind,
      lean: .085 * (1 - approach) - .08 * brake, head: .08 * approach,
      rise: 1 - .08 * brake, wrist: .14 * brake, blink: blink(t, 6.1) ? riderEyes : null,
    }, h * .78, 1);
    return;
  }
  halo(c, x, ground + 4, 121, 20, '#633d2a', .33 * (1 - sin(PI * jump)));
  if (t < 9.64) {
    const angle = -.065 + .081 * look - .087 * step(t, 9.19, 9.66);
    const eyeX = x + (48 * cos(angle) + 411 * sin(angle)) * h / 497;
    const eyeY = y + (48 * sin(angle) - 411 * cos(angle)) * h / 497;
    a.scout(c, x, y, h, { lean: angle, foot: -.18 * look, scarf: .13 * wind });
    eyes(c, eyeX, eyeY, pulse(t, 7.13, 7.81, 8.95));
  } else if (t < 14.01) {
    a.stand(c, x, ground, h, { lean: .088 * recoil - .026 * restrained + .012 * wind + .155 * prepare,
      head: .082 * recoil - .13 * restrained, face: a.fierce, scarf: .092 * wind,
      rise: 1 - .32 * prepare });
  } else if (t < 14.76) {
    const compress = pulse(t, 14.01, 14.45, 14.76);
    a.crouch(c, x, ground, h, { lean: -.08 * compress, rise: 1.1 - .26 * compress });
  } else if (t < 18.54) {
    // Take-off and touchdown share a parabolic path across both scrolls.
    const arc = 4 * jump * (1 - jump);
    const lift = step(t, 14.74, 15.11);
    const feet = ground - 315 * arc - 68 * lift * (1 - fall);
    mist(c, a, x - 172, feet + 4, 434, .52 * arc, -1);
    a.leap(c, x, feet, h, { lean: -.19 + .21 * jump + .31 * fall + .39 * (1 - lift),
      scarf: .16 * wind, foot: -.29 * arc, rise: .74 + .26 * lift });
    mist(c, a, x - 49, feet, 306, .68 * arc, -1);
  } else if (t < 19.61) {
    const follow = step(t, 18.54, 18.98);
    a.sweep(c, x + 17, ground - 64 * (1 - fall), h, {
      facing: -1, lean: .38 - .53 * follow + .27 * settle, rise: .89 + .11 * settle });
  } else {
    a.stand(c, x, ground, h, { lean: .07 * (1 - settle), head: -.083 * sin(PI * settle),
      scarf: .12 * wind * (1 - step(t, 22.9, 25)) });
  }

  // The low mist overlaps the change from airborne to grounded poses.
  mist(c, a, x - 45, y - 163, 542, pulse(t, 6.86, 7.09, 7.54), -1);
  mist(c, a, x - 132, ground - 32, 498, pulse(t, 14.31, 14.79, 15.5), -1);
  brushArc(c, t, x + 18, ground - 304);
}

export function paintStrike(c, a, t, origin) {
  c.save();
  c.beginPath();
  c.rect(0, 0, 591, 1182);
  c.clip();
  witnesses(c, a, t);
  c.restore();
  c.save();
  c.translate(origin, 0);
  c.beginPath();
  c.rect(0, 0, 591, 1182);
  c.clip();
  maiden(c, a, t);
  c.restore();
  monkeyReturn(c, a, t, origin);
}

export { step, pulse, mix, halo, mist };
