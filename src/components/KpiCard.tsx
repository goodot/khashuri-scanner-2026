import { METRIC_TYPE_META, type MetricType } from '../utils/format';
import { SourceBadge, type SourceBadgeData } from './SourceBadge';

export type KpiTone = 'neutral' | 'positive' | 'caution' | 'alert';

export interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  deltaLabel?: string;
  tone?: KpiTone;
  metricType?: MetricType;
  source?: SourceBadgeData;
  className?: string;
}

const TONE_TOP_BORDER: Record<KpiTone, string> = {
  neutral: 'border-t-hairline',
  positive: 'border-t-civic-teal',
  caution: 'border-t-civic-amber border-t-2',
  alert: 'border-t-civic-red border-t-2',
};

const TONE_DELTA_CLASS: Record<KpiTone, string> = {
  neutral: 'text-ink-muted bg-surface-muted border-hairline',
  positive: 'text-civic-teal bg-[#ECF4F1] border-[#C9E0D8]',
  caution: 'text-[#96570A] bg-[#FAF3E8] border-[#EAD4B5]',
  alert: 'text-[#8F2A2A] bg-[#F9EDED] border-[#E6CACA]',
};

export function KpiCard({
  label,
  value,
  sublabel,
  deltaLabel,
  tone = 'neutral',
  metricType,
  source,
  className = '',
}: KpiCardProps) {
  const effectiveMetricType = metricType ?? source?.metricType;
  const meta = effectiveMetricType ? METRIC_TYPE_META[effectiveMetricType] : undefined;

  return (
    <article
      className={[
        'bg-surface border border-hairline rounded-md shadow-card flex flex-col justify-between p-5 min-w-0',
        TONE_TOP_BORDER[tone],
        className,
      ].join(' ')}
    >
      <div className="space-y-2.5">
        <p className="text-xs font-medium text-ink-muted leading-snug tracking-[0.01em]">
          {label}
        </p>

        <div className="text-[28px] sm:text-[30px] font-semibold tracking-tight text-ink tabular-nums leading-none">
          {value}
        </div>

        {(sublabel || deltaLabel) && (
          <div className="flex flex-col items-start gap-1.5 pt-0.5">
            {sublabel && (
              <p className="text-xs text-ink-subtle leading-snug tabular-nums">
                {sublabel}
              </p>
            )}
            {deltaLabel && (
              <span
                className={[
                  'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium leading-tight tabular-nums',
                  TONE_DELTA_CLASS[tone],
                ].join(' ')}
              >
                {deltaLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {(meta || source) && (
        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-hairline/80">
          {meta ? (
            <span
              className={[
                'inline-flex items-center gap-1.5 text-[11px] font-medium',
                meta.textClass,
              ].join(' ')}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </span>
          ) : (
            <span />
          )}
          <SourceBadge source={source} compact />
        </div>
      )}
    </article>
  );
}
