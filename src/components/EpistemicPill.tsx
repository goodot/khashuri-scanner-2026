import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';

export type EpistemicTier = 'proved' | 'risk' | 'unknown';

export interface EpistemicPillProps {
  tier: EpistemicTier;
  className?: string;
}

const TIER_CONFIG: Record<
  EpistemicTier,
  {
    label: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  proved: {
    label: 'დადასტურებული ფაქტი',
    classes: 'bg-[#ECF4F1] text-[#1B6B53] border-[#C9E0D8]',
    Icon: CheckCircle2,
  },
  risk: {
    label: 'რისკ-ინდიკატორი',
    classes: 'bg-[#FAF3E8] text-[#96570A] border-[#EAD4B5]',
    Icon: AlertTriangle,
  },
  unknown: {
    label: 'უცნობია საჯარო მონაცემებით',
    classes: 'bg-surface-muted text-ink-muted border-hairline',
    Icon: HelpCircle,
  },
};

export function EpistemicPill({ tier, className = '' }: EpistemicPillProps) {
  const { label, classes, Icon } = TIER_CONFIG[tier];

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[11px] font-medium leading-tight whitespace-nowrap',
        classes,
        className,
      ].join(' ')}
    >
      <Icon className="w-3 h-3 shrink-0" strokeWidth={1.65} />
      <span>{label}</span>
    </span>
  );
}
