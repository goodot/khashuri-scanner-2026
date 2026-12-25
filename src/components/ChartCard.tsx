import type { ReactNode } from 'react';
import { SourceBadge, type SourceBadgeData } from './SourceBadge';

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  source?: SourceBadgeData;
  footerNote?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  source,
  footerNote,
  headerRight,
  children,
  className = '',
}: ChartCardProps) {
  const hasFooter = Boolean(footerNote || source);

  return (
    <section
      className={[
        'bg-surface border border-hairline rounded-md shadow-card flex flex-col min-w-0 overflow-hidden',
        className,
      ].join(' ')}
    >
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 px-6 pt-5 pb-4 border-b border-hairline/70">
        <div className="space-y-1 min-w-0">
          <h3 className="font-serif text-[17px] font-semibold text-ink leading-snug">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-ink-muted leading-relaxed">{subtitle}</p>
          )}
        </div>
        {headerRight && (
          <div className="shrink-0 flex items-center gap-2 flex-wrap">
            {headerRight}
          </div>
        )}
      </header>

      <div className="p-6 flex-1 min-w-0">{children}</div>

      {hasFooter && (
        <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-6 py-3 bg-surface-muted/50 border-t border-hairline/80 text-[11px] text-ink-muted">
          <p className="leading-relaxed min-w-0">
            {footerNote ?? 'ყველა რიცხვი შეესაბამება ოფიციალურ საჯარო დოკუმენტს.'}
          </p>
          {source && (
            <div className="shrink-0 self-start sm:self-center">
              <SourceBadge source={source} compact />
            </div>
          )}
        </footer>
      )}
    </section>
  );
}
