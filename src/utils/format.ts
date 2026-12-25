export type MetricType = 'plan' | 'actual' | 'contract' | 'norm' | 'risk' | 'audit';

export interface MetricTypeMeta {
  key: MetricType;
  label: string;
  shortLabel: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
}

export const METRIC_TYPE_META: Record<MetricType, MetricTypeMeta> = {
  plan: {
    key: 'plan',
    label: 'დაგეგმილი',
    shortLabel: 'გეგმა',
    bgClass: 'bg-[#EEF3F7]',
    textClass: 'text-[#1E4E79]',
    borderClass: 'border-[#CFDCE8]',
    dotClass: 'bg-[#1E4E79]',
  },
  actual: {
    key: 'actual',
    label: 'საკასო ფაქტი',
    shortLabel: 'ფაქტი',
    bgClass: 'bg-[#ECF4F1]',
    textClass: 'text-[#1B6B53]',
    borderClass: 'border-[#C9E0D8]',
    dotClass: 'bg-[#1B6B53]',
  },
  contract: {
    key: 'contract',
    label: 'კონტრაქტი',
    shortLabel: 'კონტრაქტი',
    bgClass: 'bg-[#F2EFE9]',
    textClass: 'text-[#3F4852]',
    borderClass: 'border-[#DCD7CD]',
    dotClass: 'bg-[#525B65]',
  },
  norm: {
    key: 'norm',
    label: 'ნორმატივი',
    shortLabel: 'ნორმატივი',
    bgClass: 'bg-[#F4F3F0]',
    textClass: 'text-[#525B65]',
    borderClass: 'border-[#E0DDD5]',
    dotClass: 'bg-[#78818C]',
  },
  risk: {
    key: 'risk',
    label: 'რისკ-ინდიკატორი',
    shortLabel: 'რისკი',
    bgClass: 'bg-[#FAF3E8]',
    textClass: 'text-[#96570A]',
    borderClass: 'border-[#EAD4B5]',
    dotClass: 'bg-[#B4690E]',
  },
  audit: {
    key: 'audit',
    label: 'აუდიტი',
    shortLabel: 'აუდიტი',
    bgClass: 'bg-[#F9EDED]',
    textClass: 'text-[#8F2A2A]',
    borderClass: 'border-[#E6CACA]',
    dotClass: 'bg-[#A63232]',
  },
};

function isFiniteNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function addSpaces(intStr: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 0,
): string {
  if (!isFiniteNumber(value)) return '—';
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  return decPart !== undefined
    ? `${sign}${addSpaces(intPart)}.${decPart}`
    : `${sign}${addSpaces(intPart)}`;
}

export function formatGel(
  value: number | null | undefined,
  decimals = 2,
): string {
  if (!isFiniteNumber(value)) return '—';
  return `${formatNumber(value, decimals)} ₾`;
}

export function formatGelCompact(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return '—';
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);

  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2)} მლნ ₾`;
  }
  if (abs >= 100_000) {
    return `${sign}${(abs / 1_000).toFixed(1)} ათ. ₾`;
  }
  return `${sign}${formatNumber(abs, 0)} ₾`;
}

export function formatPct(
  value: number | null | undefined,
  decimals = 1,
): string {
  if (!isFiniteNumber(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}
