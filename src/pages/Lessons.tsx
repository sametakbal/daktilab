import { A } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { curriculum, type Stage } from "../curriculum/generator";
import { t } from "../i18n";
import { LAYOUT_IDS, LAYOUTS } from "../layouts";
import { lessonTitle, pct, round } from "../lib/format";
import Icon from "../components/Icon";
import Stars from "../components/Stars";
import { isUnlocked, layoutProgress, nextLesson, PASS_ACCURACY } from "../store/progress";
import { setSettings, settings } from "../store/settings";

export default function Lessons() {
  const layout = () => LAYOUTS[settings.layout];
  const stages = createMemo(() => curriculum(layout()));
  const records = () => layoutProgress(settings.layout).lessons;
  const next = createMemo(() => nextLesson(settings.layout));
  const total = () => stages().reduce((a, s) => a + s.lessons.length, 0);
  const passed = (stage: Stage) => stage.lessons.filter(l => records()[l.id]?.stars > 0).length;
  const done = () => stages().reduce((a, s) => a + passed(s), 0);
  const [selection, select] = createSignal<Stage>();
  const current = createMemo(() => {
    const stage = selection();
    return stage && stages().includes(stage) ? stage : stages()[next().stageIndex];
  });

  return (
    <div class="journey">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("home.course")}</h1>
        <div class="course-progress">
          <span>{done() === total() ? t("home.complete") : t("lessons.progress", { done: done(), total: total() })}</span>
          <div><div style={{ width: `${100 * done() / total()}%` }}/></div>
        </div>
      </div>
      <div class="course">
        <aside>
          <div class="stage-list">
            <For each={stages()}>{stage =>
              <button classList={{ selected: current() === stage }} aria-pressed={current() === stage} onClick={() => select(stage)}>
                <span classList={{ passed: passed(stage) === stage.lessons.length }}>
                  {passed(stage) === stage.lessons.length ? <Icon name="check"/> : stage.index + 1}
                </span>
                {t(`stages.${stage.key}.title`)}
                <small>{passed(stage)}/{stage.lessons.length}</small>
              </button>}
            </For>
          </div>
          <select class="stage-select" aria-label={t("home.stage")} value={current().index}
            onChange={e => select(stages()[Number(e.currentTarget.value)])}>
            <For each={stages()}>{stage =>
              <option value={stage.index}>{stage.index + 1}. {t(`stages.${stage.key}.title`)} ({passed(stage)}/{stage.lessons.length})</option>}
            </For>
          </select>
          <label class="secondary-action mt-4 text-sm">
            <Icon name="keyboard"/>
            <select aria-label={t("lessons.layout")} value={settings.layout}
              onChange={e => setSettings("layout", e.currentTarget.value as (typeof LAYOUT_IDS)[number])}>
              <For each={LAYOUT_IDS}>{id => <option value={id}>{t(`layouts.${id}`)}</option>}</For>
            </select>
          </label>
        </aside>
        <section>
          <div class="stage-intro">
            <span>{t("home.stage")} {current().index + 1}</span>
            <h2>{t(`stages.${current().key}.title`)}</h2>
            <p>{t(`stages.${current().key}.desc`)}</p>
          </div>
          <For each={current().lessons}>{lesson => {
            const record = () => records()[lesson.id];
            const active = () => next().id === lesson.id && !record()?.stars;
            const open = () => isUnlocked(settings.layout, lesson, settings.unlockAll);
            const content = () => <>
              <span class="step-number" classList={{ passed: !!record()?.stars }}>
                {record()?.stars ? <Icon name="check"/> : `${lesson.stageIndex + 1}.${lesson.number}`}
              </span>
              <div class="flex-1">
                <Show when={active()}><small>{t("home.current")}</small></Show>
                <h3>{lessonTitle(layout(), lesson)}</h3>
                <Show when={record()} fallback={<Show when={open()}><p>{t("lesson.target", { wpm: lesson.targetWpm, acc: PASS_ACCURACY })}</p></Show>}>
                  {r => <p>{round(r().bestWpm)} {t("metrics.wpm")} · {pct(r().bestAcc)}</p>}
                </Show>
              </div>
              <Show when={open()} fallback={<Icon name="lock" size={17}/>}>
                <Show when={!!record()?.stars}><Stars count={record()!.stars}/></Show>
                <span classList={{ action: active() }}>
                  <Show when={active()}>{t(done() || record() ? "home.continue" : "home.start")}</Show><Icon name="arrow" size={18}/>
                </span>
              </Show>
            </>;
            return (
              <Show when={open()} fallback={<div class="unit locked" title={t("lesson.locked")}>{content()}</div>}>
                <A href={`/lesson/${lesson.id}`} class="unit" classList={{ active: active() }}>{content()}</A>
              </Show>
            );
          }}</For>
          <Show when={!isUnlocked(settings.layout, current().lessons[0], settings.unlockAll)}>
            <button class="secondary-action mt-5" onClick={() => select(undefined)}>← {t("home.current")}</button>
          </Show>
        </section>
      </div>
    </div>
  );
}
