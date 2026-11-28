// Word search core (port of products/puzzles/puzzles/wordsearch.py). Spec: docs/specs/site.md
import { mulberry32 } from "./maze.js";

const ALL = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
export const LEVEL_DIRS = { easy: ALL.slice(0, 2), medium: ALL.slice(0, 4), hard: ALL };
const MAP = { "Ä": "AE", "Ö": "OE", "Ü": "UE", "ß": "SS", "ẞ": "SS" };
const A_Z = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function normalise(word) {
  let out = "";
  for (const ch of word) {
    const up = ch === "ß" ? "ß" : ch.toUpperCase();
    if (MAP[up]) out += MAP[up];
    else if (up >= "A" && up <= "Z") out += up;
  }
  return out;
}

export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export class PlacementError extends Error {}

export function generateWordSearch(words, n, level = "medium", seed = 1, attempts = 600) {
  const rnd = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const dirs = LEVEL_DIRS[level] || LEVEL_DIRS.medium;
  const seen = new Set(), clean = [], display = [];
  for (const w of words) {
    const c = normalise(w);
    if (!c || seen.has(c)) continue;
    seen.add(c); clean.push(c);
    display.push(w.trim().split(/\s+/).map(normalise).filter(Boolean).join(" "));
  }
  const grid = Array.from({ length: n }, () => Array(n).fill(""));
  const placements = {};
  for (const w of [...clean].sort((a, b) => b.length - a.length)) {
    let placed = false;
    for (let t = 0; t < attempts && !placed; t++) {
      const [dr, dc] = pick(dirs);
      const r = Math.floor(rnd() * n), c = Math.floor(rnd() * n);
      const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
      if (er < 0 || ec < 0 || er >= n || ec >= n) continue;
      let ok = true;
      for (let i = 0; i < w.length && ok; i++) { const g = grid[r + i * dr][c + i * dc]; ok = g === "" || g === w[i]; }
      if (!ok) continue;
      for (let i = 0; i < w.length; i++) grid[r + i * dr][c + i * dc] = w[i];
      placements[w] = { r, c, dr, dc };
      placed = true;
    }
    if (!placed) throw new PlacementError(`Couldn't fit ${w} in a ${n}×${n} grid. Make the grid bigger or remove it.`);
  }
  for (const row of grid) for (let i = 0; i < n; i++) if (!row[i]) row[i] = pick(A_Z);
  return { grid, placements, words: clean, display, level, n };
}
