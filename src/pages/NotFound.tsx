import { ArrowLeft } from "lucide-react";
import type { Route } from "../hooks/useHashRoute";
import { useLanguage } from "../hooks/useLanguage";

interface NotFoundProps {
  onNavigate: (route: Route) => void;
}

export function NotFound({ onNavigate }: NotFoundProps) {
  const { t } = useLanguage();

  return (
    <div className="page flex min-h-[60vh] max-w-4xl flex-col justify-center">
      <p className="label">{t.notFound.eyebrow}</p>
      <h1 className="mt-4 max-w-[18ch] text-[clamp(2.3rem,4.6vw,3.5rem)] font-normal leading-[1.02] tracking-[-0.02em] text-ink">
        {t.notFound.title}
      </h1>
      <p className="mt-4 max-w-[46ch] text-[14px] leading-[1.7] text-muted-strong">
        {t.notFound.subtitle}
      </p>
      <div className="mt-8">
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className="btn-solid"
        >
          <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />
          {t.notFound.returnDashboard}
        </button>
      </div>
    </div>
  );
}
