import rider from './assets/peach-rider.png';
import monkey from './assets/wukong-poses.png';
import maiden from './assets/maiden-poses.png';
import monk from './assets/tang-poses.png';
import pig from './assets/bajie-poses.png';
import sand from './assets/wujing-poses.png';
import guard from './assets/wujing-gestures.png';
import demon from './assets/spirit.png';
import mist from './assets/valley-mist.png';

// Coordinates are registered to the original ink sheets. Each pose has a
// ground contact, a reference height and optional independently pivoted parts.
export function pose(sheet, box, contact, outline, joints = {}) {
  const [x, y, w, h] = box;
  const [foot, ground, size] = contact;
  const base = document.createElement('canvas');
  base.width = w;
  base.height = h;
  const ctx = base.getContext('2d');
  ctx.translate(-x, -y);
  if (outline) ctx.clip(new Path2D(outline));
  ctx.drawImage(sheet, 0, 0);

  const pieces = Object.entries(joints).map(([name, [px, py, d, overlap = 24]]) => {
    const clip = new Path2D(d);
    const part = document.createElement('canvas');
    part.width = w;
    part.height = h;
    const ink = part.getContext('2d');
    ink.translate(-x, -y);
    ink.clip(clip);
    ink.drawImage(base, x, y);
    ctx.save();
    ctx.clip(clip);
    ctx.clearRect(x, y, w, h);
    // Leave painted fabric under the joint so a bent limb cannot expose
    // a triangle of the landscape along its hinge.
    ctx.beginPath();
    ctx.arc(px, py, overlap, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(sheet, 0, 0);
    ctx.restore();
    return { name, px, py, part };
  });

  return (c, left, feet, height, motion = {}) => {
    const scale = height / size;
    c.save();
    c.translate(left, feet);
    c.rotate(motion.lean || 0);
    c.scale(scale * (motion.facing || 1), scale * (motion.rise ?? 1));
    c.translate(-foot, -ground);
    for (const {name, px, py, part} of pieces) {
      c.save();
      c.translate(px, py);
      c.rotate(motion[name] || 0);
      if (name !== 'head' || !motion.face) c.drawImage(part, x - px, y - py);
      c.restore();
    }
    if (motion.walk) {
      // Keep the upper robe joined at the hips while the two hems alternate.
      const [hip, split, phase, left = x, right = x + w] = motion.walk;
      const legHeight = y + h - hip;
      c.drawImage(base, 0, 0, w, hip - y, x, y, w, hip - y);
      // The staff, when present, stays straight down to its tip.
      if (left > x) c.drawImage(base, 0, hip - y, left - x, legHeight, x, hip, left - x, legHeight);
      if (right < x + w) {
        const width = x + w - right;
        c.drawImage(base, right - x, hip - y, width, legHeight, right, hip, width, legHeight);
      }
      for (const side of [-1, 1]) {
        const edge = side < 0 ? left : split;
        const width = side < 0 ? split - left : right - split;
        c.save();
        c.translate(edge, hip);
        c.transform(1, 0, side * phase * .24, 1 - Math.max(0, side * phase) * .085, 0, 0);
        c.drawImage(base, edge - x, hip - y - 1, width, legHeight + 1, 0, -1, width, legHeight + 1);
        c.restore();
      }
    } else {
      c.drawImage(base, x, y);
    }
    if (joints.head && (motion.face || motion.blink)) {
      const [hx, hy] = joints.head;
      c.translate(hx, hy);
      c.rotate(motion.head || 0);
      if (motion.face) motion.face(c);
      if (motion.blink) {
        c.translate(-hx, -hy);
        for (const [ex, ey, r] of motion.blink) {
          c.fillStyle = '#eac19d';
          c.beginPath();
          c.ellipse(ex, ey, r, r * .57, 0, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#694432';
          c.lineWidth = r * .19;
          c.beginPath();
          c.moveTo(ex - r, ey);
          c.quadraticCurveTo(ex, ey + .42 * r, ex + r, ey);
          c.stroke();
        }
      }
    }
    c.restore();
  };
}

function expression(sheet, box, pivot, outline, height) {
  const draw = pose(sheet, box, pivot, outline);
  return c => draw(c, 0, 0, height);
}

export async function loadCast() {
  const [flight, sun, girl, tang, zhu, sha, hands, spirit, cloud] = await Promise.all(
    [rider, monkey, maiden, monk, pig, sand, guard, demon, mist].map(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    })
  );
  return {
    cloud, spirit,
    angry: expression(zhu, [841, 670, 320, 258], [1018, 885, 207],
      'M841 683H1127V788L1161 818V856L1104 886L1062 914L1004 894L968 865L909 871L865 843L857 803L841 783Z', 129),
    fierce: expression(sun, [762, 638, 304, 281], [931, 852, 241],
      'M765 638H1065L1026 793L1002 824L970 904L892 873L843 847L785 793Z', 89),
    glance: expression(girl, [884, 686, 236, 240], [1027, 876, 204],
      'M884 686H1120V867L1075 891L1011 911L965 853L884 879Z', 120),
    alarm: expression(tang, [792, 560, 252, 300], [971, 811, 246],
      'M792 560H1044V816L1002 820L983 845L942 805L915 776L856 820L887 751L844 677Z', 102),
    frown: expression(tang, [1180, 558, 234, 286], [1336, 802, 242],
      'M1180 558H1414V813L1366 816L1351 839L1297 787L1221 806L1258 739Z', 106),
    vigilant: expression(sha, [303, 640, 274, 263], [478, 850, 215],
      'M303 640H577V830L534 832L512 873L464 854L432 867L405 819L354 791L303 778Z', 117),
    rider: pose(flight, [0, 0, 660, 1188], [381, 1144, 1122], null, {
      head: [333, 269, 'M0 0H660V247L448 248L413 276L371 286L350 304L282 275L242 235H0Z', 56],
      scarf: [99, 448, 'M0 423L99 441L140 441L113 480L93 531L126 645H0Z', 34],
      ribbon: [212, 771, 'M0 690H209L226 809L196 869L137 957H0Z', 43],
      wrist: [529, 417, 'M471 435V246H660V441L564 442Z', 32],
      foot: [287, 949, 'M140 914L262 940L307 958L357 938L340 1188H140Z', 54],
      heel: [408, 946, 'M357 938L401 950L459 926L561 1188H340Z', 49],
    }),
    stand: pose(sun, [8, 76, 260, 546], [128, 613, 522],
      'M8 76H268V226L234 280L243 445H218V622H8Z', {
        head: [125, 165, 'M50 76H196V148L125 174L69 190Z'],
        scarf: [208, 202, 'M193 170H281V241L218 218Z'],
      }),
    scout: pose(sun, [240, 135, 330, 485], [410, 612, 497],
      'M256 266L295 244L339 135H570V290L489 336L449 442L464 520L500 552V620H240V350L272 279L254 310Z', {
        scarf: [288, 277, 'M244 258L296 256L293 289L254 357L244 353Z'],
        foot: [324, 499, 'M264 475L334 488L371 517L311 612H260Z', 43],
      }),
    crouch: pose(sun, [454, 280, 376, 344], [637, 599, 514],
      'M469 429L538 411L541 280H702L726 315H759V414L830 478V624H510L503 519L506 503L454 491Z'),
    leap: pose(sun, [1040, 0, 408, 560], [1267, 548, 519],
      'M1040 0H1448V560H1160L1175 390L1144 337L1126 321L1137 275L1066 233L1110 149L1040 137Z', {
        scarf: [1325, 154, 'M1307 134L1448 112V185L1347 183L1314 158Z'],
        foot: [1254, 465, 'M1192 446L1256 465L1323 467V560H1192Z', 48],
      }),
    sweep: pose(sun, [737, 80, 433, 555], [954, 624, 515],
      'M737 187L803 138L910 80H1029L1065 248L1126 302L1098 336L1168 403V635H843L830 491L797 434L833 402L750 398L774 328L737 299Z'),
    bow: pose(girl, [583, 60, 306, 606], [674, 654, 600],
      'M583 60H889V459H759L750 574L781 621L840 634V666H583Z', {
        head: [754, 180, 'M654 60H835V202L770 201L752 190L739 172L664 167Z', 15],
        hand: [791, 273, 'M791 266L791 204H890V311L803 298L803 286L790 286Z', 18],
      }),
    fear: pose(girl, [1096, 39, 349, 626], [1247, 646, 600],
      'M1096 458L1150 332L1175 221L1206 39H1445V523L1366 550L1328 612L1238 665H1122V537L1158 490H1096Z', {
        head: [1305, 161, 'M1180 40H1405V178L1343 149L1319 166L1283 157L1203 191Z'],
        ribbon: [1215, 398, 'M1096 451L1160 425L1206 386L1199 449L1140 482L1096 508Z'],
      }),
    mounted: pose(tang, [0, 10, 440, 540], [220, 550, 540],
      'M0 10H440V337L406 410V550H0Z', {
        head: [208, 110, 'M139 10H268V143L208 116L167 106Z'],
      }),
    prayer: pose(tang, [967, 11, 219, 537], [1086, 535, 507],
      'M1004 11H1186V548H967V278L1004 214Z', {
        head: [1110, 119, 'M1004 11H1185V141L1110 133L1082 100L1042 116Z', 10],
      }),
    stop: pose(tang, [655, 19, 339, 526], [779, 537, 512],
      'M655 19H994V274L939 408L904 545H655Z', {
        arm: [865, 225, 'M851 157L995 129V375L858 375L856 257L864 221Z', 50],
      }),
    shock: pose(tang, [1185, 15, 351, 538], [1360, 540, 510],
      'M1185 376L1224 232L1294 15H1536V553H1185Z'),
    stern: pose(tang, [405, 10, 247, 536], [532, 535, 510],
      'M405 546L424 343L453 168L478 10H652V546Z', {
        head: [548, 119, 'M450 10H580V133L547 135L509 105L480 113Z'],
      }),
    impatient: pose(zhu, [294, 75, 306, 554], [453, 617, 556],
      'M302 129L353 75H600V314L593 432L554 493L553 530L585 531L580 566L558 605L523 629H296V399L317 351L314 284L294 207Z', {
        head: [445, 200, 'M296 75H497V171L490 198L462 224L418 202L296 220Z', 35],
        foot: [384, 531, 'M310 507L409 538L383 629H310Z'],
      }),
    startled: pose(zhu, [1120, 74, 328, 574], [1284, 648, 574],
      'M1165 74H1448V648H1124V490L1138 370L1165 317Z', {
        head: [1300, 199, 'M1165 74H1448V213L1344 207L1322 195L1296 190L1165 232Z', 19],
        hand: [1367, 312, 'M1352 309L1386 301L1435 274L1450 344L1385 342Z', 22],
      }),
    watch: pose(sha, [0, 10, 268, 610], [134, 620, 610],
      'M0 10H210V192L251 252L266 313V610H0Z', {
        head: [145, 201, 'M65 110L118 90H220V209L160 202L134 208L102 202L78 176L65 154Z', 31],
      }),
    ready: pose(hands, [1055, 0, 370, 605], [1234, 590, 580],
      'M1055 0H1425V605H1126L1073 468L1112 354L1055 383Z'),
    steady: pose(hands, [442, 9, 558, 571], [711, 567, 551],
      'M442 9H1000V427L884 418L915 580H542L520 454L489 412L442 367Z'),
  };
}
