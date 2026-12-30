import { Game } from "./chess/game.js";
const demo = [
  "e2e4",
  "e7e5",
  "g1f3",
  "b8c6",
  "f1c4",
  "f8c5",
  "c2c3",
  "g8f6",
  "d2d4",
  "e5d4",
  "c3d4",
  "c5b4",
  "b1c3",
  "f6e4",
];
export function replay(moves) {
  const g = new Game();
  const index = (s) => (8 - Number(s[1])) * 8 + "abcdefgh".indexOf(s[0]);
  for (const m of moves)
    if (
      !g.play(
        typeof m === "string" ? { from: index(m), to: index(m.slice(2)) } : m,
      )
    )
      throw Error("Invalid move");
  return g;
}

export const opening = replay(demo.slice(0, 8)),
  example = replay(demo);
function restoreSolo(saved) {
  if (
    !saved ||
    !Array.isArray(saved.moves) ||
    typeof saved.guided !== "boolean" ||
    !Number.isFinite(saved.duration) ||
    !Number.isInteger(saved.level) ||
    saved.level < 0 ||
    saved.level > 3 ||
    !["w", "b"].includes(saved.side)
  )
    return null;
  try {
    return replay(saved.moves).result ? null : saved;
  } catch {
    return null;
  }
}
export class Records {
  failed = false;

  archive = [];
  prefs = {
    coords: true,
    contrast: false,
    animation: true,
    sound: false,
    vibration: false,
    confirm: false,
  };
  constructor(env) {
    this.env = env;
    try {
      const data = JSON.parse(env.localStorage.getItem("roque.v1"));
      if (!data) return;
      for (const key of Object.keys(this.prefs))
        if (typeof data.prefs?.[key] === "boolean")
          this.prefs[key] = data.prefs[key];
      this.training = data.training;
      this.saved = restoreSolo(data.saved);
      if (Array.isArray(data.archive))
        this.archive = data.archive
          .slice(0, 30)
          .filter(
            (r) =>
              r?.result &&
              Array.isArray(r.moves) &&
              Number.isFinite(r.duration),
          );
    } catch {
      this.failed = true;
    }
  }
  persist() {
    try {
      this.env.localStorage.setItem(
        "roque.v1",
        JSON.stringify({
          prefs: this.prefs,
          training: this.training,
          saved: this.saved,
          archive: this.archive,
        }),
      );
      this.failed = false;
      return true;
    } catch {
      this.failed = true;
      return false;
    }
  }
  record(match, duration) {
    const { game, side, level, guided } = match;
    const entry = {
      moves: game.history.map(({ from, to, promotion }) => ({
        from,
        to,
        promotion,
      })),
      side,
      level,
      guided,
      duration,
      result: game.result,
    };
    if (match.computer) this.saved = game.result ? null : entry;
    if (game.result) {
      this.archive.unshift(entry);
      this.archive.length = Math.min(30, this.archive.length);
    }
    return this.persist();
  }
}
