import Link from "next/link";

type Props = {
  basePath: string;
  label: string;
  sublabel: string;
  prevWeek: string | null;
  nextWeek: string | null;
};

/** Previous / next week arrows for the Log and Review pages (uses ?week=YYYY-MM-DD). */
export function WeekNav({ basePath, label, sublabel, prevWeek, nextWeek }: Props) {
  return (
    <div className="week-nav">
      <Link
        href={prevWeek ? `${basePath}?week=${prevWeek}` : basePath}
        className={`icon-btn${prevWeek ? "" : " is-disabled"}`}
        aria-label="Previous week"
        aria-disabled={!prevWeek}
        tabIndex={prevWeek ? undefined : -1}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14.5 6l-6 6 6 6" />
        </svg>
      </Link>
      <div className="week-nav-label">
        {label}
        <span>{sublabel}</span>
      </div>
      <Link
        href={nextWeek ? `${basePath}?week=${nextWeek}` : basePath}
        className={`icon-btn${nextWeek ? "" : " is-disabled"}`}
        aria-label="Next week"
        aria-disabled={!nextWeek}
        tabIndex={nextWeek ? undefined : -1}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9.5 6l6 6-6 6" />
        </svg>
      </Link>
    </div>
  );
}
