import { lower, strokeFor } from "../layouts";
import type { Layout } from "../layouts/types";
import { wordsFor } from "../words";

export type Phase = "ready" | "playing" | "paused" | "over";
export interface Enemy {
  lane: number;
  kind: "rock" | "scout" | "fighter";
  word: string;
  typed: number;
  y: number;
  speed: number;
}

export function createOrbit(layout: Layout, random = Math.random) {
  const pool = wordsFor(layout).filter(w => /^\p{L}{3,7}$/u.test(w) && [...w].every(c => strokeFor(layout, c)));
  const state = {
    phase: "ready" as Phase, score: 0, lives: 3, destroyed: 0, streak: 0,
    locked: -1, enemies: [] as Enemy[],
  };
  const wave = () => 1 + Math.floor(state.destroyed / 6);
  const multiplier = () => Math.min(5, 1 + Math.floor(state.streak / 10));
  const spawn = (lane: number, y: number, first = false): Enemy => {
    const limit = Math.min(7, 4 + Math.floor(wave() / 2));
    const available = pool.filter(w => w.length <= limit && !state.enemies.some(e => e.word[0] === w[0]));
    const word = available[Math.floor(random() * available.length)];
    const kinds = ["scout", "rock", "fighter"] as const;
    const kind = kinds[first ? lane : Math.floor(random() * kinds.length)];
    return { lane, kind, word, typed: 0, y, speed: (kind === "rock" ? .9 : 1) * Math.sqrt(4 / word.length) };
  };
  for (const lane of [0, 1, 2]) state.enemies.push(spawn(lane, [23, 12, 32][lane], true));

  function advance(seconds: number) {
    if (state.phase !== "playing") return;
    for (const enemy of state.enemies) {
      enemy.y += seconds * Math.min(19, 4.4 + wave() * .75) * enemy.speed;
      if (enemy.y < 79) continue;
      state.lives--;
      state.streak = 0;
      if (state.locked === enemy.lane) state.locked = -1;
      state.enemies[enemy.lane] = spawn(enemy.lane, 7);
      if (!state.lives) {
        state.phase = "over";
        break;
      }
    }
  }

  function fire(key: string) {
    if (state.phase === "paused" || state.phase === "over") return;
    const ch = lower(layout, key);
    const target = state.locked < 0
      ? state.enemies.find(e => e.word[0] === ch)
      : state.enemies[state.locked];
    if (!target || target.word[target.typed] !== ch) {
      state.streak = 0;
      return;
    }
    state.phase = "playing";
    state.locked = target.lane;
    state.score += 10 * multiplier();
    state.streak++;
    target.typed++;
    const destroyed = target.typed === target.word.length;
    if (destroyed) {
      state.destroyed++;
      state.score += 50;
      state.locked = -1;
      state.enemies[target.lane] = spawn(target.lane, 7);
    }
    return { lane: target.lane, y: target.y, destroyed };
  }
  return { state, wave, multiplier, advance, fire };
}
