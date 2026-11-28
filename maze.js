// Maze core shared by the page and the node tests. Spec: docs/specs/site.md
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const daySeed = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

const key = ([ax, ay], [bx, by]) => (ax < bx || (ax === bx && ay < by) ? `${ax},${ay}|${bx},${by}` : `${bx},${by}|${ax},${ay}`);

export function generate(w, h, seed) {
  const rnd = mulberry32(seed), open = new Set(), seen = new Set(["0,0"]), stack = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack.at(-1);
    const options = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < w && ny < h && !seen.has(`${nx},${ny}`));
    if (!options.length) { stack.pop(); continue; }
    const n = options[Math.floor(rnd() * options.length)];
    open.add(key([x, y], n));
    seen.add(`${n[0]},${n[1]}`);
    stack.push(n);
  }
  return { w, h, open };
}

export function canMove(m, a, b) {
  const [ax, ay] = a, [bx, by] = b;
  if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return false;
  if (bx < 0 || by < 0 || bx >= m.w || by >= m.h) return false;
  return m.open.has(key(a, b));
}

export function solve(m) {
  const goal = `${m.w - 1},${m.h - 1}`, prev = new Map([["0,0", null]]), q = [[0, 0]];
  while (q.length) {
    const c = q.shift();
    if (`${c[0]},${c[1]}` === goal) break;
    const [x, y] = c;
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const k = `${n[0]},${n[1]}`;
      if (!prev.has(k) && canMove(m, c, n)) { prev.set(k, c); q.push(n); }
    }
  }
  const path = [];
  for (let c = [m.w - 1, m.h - 1]; c; c = prev.get(`${c[0]},${c[1]}`)) path.push(c);
  return path.reverse();
}
