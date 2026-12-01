import { site } from "../data/site";
import { useLanguage } from "../hooks/useLanguage";

export function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:grid-cols-3 sm:items-end sm:px-8 lg:px-10">
        <div>
          <p className="font-display text-[16px] leading-none text-ink">{site.title}</p>
          <p className="jp mt-2 text-[10px] text-muted-strong">{site.jpTitle}</p>
        </div>
        <p className="label sm:text-center">{t.footer.note}</p>
        <p className="label tabular-nums sm:text-right">
          {t.footer.madeFor} {year}
        </p>
      </div>
    </footer>
  );
}
