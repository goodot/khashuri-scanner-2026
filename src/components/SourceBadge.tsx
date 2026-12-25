import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ExternalLink, FileText, X } from 'lucide-react';
import { METRIC_TYPE_META, type MetricType } from '../utils/format';

/**
 * Structurally compatible with `SourceRef` in `src/types/scanner.ts`.
 */
export interface SourceBadgeData {
  id?: string;
  portal: string;
  title: string;
  date: string;
  metricType: MetricType;
  url: string;
  localRef?: string;
}

export interface SourceBadgeProps {
  source?: SourceBadgeData;
  compact?: boolean;
  label?: string;
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  placement: 'top' | 'bottom';
}

export function SourceBadge({
  source,
  compact = false,
  label = 'წყარო',
  className = '',
}: SourceBadgeProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords>({
    top: 0,
    left: 0,
    placement: 'bottom',
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 12;
    const popoverWidth = Math.min(340, window.innerWidth - margin * 2);
    const estimatedHeight = popoverRef.current?.offsetHeight ?? 210;

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const placement: 'top' | 'bottom' =
      spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove ? 'bottom' : 'top';

    const top =
      placement === 'bottom'
        ? Math.min(rect.bottom + 8, window.innerHeight - estimatedHeight - margin)
        : Math.max(margin, rect.top - estimatedHeight - 8);

    // Prefer right-aligned with trigger if near right edge, otherwise left-aligned
    let left = rect.left;
    if (left + popoverWidth > window.innerWidth - margin) {
      left = rect.right - popoverWidth;
    }
    left = Math.max(margin, Math.min(left, window.innerWidth - popoverWidth - margin));

    setCoords({ top, left, placement });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    // Re-run once rendered so actual offsetHeight is accounted for
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition]);

  if (!source) return null;

  const meta = METRIC_TYPE_META[source.metricType] ?? METRIC_TYPE_META.norm;

  const isSafeUrl = /^https?:\/\//i.test(source.url);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        title={`წყარო: ${source.portal} — ${source.title}`}
        className={[
          'inline-flex items-center gap-1 rounded border transition-colors whitespace-nowrap',
          compact ? 'px-1.5 py-0.5 text-[11px] leading-tight' : 'px-2 py-1 text-xs leading-tight',
          open
            ? 'bg-civic-blue/10 border-civic-blue/40 text-civic-blue'
            : 'bg-surface-muted/80 border-hairline text-ink-muted hover:border-civic-blue/35 hover:text-civic-blue hover:bg-surface',
          className,
        ].join(' ')}
      >
        <span>{label}</span>
        <ExternalLink className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} strokeWidth={1.6} />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="dialog"
            aria-label="მონაცემთა წყაროს დეტალები"
            data-placement={coords.placement}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: 'min(340px, calc(100vw - 24px))',
              zIndex: 60,
            }}
            onClick={(e) => e.stopPropagation()}
            className="rounded-md border border-hairline bg-surface shadow-popover text-ink overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 bg-surface-muted/60 border-b border-hairline">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span
                  className={[
                    'inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium',
                    meta.bgClass,
                    meta.textClass,
                    meta.borderClass,
                  ].join(' ')}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="დახურვა"
                className="p-0.5 rounded text-ink-subtle hover:text-ink hover:bg-surface transition-colors"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                <span className="font-semibold text-ink">{source.portal}</span>
                {source.date && (
                  <span className="inline-flex items-center gap-1 text-ink-subtle tabular-nums">
                    <Calendar className="w-3 h-3" strokeWidth={1.5} />
                    {source.date}
                  </span>
                )}
              </div>

              <div className="flex items-start gap-2 text-xs leading-relaxed text-ink">
                <FileText
                  className="w-3.5 h-3.5 mt-0.5 shrink-0 text-ink-subtle"
                  strokeWidth={1.5}
                />
                <p className="font-medium break-words">{source.title}</p>
              </div>

              {source.localRef && (
                <p className="text-[11px] text-ink-subtle bg-surface-muted/60 rounded px-2 py-1 border border-hairline/70 break-all">
                  საარქივო მითითება: {source.localRef}
                </p>
              )}

              {isSafeUrl && (
                <div className="pt-1">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded border border-civic-blue/25 bg-[#EEF3F7] text-civic-blue text-xs font-medium hover:bg-civic-blue hover:text-white hover:border-civic-blue transition-colors"
                  >
                    <span>ოფიციალური წყაროს გახსნა</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.6} />
                  </a>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
