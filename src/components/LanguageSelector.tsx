import { ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import { languages } from "../i18n";
import { isLanguage } from "../utils/validation";

interface LanguageSelectorProps {
  className?: string;
  /** Full names instead of codes (used inside the mobile menu and settings). */
  verbose?: boolean;
}

export function LanguageSelector({ className = "", verbose = false }: LanguageSelectorProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className={`relative inline-flex min-h-11 items-center gap-2 border border-line px-3 transition-colors hover:border-plum has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember ${className}`}
    >
      <Globe size={12} strokeWidth={1.5} aria-hidden="true" className="text-muted-strong" />
      <select
        value={language}
        onChange={(event) => {
          const next = event.target.value;

          if (isLanguage(next)) setLanguage(next);
        }}
        aria-label={t.settings.languageTitle}
        className="min-h-11 min-w-11 cursor-pointer appearance-none bg-transparent pr-5 text-[12px] font-medium text-navy focus-visible:outline-none"
      >
        {languages.map((option) => (
          <option key={option.code} value={option.code}>
            {verbose ? option.name : option.short}
          </option>
        ))}
      </select>
      <ChevronDown
        size={10}
        strokeWidth={1.5}
        aria-hidden="true"
        className="pointer-events-none absolute right-2 text-muted-strong"
      />
    </div>
  );
}
