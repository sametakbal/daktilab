import { A } from "@solidjs/router";
import { createMemo, createResource, For, createEffect, createSignal, Match, Show, Switch } from "solid-js";
import { buildTest, type Exercise } from "../curriculum/generator";
import { t } from "../i18n";
import { LAYOUTS } from "../layouts";
import { API_URL } from "../lib/api";
import { beginRankedTest, fetchNextChunk, fetchWpmLeaderboard, finishRankedTest, startRankedTest } from "../lib/leaderboard";
import { prefetchTestWords, takeTestWords } from "../lib/testWords";
import Runner, { type RunResult } from "../components/Runner";
import ResultCard from "../components/ResultCard";
import Icon from "../components/Icon";
import LineChart from "../components/LineChart";
import { progress, recordResult } from "../store/progress";
import { settings } from "../store/settings";
import { auth } from "../store/auth";

const TEST_MS = 60_000;

export default function TestPage() {
  const [attempt, setAttempt] = createSignal({ layout: settings.layout, lang: settings.lang });
  const layout = () => LAYOUTS[attempt().layout];
  const [saving, setSaving] = createSignal(false);
  const eligible = () => Boolean(API_URL && auth.user() && auth.profile());
  const tests = createMemo(() => progress.history.filter(h =>
    h.layout === settings.layout && h.lesson === "test" && h.testLang === settings.lang));
  const [board, { refetch }] = createResource(
    () => eligible() && settings.layout,
    id => fetchWpmLeaderboard(id),
  );
  const rank = () => (board()?.findIndex(row => row.username === auth.profile()?.username) ?? -1) + 1;
  const [run, setRun] = createSignal<Exercise[] | null>(null);
  const [rankedId, setRankedId] = createSignal<string | null>(null);
  const [result, setResult] = createSignal<RunResult | null>(null);
  const [submitted, setSubmitted] = createSignal(false);
  const [error, setError] = createSignal("");
  const [loading, setLoading] = createSignal(false);

  // Keep a batch of database words ready for unranked tests so starting doesn't wait on the network.
  createEffect(() => prefetchTestWords(settings.lang));

  const start = async () => {
    if (loading() || saving()) return;
    setRun(null);
    setAttempt({ layout: settings.layout, lang: settings.lang });
    setLoading(true);
    setError("");
    setResult(null);
    setSubmitted(false);
    setRankedId(null);

    const lang = settings.lang;
    const canRank = eligible();
    if (canRank) {
      try {
        const ranked = await startRankedTest(lang, attempt().layout);
        setRankedId(ranked.id);
        setRun([{ kind: "text", text: ranked.text }]);
        setLoading(false);
        return;
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }

    const words = await takeTestWords(lang);
    setLoading(false);
    // Fresh words on every attempt; the fixed time limit keeps scores comparable.
    setRun(buildTest(layout(), lang, Math.floor(Math.random() * 2 ** 32), words ?? undefined));
  };

  const startButton = (label: string) => (
    <button class="action" onClick={start} disabled={loading()}>
      {loading() ? t("test.loading") : label}
      <Icon name="arrow"/>
    </button>
  );

  const complete = async (r: RunResult) => {
    setSaving(true);
    const id = rankedId();
    setRun(null);
    setRankedId(null);

    let finalResult = r;
    if (id) {
      try {
        const verified = await finishRankedTest(id, r.errorMode, r.events);
        finalResult = { ...r, metrics: { ...r.metrics, wpm: verified.score, accuracy: verified.accuracy } };
        setSubmitted(true);
        void refetch();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }

    recordResult({
      layout: attempt().layout,
      testLang: attempt().lang,
      lesson: null,
      metrics: finalResult.metrics,
      charStats: finalResult.charStats,
      bigramMisses: finalResult.bigramMisses,
    });
    setResult(finalResult);
    setSaving(false);
  };

  return (
    <div class="training flex flex-col gap-6" classList={{ studio: !!run() }}>
      <div class="studio-title">
        <h1 class="text-3xl font-extrabold tracking-tight">{t("test.title")}</h1>
        <Show when={!run() && !result()}><div class="caption">{t("test.sub")}</div></Show>
      </div>

      <Show when={error()}>
        <p class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          {error()}
        </p>
      </Show>

      <Switch>
        <Match when={run()} keyed>
          {(ex) => (
            <Runner
              layout={layout()}
              exercises={ex}
              visibility="faded"
              onComplete={complete}
              onRestart={start}
              timeLimitMs={TEST_MS}
              lines={3}
              ranked={Boolean(rankedId())}
              onFirstKey={() => {
                const id = rankedId();
                if (id) void beginRankedTest(id).catch(() => {});
              }}
              onNeedMore={async (typedChars) => {
                const id = rankedId();
                if (!id) return null;
                return fetchNextChunk(id, typedChars).catch(() => null);
              }}
            />
          )}
        </Match>
        <Match when={saving()}><div role="status" class="surface text-center">{t("training.saving")}</div></Match>
        <Match when={result()}>
          {(r) => (
            <>
              <ResultCard layout={layout()} scoreLabel={t("metrics.wordsLong")} metrics={r().metrics} charStats={r().charStats} actions={<>{startButton(t("result.retry"))}<button class="secondary-action" onClick={() => setResult(null)}>{t("common.close")}</button></>} />
              <Show when={submitted()}>
                <p class="text-center text-sm text-emerald-600 dark:text-emerald-400">{t("test.submitted")}</p>
              </Show>
              <Show when={API_URL && auth.user() && !auth.profile()}>
                <p class="text-center text-sm text-slate-500 dark:text-slate-400">{t("test.usernameHint")}</p>
              </Show>
              <Show when={API_URL && !auth.user()}>
                <p class="text-center text-sm text-slate-500 dark:text-slate-400">{t("test.signInHint")}</p>
              </Show>
            </>
          )}
        </Match>
        <Match when={true}>
          <div class="test-grid">
            <section class="surface launch">
              <div class="dial">
                <svg viewBox="0 0 240 240" aria-hidden="true">
                  <For each={Array.from({ length: 60 }, (_, i) => i)}>{i =>
                    <path d={i % 5 ? "M120 9v8" : "M120 5v18"} transform={`rotate(${i * 6} 120 120)`}
                      stroke={i < 30 ? "var(--blue)" : "var(--mint)"} stroke-width={i % 5 ? 2 : 4}
                      opacity={i % 5 ? .5 : 1} stroke-linecap="round"/>}
                  </For>
                </svg>
                <strong>{TEST_MS / 1000}<small>{t("metrics.sec")}</small></strong>
              </div>
              <div>
                <span class="eyebrow">{t(eligible() ? "training.ranked" : "training.local")}</span>
                <h2>{t(`layouts.${settings.layout}`)} · {settings.lang.toUpperCase()}</h2>
                <p>{t("test.desc")}</p>
                {startButton(t("test.start"))}
                <Show when={API_URL && !eligible()}>
                  <A class="caption mt-4 block underline" href="/login">{t(auth.user() ? "test.usernameHint" : "test.signInHint")}</A>
                </Show>
              </div>
            </section>
            <section class="surface scores">
              <h2><Icon name="chart"/>{t("training.attempts")}</h2>
              <div class="caption">{t("training.testHistory")}</div>
              <div class="score-row">
                <div>{t("training.best")}<strong>{tests().length ? Math.max(...tests().map(h => h.wpm)) : "—"}</strong></div>
                <div>{t("training.last")}<strong>{tests().at(-1)?.wpm ?? "—"}</strong></div>
              </div>
              <Show when={tests().length > 1} fallback={<p class="caption">{t(tests().length ? "training.needMore" : "training.first")}</p>}>
                <LineChart values={tests().slice(-10).map(h => h.wpm)} title={t("metrics.wordsLong")} min={0} format={v => String(Math.round(v))}/>
              </Show>
              <Show when={API_URL}>
                <A class="secondary-action mt-5" href="/leaderboard">
                  {rank() ? `${t("training.rank")} · #${rank()}` : t("nav.leaderboard")}<Icon name="arrow"/>
                </A>
              </Show>
            </section>
          </div>
        </Match>
      </Switch>
    </div>
  );
}
