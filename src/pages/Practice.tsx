import { useSearchParams } from "@solidjs/router";
import { createEffect, on, createMemo, createSignal, For, Match, Show, Switch, untrack } from "solid-js";
import { buildPractice, type Exercise } from "../curriculum/generator";
import { t } from "../i18n";
import { LAYOUTS, lower, strokeFor } from "../layouts";
import { keyName } from "../lib/format";
import Keyboard from "../components/Keyboard";
import ResultCard from "../components/ResultCard";
import Runner, { type RunResult } from "../components/Runner";
import Icon from "../components/Icon";
import { Button } from "../components/ui";
import { keyInsights, learnedChars, recordResult } from "../store/progress";
import { settings } from "../store/settings";

type Mode = "weak" | "daily" | "custom";

export default function Practice() {
  const [params, setParams] = useSearchParams();
  const mode = (): Mode => (["weak", "daily", "custom"].includes(params.mode as string) ? (params.mode as Mode) : "weak");
  const layout = () => LAYOUTS[settings.layout];
  const learned = createMemo(() => learnedChars(settings.layout));
  const insights = createMemo(() => keyInsights(settings.layout, learned()));
  const [selected, setSelected] = createSignal<Set<string>>(new Set());
  const [run, setRun] = createSignal<Exercise[] | null>(null);
  const [result, setResult] = createSignal<RunResult | null>(null);

  createEffect(on(() => settings.layout, () => {
    setRun(null);
    setResult(null);
    setSelected(new Set<string>());
  }, { defer: true }));

  const weights = (): Record<string, number> =>
    Object.fromEntries(
      insights().map((k) => {
        const slow = Math.max(0, k.weakness - Math.min(1, k.daysSince / 7) * 0.3);
        return [k.ch, mode() === "daily" ? k.weakness : slow];
      }),
    );

  const ranked = () =>
    Object.entries(weights())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

  // Keys the learner may pick: physical codes whose base character is already learned.
  const learnedCodes = createMemo(() => {
    const codes = new Set<string>();
    for (const ch of learned()) {
      const s = strokeFor(layout(), lower(layout(), ch));
      if (s && s.code !== "Space") codes.add(s.code);
    }
    return codes;
  });

  const custom = () => mode() === "custom";
  const focusCodes = createMemo(() => {
    if (custom()) return selected();
    const codes = new Set<string>();
    for (const [ch] of ranked()) {
      const stroke = strokeFor(layout(), ch);
      if (stroke) codes.add(stroke.code);
    }
    return codes.size ? codes : learnedCodes();
  });

  const toggle = (code: string) => {
    const next = new Set(selected());
    if (next.has(code)) next.delete(code);
    else next.add(code);
    setSelected(next);
  };

  const start = () => {
    const focus =
      mode() === "custom"
        ? [...selected()].map((code) => layout().keys[code]?.base).filter((ch): ch is string => !!ch && learned().includes(ch))
        : [];
    const w = untrack(weights);
    setResult(null);
    setRun(buildPractice(layout(), learned(), w, Date.now() & 0xffffff, focus));
  };

  const complete = (r: RunResult) => {
    recordResult({ layout: settings.layout, lesson: null, metrics: r.metrics, charStats: r.charStats, bigramMisses: r.bigramMisses });
    setRun(null);
    setResult(r);
  };

  const modes = [
    { id: "weak", icon: "target", title: "practice.weak", desc: "practice.weakDesc" },
    { id: "daily", icon: "repeat", title: "practice.daily", desc: "practice.dailyDesc" },
    { id: "custom", icon: "keyboard", title: "practice.custom", desc: "practice.customDesc" },
  ] as const;

  return (
    <div class="training flex flex-col gap-6" classList={{ studio: !!run() }}>
      <div class="studio-title">
        <h1 class="text-3xl font-extrabold tracking-tight">{t("practice.title")}</h1>
        <Show when={!run() && !result()}><div class="caption">{t("practice.sub")}</div></Show>
      </div>

      <Switch>
        <Match when={run()} keyed>
          {(ex) => <Runner layout={layout()} exercises={ex} visibility="faded" onComplete={complete} />}
        </Match>
        <Match when={result()}>
          {(r) => (
            <ResultCard
              layout={layout()}
              metrics={r().metrics}
              charStats={r().charStats}
              actions={
                <>
                  <Button onClick={start}>{t("result.practiceAgain")}</Button>
                  <Button variant="ghost" onClick={() => setResult(null)}>
                    {t("common.close")}
                  </Button>
                </>
              }
            />
          )}
        </Match>
        <Match when={true}>
          <div class="practice-workspace">
            <div class="mode-list">
              <For each={modes}>{m =>
                <button type="button" aria-pressed={mode() === m.id} onClick={() => setParams({ mode: m.id })}>
                  <Icon name={m.icon} size={22}/>
                  <span><strong>{t(m.title)}</strong><small>{t(m.desc)}</small></span>
                </button>}
              </For>
            </div>
            <section class="surface focus-panel">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2>{t(custom() ? "training.chosen" : ranked().length ? "training.focus" : "practice.learned")}</h2>
                <span class="caption">{t(`layouts.${settings.layout}`)}</span>
              </div>
              <div class="key-strip">
                <For each={[...focusCodes()]}>{code =>
                  <kbd>{keyName(layout(), layout().keys[code]?.base ?? code)}</kbd>}
                </For>
                <Show when={custom() && selected().size}>
                  <button onClick={() => setSelected(new Set<string>())}>{t("training.clear")}</button>
                </Show>
              </div>
              <Show when={custom() || !ranked().length}>
                <p class="caption mb-4">{t(custom() ? "practice.pickKeys" : "training.ready")}</p>
              </Show>
              <div class="board" classList={{ picking: custom() }}>
                <Keyboard layout={layout()} highlight={focusCodes()} clickable={learnedCodes()}
                  selected={custom() ? selected() : undefined} onKeyClick={custom() ? toggle : undefined} />
              </div>
              <div class="mt-6 flex flex-wrap items-center justify-between gap-4">
                <span class="caption">{t("practice.learned")} · {learnedCodes().size}</span>
                <button class="action" onClick={start} disabled={custom() && !selected().size}>
                  {t("training.practice")} <Icon name="arrow"/>
                </button>
              </div>
            </section>
          </div>
        </Match>
      </Switch>
    </div>
  );
}
