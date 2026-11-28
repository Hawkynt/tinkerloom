// Live maze on the hub page. Spec: docs/specs/site.md
import { generate, solve, canMove, daySeed } from "./maze.js";

const W = 14, H = 14, C = 30, PAD = 18;
const svg = document.querySelector("#board");
const status = document.querySelector("#status");
const solutionBtn = document.querySelector("#solution");
const packs = document.querySelector("#packs");
const NS = "http://www.w3.org/2000/svg";

let maze, path, showSolution = false, solved = false;

const px = (v) => PAD + v * C;
const centre = ([x, y]) => [px(x) + C / 2, px(y) + C / 2];
const el = (name, attrs) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

function newMaze(seed) {
  maze = generate(W, H, seed);
  path = [[0, 0]];
  solved = false;
  showSolution = false;
  solutionBtn.textContent = "Show solution";
  solutionBtn.setAttribute("aria-pressed", "false");
  status.textContent = "";
  status.classList.remove("solved");
  packs.classList.remove("highlight");
  drawWalls();
  drawPath();
}

function drawWalls() {
  svg.setAttribute("viewBox", `0 0 ${PAD * 2 + W * C} ${PAD * 2 + H * C}`);
  svg.replaceChildren();
  const walls = el("g", { class: "wall" });
  const line = (x1, y1, x2, y2) => walls.append(el("line", { x1, y1, x2, y2 }));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!(x === 0 && y === 0) && !canMove(maze, [x, y], [x, y - 1])) line(px(x), px(y), px(x + 1), px(y));
      if (!canMove(maze, [x, y], [x - 1, y])) line(px(x), px(y), px(x), px(y + 1));
    }
  }
  for (let x = 0; x < W - 1; x++) line(px(x), px(H), px(x + 1), px(H));
  line(px(W), px(0), px(W), px(H));
  svg.append(walls);
  const [ex, ey] = centre([W - 1, H - 1]);
  svg.append(el("path", { class: "marker", d: `M${PAD + C / 2 - 6},4 h12 l-6,9 z` }));
  svg.append(el("path", { class: "marker", d: `M${ex - 6},${ey + C / 2 + 4} h12 l-6,9 z` }));
  svg.append(el("polyline", { class: "solution", id: "solution-line", points: "" }));
  svg.append(el("polyline", { class: "thread", id: "thread", points: "" }));
  svg.append(el("circle", { class: "head", id: "head", r: 7 }));
}

function drawPath() {
  svg.querySelector("#thread").setAttribute("points", path.map((c) => centre(c).join(",")).join(" "));
  const [hx, hy] = centre(path.at(-1));
  const head = svg.querySelector("#head");
  head.setAttribute("cx", hx);
  head.setAttribute("cy", hy);
  svg.querySelector("#solution-line").setAttribute("points", showSolution ? solve(maze).map((c) => centre(c).join(",")).join(" ") : "");
}

function step(target) {
  if (solved) return;
  const cur = path.at(-1);
  const prev = path.at(-2);
  if (prev && prev[0] === target[0] && prev[1] === target[1]) path.pop();
  else if (canMove(maze, cur, target)) path.push(target);
  else return;
  drawPath();
  const end = path.at(-1);
  if (end[0] === W - 1 && end[1] === H - 1) {
    solved = true;
    status.textContent = `Solved in ${path.length - 1} moves. Want 24 more? The packs below are free.`;
    status.classList.add("solved");
    packs.classList.add("highlight");
  }
}

const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
svg.addEventListener("keydown", (e) => {
  const d = KEYS[e.key];
  if (!d) return;
  e.preventDefault();
  const [x, y] = path.at(-1);
  step([x + d[0], y + d[1]]);
});

function cellAt(evt) {
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX; pt.y = evt.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [Math.floor((p.x - PAD) / C), Math.floor((p.y - PAD) / C)];
}
let dragging = false;
svg.addEventListener("pointerdown", (e) => { dragging = true; svg.setPointerCapture(e.pointerId); step(cellAt(e)); });
svg.addEventListener("pointermove", (e) => { if (dragging) step(cellAt(e)); });
svg.addEventListener("pointerup", () => { dragging = false; });

document.querySelector("#new").addEventListener("click", () => newMaze(Math.floor(Math.random() * 2 ** 31)));
solutionBtn.addEventListener("click", () => {
  showSolution = !showSolution;
  solutionBtn.textContent = showSolution ? "Hide solution" : "Show solution";
  solutionBtn.setAttribute("aria-pressed", String(showSolution));
  drawPath();
});
document.querySelector("#print").addEventListener("click", () => window.print());

newMaze(daySeed());
// test hook (used by tools/e2e): exposes read-only state
window.tinkerloom = { solve: () => solve(maze), path: () => path.map((c) => [...c]), solved: () => solved };
