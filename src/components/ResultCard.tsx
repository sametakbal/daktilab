import { For, type JSX, Show } from "solid-js";
import type { CharStat } from "../engine/session";
import type { Metrics } from "../engine/metrics";
import { t } from "../i18n";
import type { Layout } from "../layouts/types";
import { formatDuration, keyName, pct, round } from "../lib/format";
import { PASS_ACCURACY } from "../store/progress";
import Icon from "./Icon";
import Stars from "./Stars";

interface ResultCardProps {
  layout: Layout;
  metrics: Metrics;
  charStats: Record<string, CharStat>;
  /** Lesson results show pass/fail and stars; practice results don't. */
  lesson?: { stars: number; targetWpm: number; newBest: boolean; unlocked: boolean };
  actions: JSX.Element;
  /** Label for the speed figure when it isn't plain WPM (e.g. correct words in a timed test). */
  scoreLabel?: string;
}

export default function ResultCard(props: ResultCardProps) {
  const passed = () => !props.lesson || props.lesson.stars > 0;
  const weakest = () =>
    Object.entries(props.charStats)
      .filter(([ch, s]) => ch !== " " && s.misses > 0)
      .sort((a, b) => b[1].misses - a[1].misses)
      .slice(0, 5);

  const goal = (label: string, value: number, target: number, suffix = "") => (
    <div class="goal" classList={{ achieved: value >= target }}>
      <div class="flex items-center justify-between gap-2">
        {label}
        <span>{t("training.target")} {target}{suffix}</span>
      </div>
      <strong>{Math.floor(value)}{suffix} {value >= target && <Icon name="check"/>}</strong>
      <div class="track"><div style={{ width: `${Math.min(100, value / target * 100)}%` }}/></div>
    </div>
  );

  return (
    <section class="surface outcome">
      <Show when={props.lesson} fallback={<div class="result-symbol"><Icon name={props.scoreLabel ? "speed" : "check"} size={32}/></div>}>
        {l => <div class="flex justify-center"><Stars count={l().stars} size="lg" animate /></div>}
      </Show>
      <h2>{t(props.lesson ? passed() ? "result.passed" : "result.failed" : props.scoreLabel ? "training.testDone" : "training.practiceDone")}</h2>
      <div class="badges">
        <Show when={props.lesson?.newBest}><span>{t("result.newBest")}</span></Show>
        <Show when={props.lesson?.unlocked}><span>{t("result.unlocked")}</span></Show>
      </div>
      <Show when={props.lesson && !passed()}>
        <p class="caption">{t("result.failedHint", { acc: PASS_ACCURACY, wpm: props.lesson!.targetWpm })}</p>
      </Show>
      <div class="goal-pair">
        <Show when={props.lesson} fallback={
          <>
            <div>{props.scoreLabel ?? t("metrics.wpmLong")}<strong>{round(props.metrics.wpm)}</strong></div>
            <div>{t("metrics.accuracy")}<strong>{pct(props.metrics.accuracy)}</strong></div>
          </>
        }>
          {l => <>
            {goal(t("metrics.wpm"), props.metrics.wpm, l().targetWpm)}
            {goal(t("metrics.accuracy"), props.metrics.accuracy, PASS_ACCURACY, "%")}
          </>}
        </Show>
      </div>
      <div class="result-meta">
        <span><Icon name="time" size={17}/>{t("metrics.time")} <b>{formatDuration(props.metrics.durationMs)}</b></span>
        <span>{t("metrics.errors")} <b>{props.metrics.errors}</b></span>
      </div>
      <Show when={weakest().length}>
        <div class="key-strip justify-center">
          <span class="caption">{t("result.weakest")}</span>
          <For each={weakest()}>{([ch, s]) =>
            <kbd>{keyName(props.layout, ch)} <small>×{s.misses}</small></kbd>}
          </For>
        </div>
      </Show>
      <div class="result-actions">{props.actions}</div>
    </section>
  );
}
