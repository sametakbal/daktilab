import { useSearchParams } from "@solidjs/router";
import { createResource, createSignal, For, onMount, Show } from "solid-js";
import { t } from "../i18n";
import { Button, Card } from "../components/ui";
import { API_URL } from "../lib/api";
import { auth } from "../store/auth";

const PROVIDER_LABELS: Record<string, string> = {
  google: "Google",
  github: "GitHub",
};

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [mode, setMode] = createSignal<"signin" | "signup">("signin");
  const [username, setUsername] = createSignal("");
  const [error, setError] = createSignal("");
  const [busy, setBusy] = createSignal(false);

  const [providers] = createResource(() => (API_URL ? auth.fetchProviders() : Promise.resolve([])));

  onMount(() => {
    const code = Array.isArray(searchParams.oauth_code) ? searchParams.oauth_code[0] : searchParams.oauth_code;
    const oauthError = Array.isArray(searchParams.oauth_error) ? searchParams.oauth_error[0] : searchParams.oauth_error;
    if (code) {
      setSearchParams({ oauth_code: undefined, oauth_error: undefined }, { replace: true });
      setBusy(true);
      setError("");
      void auth
        .exchangeOAuthCode(code)
        .catch((err) => setError(err instanceof Error ? err.message : String(err)))
        .finally(() => setBusy(false));
    } else if (oauthError) {
      setSearchParams({ oauth_error: undefined }, { replace: true });
      setError(t("auth.oauthFailed"));
    }
  });

  const submit = async (e: Event) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode() === "signup") await auth.signUpWithPassword(email(), password());
      else await auth.signInWithPassword(email(), password());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const claimUsername = async (e: Event) => {
    e.preventDefault();
    setError("");
    const r = await auth.claimUsername(username().trim());
    if (!r.ok) setError(r.error ?? "");
  };

  const inputClass = "rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900";

  return (
    <div class="mx-auto flex max-w-sm flex-col gap-6">
      <h1 class="text-3xl font-extrabold tracking-tight">{t("auth.title")}</h1>

      <Show when={!API_URL}>
        <Card>
          <p class="text-sm text-slate-500">{t("auth.notConfigured")}</p>
        </Card>
      </Show>

      <Show when={API_URL}>
        <Show
          when={auth.user()}
          fallback={
            <Card class="flex flex-col gap-4">
              <form class="flex flex-col gap-3" onSubmit={submit}>
                <input type="email" required class={inputClass} placeholder={t("auth.email")} value={email()} onInput={(e) => setEmail(e.currentTarget.value)} />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  class={inputClass}
                  placeholder={t("auth.password")}
                  value={password()}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                />
                <Show when={error()}>
                  <p class="text-xs text-rose-600">{error()}</p>
                </Show>
                <Button type="submit" disabled={busy()}>
                  {mode() === "signup" ? t("auth.signUp") : t("auth.signIn")}
                </Button>
              </form>
              <button
                type="button"
                class="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                onClick={() => setMode(mode() === "signup" ? "signin" : "signup")}
              >
                {mode() === "signup" ? t("auth.haveAccount") : t("auth.needAccount")}
              </button>
              <Show when={(providers() ?? []).length > 0}>
                <div class="flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <For each={providers()}>
                    {(provider) => (
                      <Button variant="secondary" disabled={busy()} onClick={() => auth.signInWithOAuth(provider)}>
                        {t("auth.continueWith", { provider: PROVIDER_LABELS[provider] ?? provider })}
                      </Button>
                    )}
                  </For>
                </div>
              </Show>
            </Card>
          }
        >
          <Show
            when={auth.profile()}
            fallback={
              <Card class="flex flex-col gap-3">
                <p class="text-sm">{t("auth.pickUsername")}</p>
                <form class="flex flex-col gap-3" onSubmit={claimUsername}>
                  <input
                    required
                    minLength={3}
                    maxLength={24}
                    class={inputClass}
                    placeholder={t("auth.username")}
                    value={username()}
                    onInput={(e) => setUsername(e.currentTarget.value)}
                  />
                  <Show when={error()}>
                    <p class="text-xs text-rose-600">{error()}</p>
                  </Show>
                  <Button type="submit">{t("auth.save")}</Button>
                </form>
              </Card>
            }
          >
            {(p) => (
              <Card class="flex flex-col gap-3">
                <p class="text-sm">{t("auth.signedInAs", { name: p().username })}</p>
                <Button variant="secondary" onClick={() => auth.signOut()}>
                  {t("auth.signOut")}
                </Button>
              </Card>
            )}
          </Show>
        </Show>
      </Show>
    </div>
  );
}
