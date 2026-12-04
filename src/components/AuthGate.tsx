import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Lock,
  LogOut,
  Mail,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Ambient } from "./Ambient";
import { art } from "../data/art";
import { site } from "../data/site";
import { DUR, EASE_OUT, EASE_SOFT } from "../lib/motion";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { LanguageSelector } from "./LanguageSelector";
import { ForgotPasswordForm, NewPasswordForm } from "./PasswordRecovery";

function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative flex min-h-[100svh] flex-col">
      <Ambient />

      <div aria-hidden="true" className="h-[env(safe-area-inset-top)] shrink-0" />

      <header className="relative z-10 px-6 py-6 sm:px-10">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
          <div>
            <p className="font-display text-[19px] leading-none text-ink">{site.title}</p>
            <p className="jp mt-2 text-[10px] text-muted-strong">{site.jpTitle}</p>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="relative z-10 flex flex-1 items-center px-6 py-10 sm:px-10">
        <div className="mx-auto grid w-full max-w-5xl gap-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:items-center">
          <div className="hidden lg:block">
            <p className="label">{t.landing.labels.space}</p>
            <p className="mt-4 max-w-[16ch] font-display text-[clamp(2.4rem,3.6vw,3.4rem)] leading-[0.98] tracking-[-0.02em] text-ink">
              {t.landing.subtitle}
            </p>
            <div className="photo mt-8 w-full max-w-[280px]">
              <img
                src={art.shore}
                alt=""
                width={560}
                height={740}
                loading="lazy"
                decoding="async"
                className="aspect-[3/4] object-cover"
              />
            </div>
            <p className="caption mt-3 text-[14px]">the sea between us.</p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.page, ease: EASE_SOFT }}
            className="w-full max-w-md"
          >
            {children}
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-line px-6 py-4 sm:px-10">
        <p className="mx-auto flex w-full max-w-5xl items-center gap-2 text-[12px] text-muted-strong">
          <span aria-hidden="true" className="signal-dot h-1.5 w-1.5 rounded-full bg-ember" />
          {t.landing.hint}
        </p>
      </footer>
    </div>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();

  const {
    status,
    email,
    errorDetail,
    signIn,
    signOut,
    retry,
    recovery,
    requestPasswordReset,
    setNewPassword,
  } = useAuth();

  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // An expired link lands straight on the form that sends a fresh one.
  const [view, setView] = useState<"signIn" | "forgot">(
    recovery.linkFailed ? "forgot" : "signIn",
  );


  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setSending(true);
    const result = await signIn(address, password);

    // On success the auth listener moves the gate to its loading state, so the
    // button stays disabled until this screen is replaced. This component stays
    // mounted behind the rooms, so the form is cleared once that exit is over:
    // the next visit must not find a password in the field or a button still
    // reading its pending label.
    if (result.status === "ok") {
      window.setTimeout(() => {
        setSending(false);
        setPassword("");
        setMessage(null);
      }, 300);

      return;
    }

    setSending(false);

    if (result.status === "invalid") {
      setMessage(t.auth.invalid);

      return;
    }

    if (result.status === "missingPassword") {
      setMessage(t.auth.missingPassword);

      return;
    }

    if (result.status === "badCredentials") {
      setMessage(t.auth.badCredentials);
      setPassword("");

      return;
    }

    setMessage(result.detail ? `${t.auth.error} ${result.detail}` : t.auth.error);
  };

  const renderScreen = () => {
  if (status === "unconfigured") {
    return (
      <AuthShell>
        <p className="label text-ember">{t.auth.eyebrow}</p>
        <h1 className="mt-6 font-display text-3xl font-extralight leading-tight text-ink sm:text-4xl">
          {t.auth.unconfiguredTitle}
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-muted-strong">
          {t.auth.unconfiguredBody}
        </p>
        <p className="mt-3 text-[12px] leading-relaxed text-muted-strong">
          {t.auth.unconfiguredHint}
        </p>
      </AuthShell>
    );
  }

  if (recovery.active) {
    return (
      <AuthShell>
        <NewPasswordForm
          onSubmit={setNewPassword}
          onCancel={() => void signOut()}
          onRequestNewLink={() => {
            void signOut();
            setView("forgot");
          }}
        />
      </AuthShell>
    );
  }

  if (status === "loading") {
    return (
      <AuthShell>
        <div className="flex items-center gap-3 text-navy/80">
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
          <p className="label text-[10px]">{t.auth.loading}</p>
        </div>
      </AuthShell>
    );
  }

  if (status === "error") {
    return (
      <AuthShell>
        <AlertCircle size={22} strokeWidth={1.4} className="text-ember" aria-hidden="true" />
        <h1 className="mt-5 font-display text-3xl font-extralight leading-tight text-ink">
          {t.auth.verifyErrorTitle}
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-muted-strong">
          {t.auth.verifyErrorBody}
        </p>
        {errorDetail && (
          <p className="mt-4 break-words border-l border-ember/50 pl-3 font-mono text-[10px] leading-relaxed text-ember">
            {errorDetail}
          </p>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => void retry()}
            className="btn-line"
          >
            {t.auth.retry}
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="btn-quiet min-h-11"
          >
            <LogOut size={13} strokeWidth={1.5} />
            {t.auth.signOut}
          </button>
        </div>
      </AuthShell>
    );
  }

  if (status === "pending") {
    return (
      <AuthShell>
        <Lock size={22} strokeWidth={1.4} className="text-ember" aria-hidden="true" />
        <p className="mt-6 font-mono text-[10px] tracking-[0.2em] text-muted-strong">
          {t.auth.signedInAs} {email}
        </p>
        <h1 className="mt-4 font-display text-3xl font-extralight leading-tight text-ink">
          {t.auth.pendingTitle}
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-muted-strong">
          {t.auth.pendingBody(email)}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => void retry()}
            className="btn-line"
          >
            {t.auth.checkAgain}
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="btn-quiet min-h-11"
          >
            <LogOut size={13} strokeWidth={1.5} />
            {t.auth.signOut}
          </button>
        </div>
      </AuthShell>
    );
  }

  if (status === "signedOut" && view === "forgot") {
    return (
      <AuthShell>
        <ForgotPasswordForm
          expiredLink={recovery.linkFailed}
          onSubmit={requestPasswordReset}
          onBack={() => setView("signIn")}
        />
      </AuthShell>
    );
  }

  if (status === "signedOut") {
    return (
      <AuthShell>
        <Mail size={22} strokeWidth={1.4} className="text-ember" aria-hidden="true" />
        <h1 className="mt-5 font-display text-3xl font-extralight leading-tight text-ink sm:text-4xl">
          {t.auth.title}
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-muted-strong">
          {t.auth.subtitle}
        </p>

        <form onSubmit={submit} className="mt-9" noValidate>
          <label htmlFor="auth-email" className="label block">
            {t.auth.emailLabel}
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={address}
            placeholder={t.auth.emailPlaceholder}
            onChange={(event) => setAddress(event.target.value)}
            aria-describedby={message ? "auth-message" : undefined}
            className="field mt-2"
          />

          <label htmlFor="auth-password" className="label mt-7 block">
            {t.auth.passwordLabel}
          </label>
          <input
            id="auth-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            placeholder={t.auth.passwordPlaceholder}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby={message ? "auth-message" : undefined}
            className="field mt-2"
          />

          {message && (
            <p id="auth-message" role="alert" className="mt-3 text-[11px] text-ember">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={sending || !address.trim() || !password}
            className="btn-solid mt-8 w-full"
          >
            {sending ? t.auth.signingIn : t.auth.signIn}
            <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </form>

        <button
          type="button"
          onClick={() => setView("forgot")}
          className="mt-6 inline-flex min-h-11 w-full items-center justify-center text-[13px] text-muted-strong underline underline-offset-4 transition-colors hover:text-ink"
        >
          {t.auth.forgotPassword}
        </button>
      </AuthShell>
    );
  }

    return <>{children}</>;
  };

  // One door between the gate and the rooms. The screen leaving lifts away,
  // then the next one settles in; `mode="wait"` keeps the two from stacking.
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={
          status === "ready" ? "session" : status === "signedOut" ? `gate-${view}` : "gate"
        }
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={
          reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, y: -8, transition: { duration: DUR.quick, ease: EASE_OUT } }
        }
        transition={{
          duration: reduceMotion ? 0 : status === "ready" ? DUR.page : DUR.base,
          ease: EASE_OUT,
        }}
      >
        {renderScreen()}
      </motion.div>
    </AnimatePresence>
  );
}
