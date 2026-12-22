import { createEffect, createSignal, For, on, onCleanup, onMount, Show } from "solid-js";
import Icon from "../components/Icon";
import Craft from "../game/Craft";
import { createOrbit, type Phase } from "../game/orbit";
import { t } from "../i18n";
import { LAYOUTS } from "../layouts";
import { playError, playTick } from "../lib/audio";
import { readJSON, writeJSON } from "../store/persist";
import { settings } from "../store/settings";
import "../game/orbit.css";

type Shot = { lane: number; y: number; destroyed: boolean };
const laneX = (lane: number) => 50 + (lane - 1) * 32;

export default function Orbit() {
  let game = createOrbit(LAYOUTS[settings.layout]);
  const recordKey = () => "orbit:" + settings.layout;
  const [record, setRecord] = createSignal(readJSON<number>(recordKey()) ?? 0);
  const snapshot = () => ({ ...game.state, enemies: [...game.state.enemies], wave: game.wave(), multiplier: game.multiplier() });
  const [scene, setScene] = createSignal(snapshot());
  const [shots, setShots] = createSignal<Shot[]>([]);
  const [warning, setWarning] = createSignal<"wrong" | "damage" | "">("");
  let field!: HTMLDivElement;
  let frame = 0;
  let last = 0;
  let warningTimer: number;
  const timers = new Set<number>();
  const sync = () => setScene(snapshot());
  const playing = () => scene().phase === "playing";
  const ready = () => scene().phase === "ready";
  const over = () => scene().phase === "over";
  const save = () => {
    if (game.state.score > record()) {
      setRecord(game.state.score);
      writeJSON(recordKey(), game.state.score);
    }
  };
  const warn = (kind: "wrong" | "damage") => {
    clearTimeout(warningTimer);
    setWarning(kind);
    if (settings.sound) playError();
    warningTimer = window.setTimeout(() => setWarning(""), 300);
  };
  const tick = (now: number) => {
    const lives = game.state.lives;
    game.advance(Math.max(0, Math.min(.1, (now - last) / 1000)));
    last = now;
    if (game.state.lives < lives) warn("damage");
    sync();
    if (playing()) frame = requestAnimationFrame(tick);
    else save();
  };
  const phase = (value: Phase) => {
    cancelAnimationFrame(frame);
    game.state.phase = value;
    sync();
    if (playing()) {
      field.focus({ preventScroll: true });
      field.scrollIntoView({ block: "nearest" });
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  const reset = () => {
    game = createOrbit(LAYOUTS[settings.layout]);
    setShots([]);
    setWarning("");
    setRecord(readJSON<number>(recordKey()) ?? 0);
    phase("ready");
  };
  createEffect(on(() => settings.layout, reset, { defer: true }));
  const pause = () => { if (playing()) phase("paused"); };
  const toggle = () => {
    if (playing()) return pause();
    if (over()) reset();
    phase("playing");
  };
  const handle = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing) return;
    if (event.target instanceof Element && event.target.closest("input,select,textarea,button,a,[contenteditable]")) return;
    if (event.key === "Enter" || (event.key === "Escape" && !ready() && !over())) {
      event.preventDefault();
      toggle();
      return;
    }
    if ((!playing() && !ready()) || !/^\p{L}$/u.test(event.key)) return;
    event.preventDefault();
    const wasReady = ready();
    const shot = game.fire(event.key);
    if (!shot) {
      warn("wrong");
      sync();
      return;
    }
    if (wasReady) phase("playing");
    if (settings.sound) playTick(shot.destroyed);
    save();
    setShots(prev => [...prev, shot]);
    const id = window.setTimeout(() => {
      setShots(prev => prev.filter(s => s !== shot));
      timers.delete(id);
    }, 410);
    timers.add(id);
    sync();
  };
  onMount(() => {
    field.focus({ preventScroll: true });
    const hide = () => { if (document.hidden) pause(); };
    window.addEventListener("keydown", handle);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hide);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      clearTimeout(warningTimer);
      timers.forEach(id => clearTimeout(id));
      window.removeEventListener("keydown", handle);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hide);
      save();
    });
  });

  return (
    <div class="orbit">
      <div class="orbit-title">
        <h1><Icon name="rocket" size={30}/>{t("game.title")}</h1>
        <span>{t(`layouts.${settings.layout}`)} · {t("game.record")} <b>{record()}</b></span>
      </div>
      <div class="arena" classList={{ running: playing(), damage: warning() === "damage" }}
        ref={field} tabIndex={-1} aria-label={t("game.title")}>
        <div class="hud">
          <span>{t("game.score")} <b>{scene().score}</b></span>
          <span>{t("game.wave")} <b>{scene().wave}</b></span>
          <span>{t("game.combo")} <b>×{scene().multiplier}</b></span>
          <span>{t("game.lives")} <b aria-label={String(scene().lives)}>{"◆".repeat(scene().lives)}{"◇".repeat(3 - scene().lives)}</b></span>
          <Show when={playing()}>
            <button aria-label={t("game.pause")} onClick={toggle}>Ⅱ</button>
          </Show>
        </div>
        <div class="cosmos">
          <div class="dust"/>
          <div class="planet"/>
          <div class="frontier"/>
          <For each={scene().enemies}>{e => {
            const enemy = () => scene().enemies[e.lane];
            return (
              <div class="intruder" classList={{ targeted: scene().locked === e.lane }}
                style={{ left: laneX(e.lane) + "%", top: enemy().y + "%" }}>
                <Craft kind={e.kind}/>
                <span class="word"><b>{e.word.slice(0, enemy().typed)}</b>{e.word.slice(enemy().typed)}</span>
              </div>
            );
          }}</For>
          <For each={shots()}>{s => <>
            <svg class="laser" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line x1="50" y1="87" x2={laneX(s.lane)} y2={s.y} stroke="#57ecff" stroke-width="3" vector-effect="non-scaling-stroke"/>
            </svg>
            <div class="burst" classList={{ kill: s.destroyed }} style={{ left: laneX(s.lane) + "%", top: s.y + "%" }}/>
          </>}</For>
          <div class="defender" style={{ transform: `translate(-50%,-50%) rotate(${scene().locked < 0 ? 0 : (scene().locked - 1) * 23}deg)` }}>
            <Craft kind="pilot"/>
          </div>
          <Show when={warning() === "wrong"}><div class="miss">{t("game.wrong")}</div></Show>
          <Show when={ready()}>
            <div class="launch-orbit">
              <p>{t("game.intro")}</p>
              <button class="action" onClick={toggle}>{t("game.start")} <Icon name="arrow"/></button>
            </div>
          </Show>
          <Show when={over() || scene().phase === "paused"}>
            <div class="orbit-dialog">
              <h2>{t(over() ? "game.over" : "game.paused")}</h2>
              <p>{t("game.score")} <b>{scene().score}</b> · {t("game.hits")} <b>{scene().destroyed}</b></p>
              <button class="action" onClick={toggle}>{t(over() ? "game.again" : "game.resume")} <Icon name="arrow"/></button>
            </div>
          </Show>
        </div>
      </div>
      <div class="orbit-note">
        <p>{t("game.guide")}</p>
        <span><kbd>Esc</kbd> {t("game.pause")}</span>
      </div>
    </div>
  );
}
