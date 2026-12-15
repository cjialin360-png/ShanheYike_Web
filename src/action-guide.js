import './action-guide.css';

const ring = document.createElement('span');
ring.className = 'action-guide';
ring.setAttribute('aria-hidden', 'true');
let current;
let timer;
let frame;

// Only an accepted change of step resets the clock. In particular, returning
// a misplaced piece to its original paper must not dismiss the hint.
export function guide(target, options = {}) {
  if (target && current?.target === target) {
    current.options = options;
    return;
  }
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  ring.remove();
  current = target ? { target, options } : null;
  if (current) timer = setTimeout(follow, 6000);
}

export function restartGuide() {
  const step = current;
  guide();
  if (step) guide(step.target, step.options);
}

function follow() {
  const { target, options } = current;
  if (!target.isConnected) return guide();

  // The game reparents picked-up pieces outside their original paper.
  // Track the destination while held, then the source again on a failed drop.
  const dropping = options.drop && target.closest('.is-dragging, .is-lifted');
  const point = dropping ? options.drop() : { target, ...options };
  const element = point?.target;
  const rect = element?.getBoundingClientRect();
  if (!rect?.width || !rect.height || element.closest('[inert], [hidden], :disabled')) {
    ring.remove();
  } else {
    const { x = .5, y = .5, size = 44 } = point;
    const cx = rect.left + rect.width * x;
    const cy = rect.top + rect.height * y;
    const diameter = Math.min(size, Math.max(36, innerWidth * .08));
    ring.style.width = diameter + 'px';
    ring.style.left = cx + 'px';
    ring.style.top = cy + 'px';
    if (!ring.isConnected) document.body.append(ring);
  }
  frame = requestAnimationFrame(follow);
}

// Pick an empty paper, preferring a layout that already places the party
// to the left of the peach scene. Other legal drops remain available.
export function guideFoliage(frame, stage) {
  const papers = [...stage.querySelectorAll('.scroll > .paper')];
  guide(frame, {
    x: .15, y: .16, size: 68,
    drop: () => {
      const forest = papers.findIndex(p => p.querySelector('.forest-floating-layer.is-placed'));
      const preferred = forest < 0 ? 2 : forest - 1;
      const free = papers.filter(p => !p.querySelector('.topic-image, .forest-floating-layer'));
      return { target: free.includes(papers[preferred]) ? papers[preferred] : free[0], size: 76 };
    },
  });
}
