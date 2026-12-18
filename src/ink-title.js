function svgElement(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

// Brush paths uncover the actual calligraphy, one stroke at a time.
export async function writeInkTitle(stage, { className, viewBox, label, scale, lettering, glyphs }) {
  const title = svgElement('svg', {
    class: className, viewBox, role: 'img', 'aria-label': label,
  });
  const strokes = [];
  let delay = 0;
  for (const [letter, x, y, paths, pause = 80] of lettering) {
    const group = svgElement('g', { transform: `translate(${x} ${y}) scale(${scale}) translate(-50 -50)` });
    const mask = svgElement('mask', {
      id: `${className}-ink-${letter}`, maskUnits: 'userSpaceOnUse', x: -10, y: -10, width: 120, height: 120,
    });
    for (const [duration, width, guide] of paths) {
      const brush = svgElement('path', {
        d: guide, fill: 'none', stroke: 'white', 'stroke-width': width, 'stroke-linecap': 'round',
        'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 5', 'stroke-dashoffset': 3,
      });
      mask.append(brush);
      strokes.push({ brush, duration, delay });
      delay += duration;
    }
    group.append(mask, svgElement('path', { d: glyphs[letter], mask: `url(#${mask.id})` }));
    title.append(group);
    delay += pause;
  }
  stage.append(title);
  const writing = strokes.map(({ brush, duration, delay }) => brush.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { delay, duration, fill: 'forwards', easing: 'ease-in-out' },
  ));
  await Promise.all(writing.map(animation => animation.finished));
}
