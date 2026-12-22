import { describe, expect, it } from "vitest";
import { LAYOUT_IDS, LAYOUTS, strokeFor, upper } from "../layouts";
import { createOrbit } from "./orbit";

describe("Orbit typing game", () => {
  it.each(LAYOUT_IDS)("keeps targets unambiguous and typeable on %s", id => {
    const layout = LAYOUTS[id];
    const game = createOrbit(layout, () => .63);
    for (let i = 0; i < 24; i++) {
      const { enemies } = game.state;
      expect(new Set(enemies.map(e => e.word[0])).size).toBe(3);
      const enemy = enemies[i % 3];
      for (const ch of enemy.word) {
        expect(strokeFor(layout, ch)).toBeDefined();
        expect(game.fire(upper(layout, ch))?.lane).toBe(enemy.lane);
      }
      expect(game.state.locked).toBe(-1);
      expect(game.state.destroyed).toBe(i + 1);
    }
    expect(game.wave()).toBe(5);
    expect(game.multiplier()).toBe(5);
  });

  it("fires only on a match and retains the target after a typo", () => {
    const game = createOrbit(LAYOUTS["tr-q"], () => .25);
    const [first] = game.state.enemies;
    expect(game.fire("!")).toBeUndefined();
    expect(game.state.phase).toBe("ready");
    expect(game.fire(first.word[0])?.destroyed).toBe(false);
    expect(game.fire("!")).toBeUndefined();
    expect(game.state.score).toBe(10);
    expect(game.state.streak).toBe(0);
    expect(first.typed).toBe(1);
    expect(game.state.locked).toBe(0);
    for (const letter of first.word.slice(1)) game.fire(letter);
    expect(game.state.score).toBe(50 + first.word.length * 10);
  });

  it("pauses movement and scoring, loses shields and stops at zero", () => {
    const game = createOrbit(LAYOUTS["en-us"], () => .5);
    const enemy = game.state.enemies[0];
    game.fire(enemy.word[0]);
    game.state.phase = "paused";
    game.advance(60);
    expect(enemy.y).toBe(23);
    expect(game.fire(enemy.word[1])).toBeUndefined();
    game.state.phase = "playing";
    enemy.y = 78.99;
    game.advance(.1);
    expect(game.state.lives).toBe(2);
    expect(game.state.locked).toBe(-1);
    for (let i = 0; i < 300; i++) game.advance(.1);
    expect(game.state.phase).toBe("over");
    expect(game.state.lives).toBe(0);
    expect(game.fire(game.state.enemies[0].word[0])).toBeUndefined();
  });
});
