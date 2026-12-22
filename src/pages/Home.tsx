import { createMemo, For, Show } from "solid-js";
import { allLessons } from "../curriculum/generator";
import { dict, t } from "../i18n";
import { LAYOUTS, strokeFor } from "../layouts";
import { lessonTitle, pct, round } from "../lib/format";
import { A } from "@solidjs/router";
import Icon from "../components/Icon";
import { HOME_KEYS } from "../layouts/physical";
import { StatTile } from "../components/ui";
import Keyboard from "../components/Keyboard";
import { layoutProgress, nextLesson, progress, streakDays } from "../store/progress";
import { settings } from "../store/settings";

export default function Home() {
  const layout = () => LAYOUTS[settings.layout];
  const next = createMemo(() => nextLesson(settings.layout));
  const lessons = createMemo(() => allLessons(layout()));
  const done = createMemo(() => lessons().filter(l => layoutProgress(settings.layout).lessons[l.id]?.stars > 0).length);
  const history = () => progress.history.filter((h) => h.layout === settings.layout);
  const best = () => Math.max(0, ...history().filter((h) => h.acc >= 90).map((h) => h.wpm));
  const avgAcc = () => {
    const last = history().slice(-10);
    return last.length ? last.reduce((a, h) => a + h.acc, 0) / last.length : 0;
  };
  const started = () => history().length > 0 || done() > 0;

  const lights = createMemo(() => {
    const codes = started() ? next().newChars.map(ch => strokeFor(layout(), ch)?.code) : [];
    return new Set(codes.length ? codes.filter((code): code is string => !!code) :
      Object.values(HOME_KEYS).filter(code => code !== "Space"));
  });
  const paths = [
    { href: "/lessons", icon: "layers", label: "home.course", description: "home.courseDesc" },
    { href: "/practice", icon: "target", label: "practice.title", description: "home.practiceDesc" },
    { href: "/test", icon: "speed", label: "home.speed", description: "home.speedDesc" },
    { href: "/game", icon: "rocket", label: "game.title", description: "game.desc" },
  ] as const;

  return (
    <div class="welcome">
      <section class="hero">
        <div class="hero-copy">
          <A href="/settings" class="eyebrow"><Icon name="keyboard" size={18}/>{t(`layouts.${settings.layout}`)}</A>
          <h1 classList={{ resuming: started() }}>{t(started() ? "home.resume" : "home.hero")}<br/>
            <span>{t(started() ? "home.resumeAccent" : "home.accent")}</span>
          </h1>
          <p>{started() ? (done() === lessons().length ? t("home.complete") :
            `${t("home.lesson")} ${next().stageIndex + 1}.${next().number} · ${lessonTitle(layout(), next())}`) : t("home.sub")}</p>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-4">
            <A class="action" href={`/lesson/${next().id}`}>
              {t(done() === lessons().length ? "home.again" : started() ? "home.continue" : "home.start")} <Icon name="arrow"/>
            </A>
            <A class="secondary-action" href={started() ? "/practice?mode=daily" : "/onboarding"}>
              <Icon name={started() ? "target" : "play"}/>{t(started() ? "home.daily" : "home.onboarding")}
            </A>
          </div>
        </div>
        <A href={`/lesson/${next().id}`} class="showcase" aria-label={lessonTitle(layout(), next())}>
          <div inert><Keyboard layout={layout()} highlight={lights()} class="model" /></div>
        </A>
      </section>
      <Show when={started()}>
        <section class="mb-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile value={String(streakDays(progress.history))} label={t("home.streak")} />
          <StatTile value={String(round(best()))} label={t("home.bestWpm")} />
          <StatTile value={`${done()}/${lessons().length}`} label={t("home.lessonsDone")} />
          <StatTile value={pct(avgAcc())} label={t("home.avgAcc")} />
        </section>
      </Show>
      <h2 class="section-title">{t("home.paths")}</h2>
      <section class="paths">
        <For each={paths}>{path =>
          <A href={path.href}>
            <div class="path-icon"><Icon name={path.icon} size={25}/></div>
            <Icon name="arrow"/>
            <h3>{t(path.label)}</h3>
            <p>{t(path.description, { total: lessons().length })}</p>
          </A>}
        </For>
      </section>
      <details class="tips">
        <summary>{t("home.tipsTitle")}<Icon name="down" size={17}/></summary>
        <ol class="list-decimal pl-5 text-sm leading-7"><For each={dict().home.tips}>{tip => <li>{tip}</li>}</For></ol>
      </details>
    </div>
  );
}
