// Each stroke has its own ink outline and brush path. Separate masks keep
// crossing strokes hidden until the brush reaches them.
const lettering = [
  ['山', 575, 119, [
    [195, 'M44 8 Q56 10 53 23 L45 73',
      'M43 7 Q49 5 58 12 Q61 15 58 21 C53 33 51 54 47 71 L43 75 Q42 54 47 24 Q49 13 43 7Z M48 36 L44 66 L45 48Z'],
    [235, 'M17 42 Q23 46 19 62 L16 82 Q44 69 78 63',
      'M15 40 C26 44 26 48 24 56 L20 74 Q37 67 55 65 L77 61 L75 65 Q40 73 19 86 Q14 90 11 80 Q10 78 13 73 Q20 50 15 40Z M23 72 Q43 63 66 62 Q44 65 23 73Z'],
    [154, 'M78 32 Q89 37 83 49 Q77 75 72 78 L69 66',
      'M76 30 C83 30 92 36 89 43 C86 49 83 71 75 79 Q71 84 69 76 L68 65 L73 69 Q84 38 76 30Z M85 54 Q82 69 77 75Z'],
  ]],
  ['河', 569, 232, [
    [78, 'M13 10 Q26 13 23 23 L13 28',
      'M9 8 Q28 9 27 19 Q27 24 12 27 L19 22 Q21 20 9 8Z'],
    [72, 'M6 37 Q17 41 16 47 L10 49',
      'M4 35 Q20 37 20 45 Q20 50 9 49 L12 46Z'],
    [122, 'M6 70 L14 78 Q18 63 35 38',
      'M4 68 Q7 68 12 71 Q24 50 36 36 Q20 65 18 82 Q17 89 12 85 Q5 80 4 68Z M21 60 L13 74 L16 65Z'],
    [130, 'M29 27 Q62 18 92 15',
      'M27 25 C43 25 65 13 81 11 Q90 10 96 16 Q97 19 92 19 C68 18 49 27 36 30 Q32 30 27 25Z M41 22 L70 13 L58 18Z'],
    [76, 'M34 44 L39 66',
      'M32 42 Q41 43 42 49 L43 65 Q41 72 37 65Z'],
    [134, 'M38 46 L59 39 L55 59 L40 64',
      'M35 45 Q43 43 55 36 Q60 33 66 40 L59 56 Q64 59 57 61 L40 66 L39 61 L52 56 L55 43 L41 48Z'],
    [223, 'M74 21 Q80 27 75 59 Q73 81 69 90 L50 78',
      'M70 19 C82 21 83 27 81 35 C78 59 80 85 71 94 Q68 98 63 91 L47 77 Q64 84 66 81 C71 74 78 27 70 19Z M79 53 L78 73 L75 83Z'],
  ]],
  ['异', 314, 192, [
    [121, 'M29 20 L65 10 L56 31',
      'M27 19 Q44 15 59 7 Q66 4 72 12 L58 32 L53 30 L59 15 Q45 22 34 23Z'],
    [85, 'M28 37 L59 28',
      'M26 36 Q47 28 55 25 Q62 24 63 30 L30 40Z'],
    [168, 'M25 22 Q31 24 26 40 Q22 57 70 42 Q81 40 78 27',
      'M23 21 Q35 23 32 31 Q29 37 30 42 C33 46 62 43 72 36 L77 23 Q80 34 85 39 Q88 46 66 49 C30 55 17 53 22 38 Q27 26 23 21Z M29 51 Q46 54 66 49 Q50 55 29 51Z'],
    [133, 'M7 67 Q52 55 94 54',
      'M4 65 C23 65 58 51 82 50 Q90 49 97 56 Q96 59 88 58 C69 55 35 62 15 71 Q11 72 4 65Z M18 64 L46 56 L23 64Z'],
    [126, 'M38 53 Q44 77 11 93',
      'M34 52 Q47 54 42 65 Q36 86 8 94 Q35 75 36 59Z'],
    [144, 'M62 48 Q68 51 64 70 L61 97',
      'M57 47 Q72 47 69 59 Q67 69 64 89 L60 99 Q55 92 59 72 Q64 51 57 47Z'],
  ]],
  ['客', 311, 322, [
    [72, 'M43 4 L54 13',
      'M40 3 Q56 2 57 11 L53 17 Q47 14 40 3Z'],
    [73, 'M19 19 L12 35',
      'M19 16 Q24 29 15 37 Q8 40 9 31Z'],
    [135, 'M21 25 Q55 18 82 17 L69 30',
      'M18 24 Q47 17 74 12 Q82 11 90 20 Q76 25 65 32 L75 20 Q56 20 26 28Z'],
    [90, 'M44 27 Q42 37 22 48',
      'M40 26 Q50 27 46 33 Q37 44 19 49 Q38 35 40 26Z'],
    [171, 'M39 39 L62 32 Q45 60 5 74',
      'M37 37 L58 29 Q64 26 69 33 C56 51 28 70 3 74 Q37 57 54 37 Q43 42 37 40Z M19 68 L34 59 L24 66Z'],
    [147, 'M34 44 Q62 57 94 64',
      'M31 44 Q38 42 53 50 C72 58 83 59 98 61 Q90 68 76 68 Q70 69 58 60Z M53 49 Q73 57 87 58 L69 56Z'],
    [76, 'M30 69 L36 92',
      'M28 67 Q38 68 38 74 L40 92 Q37 98 33 91Z'],
    [133, 'M35 71 L65 65 L57 87',
      'M32 70 Q46 67 61 61 Q68 59 72 66 L60 89 L54 86 L60 70 L37 74Z'],
    [90, 'M36 90 L64 85',
      'M34 88 L57 82 Q64 81 67 87 Q48 88 38 93Z'],
  ]],
];

function svgElement(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

export async function writeOpeningTitle(stage) {
  const title = svgElement('svg', {
    class: 'opening-title', viewBox: '0 0 1000 563', role: 'img', 'aria-label': '山河异客',
  });
  const strokes = [];
  let delay = 0;
  for (const [letter, x, y, paths] of lettering) {
    const group = svgElement('g', { transform: `translate(${x} ${y}) scale(1.16)` });
    title.append(group);
    for (const [duration, guide, ink] of paths) {
      const id = `title-ink-${strokes.length}`;
      const mask = svgElement('mask', {
        id, maskUnits: 'userSpaceOnUse', x: -10, y: -10, width: 120, height: 120,
      });
      const brush = svgElement('path', {
        d: guide, fill: 'none', stroke: 'white', 'stroke-width': 22, 'stroke-linecap': 'round',
        'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 5', 'stroke-dashoffset': 3,
      });
      mask.append(brush);
      group.append(mask, svgElement('path', { d: ink, mask: `url(#${id})` }));
      strokes.push({ brush, duration, delay });
      delay += duration;
    }
    delay += letter === '河' ? 180 : 80;
  }
  stage.append(title);
  const writing = strokes.map(({ brush, duration, delay }) => brush.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { delay, duration, fill: 'forwards', easing: 'ease-in-out' },
  ));
  await Promise.all(writing.map(animation => animation.finished));
}
