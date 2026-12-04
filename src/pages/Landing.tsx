import { motion, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { Ambient } from "../components/Ambient";
import { Clock } from "../components/Clock";
import { LanguageSelector } from "../components/LanguageSelector";
import { art } from "../data/art";
import { site } from "../data/site";
import { useLanguage } from "../hooks/useLanguage";
import { useSettings } from "../hooks/useSettings";
import { formatDate } from "../utils/format";

interface LandingProps {
  onEnter: () => void;
}

/** The cover: dated front page, type left, two mounted photographs right, one settle. */
export function Landing({ onEnter }: LandingProps) {
  const { t, locale } = useLanguage();
  const { settings } = useSettings();
  const reduceMotion = useReducedMotion();

  // The light sits where the reader's attention is: the wash follows the pointer
  // across the type block, which is the one moment of motion the cover owns.
  const glowRef = useRef<HTMLDivElement>(null);

  const trackGlow = (event: PointerEvent<HTMLDivElement>) => {
    const sheet = glowRef.current;

    if (!sheet || reduceMotion || event.pointerType !== "mouse") return;

    const rect = sheet.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    sheet.style.setProperty("--mx", `${x.toFixed(1)}%`);
    sheet.style.setProperty("--my", `${y.toFixed(1)}%`);
  };

  const resetGlow = () => {
    glowRef.current?.style.removeProperty("--mx");
    glowRef.current?.style.removeProperty("--my");
  };

  // The prints sit on a mount, so a pointer tips the whole mount a few degrees
  // rather than sliding each photograph on its own.
  const tiltX = useSpring(0, { stiffness: 120, damping: 20, mass: 0.5 });
  const tiltY = useSpring(0, { stiffness: 120, damping: 20, mass: 0.5 });

  const tilt = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== "mouse") return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    tiltY.set(x * 8);
    tiltX.set(y * -6);
  };

  const untilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden">
      <Ambient />

      {/* The cover reaches the edge on a notched phone; this keeps the head
          below the status bar without shrinking the composition. */}
      <div aria-hidden="true" className="h-[env(safe-area-inset-top)] shrink-0" />

      <header className="relative z-10 pt-7 sm:pt-9">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-6 px-6 sm:px-10">
          <div>
            <p className="font-display text-[19px] leading-none text-ink">{site.title}</p>
            <p className="jp mt-2 text-[10px] text-muted-strong">{site.jpTitle}</p>
          </div>
          <div className="flex items-center gap-x-6 gap-y-3">
            <div className="hidden sm:block">
              <Clock label={t.landing.clockLabel} />
            </div>
            <LanguageSelector />
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-8 sm:px-10">
        <div className="dateline">
          <span>{formatDate(settings.startDate, locale)}</span>
          <span>{t.landing.labels.archive}</span>
        </div>
      </div>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-16 lg:py-8">
        <div
          ref={glowRef}
          onPointerMove={trackGlow}
          onPointerLeave={resetGlow}
          className="settle hero-glow order-1 min-w-0"
        >
          <p className="label">
            {t.landing.eyebrow}
          </p>

          <h1 className="mt-4 font-display text-[clamp(3.1rem,6.6vw,5.5rem)] font-normal leading-[0.92] tracking-[-0.035em] text-ink">
            <span className="mask-line">
              <span>A Place</span>
            </span>
            <span className="mask-line">
              <span>Beyond Time</span>
            </span>
          </h1>

          <p className="mt-6 max-w-[42ch] font-display text-[clamp(1.15rem,1.8vw,1.4rem)] leading-[1.45] text-navy">
            {t.landing.greeting}
          </p>

          <p className="mt-4 max-w-[44ch] text-[14px] leading-[1.7] text-muted-strong">
            {t.landing.subtitle}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={onEnter}
              className="btn-solid group min-h-12 px-7 text-[14px]"
            >
              {t.landing.enter}
              <ArrowRight
                size={15}
                strokeWidth={1.6}
                aria-hidden="true"
                className="t-move group-hover:translate-x-1"
              />
            </button>
            <p className="text-[13px] text-muted-strong">{t.landing.hint}</p>
          </div>
        </div>

        <div
          className="settle settle--late relative order-2 mx-auto mb-10 w-full max-w-[420px] pb-14 lg:mx-0 lg:max-w-[26rem] lg:border-l lg:border-line lg:pl-12 xl:pl-16"
        >
          <motion.div
            onPointerMove={tilt}
            onPointerLeave={untilt}
            style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1100 }}
          >
            <figure className="photo print-lift ml-auto w-[82%]">
              <img
                src={art.beach}
                alt=""
                width={640}
                height={960}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-[46vh] w-full object-cover lg:h-[52vh]"
              />
            </figure>

            <figure className="photo print-lift absolute bottom-14 left-0 w-[46%]">
              <img
                src={art.closeup}
                alt=""
                width={517}
                height={312}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="aspect-[3/2] w-full object-cover"
              />
            </figure>

            <figcaption className="absolute inset-x-0 bottom-0 left-0 w-[46%] border-t border-line pt-2">
              <span className="caption text-[13px]">{t.landing.platesNote}</span>
            </figcaption>
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 mt-20 border-t border-line py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-6 sm:px-10">
          <p className="label">{t.landing.labels.connection}</p>
          <p className="label">{t.footer.madeFor}</p>
        </div>
      </footer>
    </div>
  );
}
