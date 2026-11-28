// Word search maker page. Spec: docs/specs/site.md
import { generateWordSearch, hashSeed } from "./wordsearch.js";

const $ = (s) => document.querySelector(s);
const form = $("#form"), err = $("#error"), answersBtn = $("#answers");
const NS = "http://www.w3.org/2000/svg";
const HELP = {
  easy: "Words run left to right and top to bottom.",
  medium: "Adds diagonals going down.",
  hard: "Words run in all eight directions, including backwards.",
};
let current = null, showAnswers = false;

const parseWords = (text) => text.split(/[\n,;]+/).map((w) => w.trim()).filter(Boolean);
const level = () => form.querySelector('input[name="l"]:checked').value;

function drawGrid(svg, ws, highlight) {
  const C = 30, P = 4, n = ws.n;
  svg.setAttribute("viewBox", `0 0 ${n * C + 2 * P} ${n * C + 2 * P}`);
  svg.replaceChildren();
  if (highlight) {
    for (const [w, { r, c, dr, dc }] of Object.entries(ws.placements)) {
      const x1 = P + (c + 0.5) * C, y1 = P + (r + 0.5) * C;
      const x2 = P + (c + dc * (w.length - 1) + 0.5) * C, y2 = P + (r + dr * (w.length - 1) + 0.5) * C;
      const l = document.createElementNS(NS, "line");
      Object.entries({ x1, y1, x2, y2, class: "hl", "stroke-width": C * 0.72 }).forEach(([k, v]) => l.setAttribute(k, v));
      svg.append(l);
    }
  }
  ws.grid.forEach((row, r) => row.forEach((ch, c) => {
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", P + (c + 0.5) * C);
    t.setAttribute("y", P + (r + 0.5) * C + C * 0.2);
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-size", C * 0.56);
    t.textContent = ch;
    svg.append(t);
  }));
}

function render() {
  const title = $("#title").value.trim() || "Word search";
  $("#sheet-title").textContent = title;
  $("#key-title").textContent = `${title}: answers`;
  drawGrid($("#grid"), current, showAnswers);
  drawGrid($("#key-grid"), current, true);
  $("#list").replaceChildren(...[...current.display].sort().map((w) => Object.assign(document.createElement("li"), { textContent: w })));
}

function make() {
  const words = parseWords($("#words").value), n = Number($("#size").value), l = level();
  $("#level-help").textContent = HELP[l];
  if (!words.length) { err.textContent = "Add at least one word."; return; }
  try {
    current = generateWordSearch(words, n, l, hashSeed(`${words.join(",")}|${n}|${l}`));
    err.textContent = "";
    render();
    const q = new URLSearchParams({ w: words.join(","), s: n, l, t: $("#title").value.trim() });
    history.replaceState(null, "", `?${q}`);
  } catch (e) {
    err.textContent = e.message;
  }
}

form.addEventListener("submit", (e) => { e.preventDefault(); make(); });
form.querySelectorAll('input[name="l"]').forEach((r) => r.addEventListener("change", () => { $("#level-help").textContent = HELP[level()]; }));
answersBtn.addEventListener("click", () => {
  showAnswers = !showAnswers;
  answersBtn.textContent = showAnswers ? "Hide answers" : "Show answers";
  answersBtn.setAttribute("aria-pressed", String(showAnswers));
  if (current) render();
});
$("#print").addEventListener("click", () => window.print());

// restore from URL
const q = new URLSearchParams(location.search);
if (q.get("w")) $("#words").value = q.get("w").split(",").join("\n");
if (q.get("s") && [...$("#size").options].some((o) => o.value === q.get("s"))) $("#size").value = q.get("s");
if (["easy", "medium", "hard"].includes(q.get("l"))) form.querySelector(`input[name="l"][value="${q.get("l")}"]`).checked = true;
if (q.get("t")) $("#title").value = q.get("t");
make();

window.tinkerloomWS = { state: () => current && JSON.parse(JSON.stringify(current)) };
