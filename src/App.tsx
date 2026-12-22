import { A, useLocation, HashRouter, Route, type RouteSectionProps } from "@solidjs/router";
import { createEffect, createSignal, For, lazy, onCleanup, onMount, Show } from "solid-js";
import { t } from "./i18n";
import { LAYOUT_IDS } from "./layouts";
import { auth } from "./store/auth";
import { setSettings, settings } from "./store/settings";
import "./store/sync"; // registers the background cloud-progress sync effects
import Home from "./pages/Home";

const Lessons = lazy(() => import("./pages/Lessons"));
const LessonPage = lazy(() => import("./pages/Lesson"));
const Practice = lazy(() => import("./pages/Practice"));
const TestPage = lazy(() => import("./pages/Test"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Orbit = lazy(() => import("./pages/Orbit"));
const Stats = lazy(() => import("./pages/Stats"));
const SettingsPage = lazy(() => import("./pages/Settings"));
const Login = lazy(() => import("./pages/Login"));
const Onboarding = lazy(() => import("./pages/Onboarding"));

const REPO_URL = "https://github.com/sametakbal/daktilab";

function useTheme() {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const [systemDark, setSystemDark] = createSignal(media.matches);
  const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
  media.addEventListener("change", onChange);
  onCleanup(() => media.removeEventListener("change", onChange));
  createEffect(() => {
    const dark = settings.theme === "dark" || (settings.theme === "system" && systemDark());
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  });
  createEffect(() => (document.documentElement.lang = settings.lang));
}

function Shell(props: RouteSectionProps) {
  const [touchOnly, setTouchOnly] = createSignal(false);
  onMount(() => setTouchOnly(window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches));

  const location = useLocation();
  const [menu, setMenu] = createSignal(false);
  createEffect(() => { location.pathname; setMenu(false); });
  const links = [
    { href: "/", key: "nav.home", end: true },
    { href: "/lessons", key: "nav.lessons" },
    { href: "/practice", key: "nav.practice" },
    { href: "/test", key: "nav.test" },
    { href: "/game", key: "game.nav" },
    { href: "/leaderboard", key: "nav.leaderboard" },
    { href: "/stats", key: "nav.stats" },
    { href: "/settings", key: "nav.settings" },
  ] as const;

  return (
    <div class="flex min-h-dvh min-w-0 flex-col">
      <header class="site-head sticky top-0 z-30" onKeyDown={e => { if (e.key === "Escape") setMenu(false); }}>
        <div class="mx-auto flex max-w-6xl items-center gap-3 px-4">
          <A href="/" class="brand" onClick={() => setMenu(false)}>
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <rect x="2" y="5" width="32" height="28" rx="8" fill="#1856ce"/>
              <rect x="2" y="2" width="32" height="27" rx="8" fill="#3284ff"/>
              <path d="M23 8v14m0-5a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 12h2m-3 5h3" stroke="white" stroke-width="2.7" stroke-linecap="round"/>
            </svg>
            <span>dakti<b>lab</b></span>
          </A>
          <nav id="navigation" classList={{ expanded: menu() }}>
            <For each={links}>{l =>
              <A href={l.href} end={"end" in l} activeClass="chosen" onClick={() => setMenu(false)}>{t(l.key)}</A>
            }</For>
          </nav>
          <select aria-label={t("settings.layout")} class="layout-picker" value={settings.layout}
            onChange={e => setSettings("layout", e.currentTarget.value as (typeof LAYOUT_IDS)[number])}>
            <For each={LAYOUT_IDS}>{id => <option value={id}>{t(`layouts.${id}`)}</option>}</For>
          </select>
          <button class="lang" onClick={() => setSettings("lang", settings.lang === "tr" ? "en" : "tr")} aria-label={t("settings.lang")}>
            {settings.lang === "tr" ? "EN" : "TR"}
          </button>
          <A href="/login" class="login" onClick={() => setMenu(false)}>
            {auth.user() ? (auth.profile()?.username ?? t("auth.account")) : t("nav.login")}
          </A>
          <button class="menu" aria-label={t("home.menu")} aria-controls="navigation" aria-expanded={menu()} onClick={() => setMenu(!menu())}>
            <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d={menu() ? "M5 5l14 14M19 5L5 19" : "M2 5h20M2 12h20M2 19h20"}/></svg>
          </button>
        </div>
      </header>
      <Show when={touchOnly()}>
        <div class="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{t("touch")}</div>
      </Show>
      <main class="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:py-10">{props.children}</main>
      <footer class="mx-auto w-full max-w-6xl px-4 pb-6 text-xs text-slate-500 dark:text-slate-400">
        {t("app.name")} · {t("app.tagline")} · {t("app.openSource")} —{" "}
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 hover:text-indigo-500">
          {t("app.source")}
        </a>
      </footer>
    </div>
  );
}

export default function App() {
  useTheme();
  return (
    <HashRouter root={Shell}>
      <Route path="/" component={Home} />
      <Route path="/lessons" component={Lessons} />
      <Route path="/lesson/:id" component={LessonPage} />
      <Route path="/practice" component={Practice} />
      <Route path="/test" component={TestPage} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/game" component={Orbit} />
      <Route path="/stats" component={Stats} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/login" component={Login} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="*" component={Home} />
    </HashRouter>
  );
}
