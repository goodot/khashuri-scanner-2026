import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { ProcurementRecord, ScannerData } from '../types/scanner';
import { KpiCard } from '../components/KpiCard';
import { ChartCard } from '../components/ChartCard';
import { SourceBadge } from '../components/SourceBadge';
import { formatGel, formatGelCompact, formatNumber, formatPct } from '../utils/format';

export interface ProcurementsViewProps {
  data: ScannerData;
  records: ProcurementRecord[];
}

type ChannelFilter = 'all_contracts' | 'etender' | 'cmr' | 'smp';
type BuyerFilter = 'all' | 'city_hall' | 'nnle';

const PAGE_SIZE = 25;

const CHANNEL_OPTIONS: { value: ChannelFilter; label: string }[] = [
  { value: 'all_contracts', label: 'ყველა კონტრაქტი' },
  { value: 'etender', label: 'ელ. ტენდერები' },
  { value: 'cmr', label: 'გამარტივებული (CMR)' },
  { value: 'smp', label: 'SMP თანხმობები (ცალკე)' },
];

const BUYER_OPTIONS: { value: BuyerFilter; label: string }[] = [
  { value: 'all', label: 'ყველა' },
  { value: 'city_hall', label: 'მერია' },
  { value: 'nnle', label: 'ა(ა)იპ-ები' },
];

function truncateLabel(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

function getStatusBadgeClass(status: string): string {
  if (status.includes('ხელშეკრულება დადებულია')) {
    return 'bg-[#ECF4F1] text-[#1B6B53] border-[#C9E0D8]';
  }
  if (status.includes('თანხმობა')) {
    return 'bg-[#EEF3F7] text-[#1E4E79] border-[#CFDCE8]';
  }
  if (
    status.includes('არ შედგა') ||
    status.includes('უარყოფითი') ||
    status.includes('შეწყვეტილია') ||
    status.includes('გახმობილია')
  ) {
    return 'bg-[#F9EDED] text-[#8F2A2A] border-[#E6CACA]';
  }
  if (
    status.includes('გამოცხადებულია') ||
    status.includes('მიღება') ||
    status.includes('შერჩევა') ||
    status.includes('მომზადება')
  ) {
    return 'bg-[#FAF3E8] text-[#96570A] border-[#EAD4B5]';
  }
  return 'bg-surface-muted text-ink-muted border-hairline';
}

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

interface SupplierTooltipPayloadItem {
  payload: {
    name: string;
    totalGel: number;
    sharePct: number;
    contractCount: number;
    isEtenderCount: number;
    cmrCount: number;
  };
}

function SupplierTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: SupplierTooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-2.5 text-xs space-y-1 max-w-[260px]">
      <p className="font-semibold text-ink leading-snug">{item.name}</p>
      <p className="text-ink tabular-nums">
        ჯამი: <span className="font-semibold">{formatGel(item.totalGel)}</span>
      </p>
      <p className="text-ink-muted tabular-nums">
        წილი: {formatPct(item.sharePct, 2)} · {formatNumber(item.contractCount)} კონტრაქტი
      </p>
      <p className="text-[11px] text-ink-subtle tabular-nums">
        ელ. ტენდერი: {item.isEtenderCount} · CMR: {item.cmrCount}
      </p>
    </div>
  );
}

interface ThemeTooltipPayloadItem {
  payload: {
    nameKa: string;
    totalGel: number;
    sharePct: number;
    contractedCount: number;
    recordCount: number;
  };
}

function ThemeTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ThemeTooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-2.5 text-xs space-y-1 max-w-[260px]">
      <p className="font-semibold text-ink leading-snug">{item.nameKa}</p>
      <p className="text-ink tabular-nums">
        გაფორმებული: <span className="font-semibold">{formatGel(item.totalGel)}</span>
      </p>
      <p className="text-ink-muted tabular-nums">
        წილი: {formatPct(item.sharePct, 2)}
      </p>
      <p className="text-[11px] text-ink-subtle tabular-nums">
        კონტრაქტი: {item.contractedCount} / სულ ჩანაწერი: {item.recordCount}
      </p>
    </div>
  );
}

export function ProcurementsView({ data, records }: ProcurementsViewProps) {
  const summary = data.procurementSummary;
  const procSource = data.sources[summary.sourceId];

  const [searchQuery, setSearchQuery] = useState('');
  const [channel, setChannel] = useState<ChannelFilter>('all_contracts');
  const [buyerScope, setBuyerScope] = useState<BuyerFilter>('all');
  const [selectedTheme, setSelectedTheme] = useState<string>('all');
  const [onlySingleBidder, setOnlySingleBidder] = useState(false);
  const [onlyMultiYear, setOnlyMultiYear] = useState(false);
  const [page, setPage] = useState(1);

  const topSupplier = summary.topSuppliers[0];

  const supplierChartData = useMemo(
    () =>
      summary.topSuppliers.slice(0, 10).map((s, idx) => ({
        ...s,
        shortName: truncateLabel(s.name, 22),
        isTop1: idx === 0,
      })),
    [summary.topSuppliers],
  );

  const themeChartData = useMemo(
    () =>
      summary.byTheme.slice(0, 8).map((t) => ({
        ...t,
        shortName: truncateLabel(t.nameKa, 24),
      })),
    [summary.byTheme],
  );

  const themeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of summary.byTheme) {
      map.set(t.key, t.nameKa);
    }
    for (const r of records) {
      if (!map.has(r.themeKey)) {
        map.set(r.themeKey, r.themeKa);
      }
    }
    return Array.from(map.entries()).map(([key, nameKa]) => ({ key, nameKa }));
  }, [summary.byTheme, records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (channel === 'all_contracts' && r.isSmpConsent) return false;
      if (channel === 'etender' && (r.isSmpConsent || (r.type !== 'NAT' && r.type !== 'SPA'))) {
        return false;
      }
      if (channel === 'cmr' && (r.isSmpConsent || r.type !== 'CMR')) return false;
      if (channel === 'smp' && !r.isSmpConsent) return false;

      if (buyerScope === 'city_hall' && !r.isCityHall) return false;
      if (buyerScope === 'nnle' && r.isCityHall) return false;

      if (selectedTheme !== 'all' && r.themeKey !== selectedTheme) return false;

      if (onlySingleBidder && !r.isSingleBidder) return false;
      if (onlyMultiYear && !r.isMultiYear) return false;

      if (q) {
        const haystack = `${r.id} ${r.title} ${r.supplier} ${r.buyer}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [records, searchQuery, channel, buyerScope, selectedTheme, onlySingleBidder, onlyMultiYear]);

  const filteredMetrics = useMemo(() => {
    let signedCount = 0;
    let contractedSum = 0;
    let estimatedSum = 0;
    for (const r of filteredRecords) {
      if (r.contractGel != null) {
        signedCount += 1;
        contractedSum += r.contractGel;
      }
      if (r.estimatedGel != null) {
        estimatedSum += r.estimatedGel;
      }
    }
    return { signedCount, contractedSum, estimatedSum };
  }, [filteredRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredRecords.slice(pageStart, pageStart + PAGE_SIZE);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    channel !== 'all_contracts' ||
    buyerScope !== 'all' ||
    selectedTheme !== 'all' ||
    onlySingleBidder ||
    onlyMultiYear;

  const resetFilters = () => {
    setSearchQuery('');
    setChannel('all_contracts');
    setBuyerScope('all');
    setSelectedTheme('all');
    setOnlySingleBidder(false);
    setOnlyMultiYear(false);
    setPage(1);
  };

  return (
    <div className="space-y-8">
      {/* KPI row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="გაფორმებული კონტრაქტები (2026)"
          value={formatGelCompact(summary.contractedTotalGel)}
          sublabel={`${formatNumber(summary.contractedCount)} ხელშეკრულება · ელ. ტენდერი ${formatPct((summary.etenderGel / summary.contractedTotalGel) * 100, 1)}`}
          deltaLabel={`CMR: ${formatNumber(summary.cmrCount)} (${formatGelCompact(summary.cmrGel)})`}
          tone="neutral"
          metricType="contract"
          source={procSource}
        />
        <KpiCard
          label="ერთი მონაწილით (ღირებულებით)"
          value={formatPct(summary.singleBidderValuePct, 2)}
          sublabel={`${formatGelCompact(summary.singleBidderValueGel)} · ${formatNumber(summary.singleBidderCount)} ტენდერი`}
          deltaLabel={`რაოდენობრივად: ${formatPct(summary.singleBidderCountPct, 2)}`}
          tone="caution"
          metricType="risk"
          source={procSource}
        />
        <KpiCard
          label="ტოპ-1 მიმწოდებლის კონცენტრაცია"
          value={topSupplier ? formatPct(topSupplier.sharePct, 1) : '—'}
          sublabel={topSupplier ? topSupplier.name : undefined}
          deltaLabel={
            topSupplier
              ? `${formatGelCompact(topSupplier.totalGel)} · ${topSupplier.contractCount} კონტრაქტი`
              : undefined
          }
          tone="caution"
          metricType="risk"
          source={procSource}
        />
        <KpiCard
          label="მრავალწლიანი კონტრაქტები (2027–2029)"
          value={formatGelCompact(summary.multiYearGel)}
          sublabel={`${formatNumber(summary.multiYearCount)} კონტრაქტი სცილდება 2026 წელს`}
          deltaLabel={`2025 გადმოსული: ${formatNumber(summary.carryover2025Count)} (${formatGelCompact(summary.carryover2025Gel)})`}
          tone="neutral"
          metricType="contract"
          source={procSource}
        />
      </section>

      {/* Methodology callout */}
      <aside className="bg-surface border border-hairline border-l-4 border-l-civic-blue rounded-md p-5 flex items-start gap-3.5 shadow-card">
        <Info className="w-4 h-4 text-civic-blue mt-0.5 shrink-0" strokeWidth={1.65} />
        <div className="space-y-1.5 text-[13px] leading-relaxed text-ink-muted min-w-0">
          <p className="text-ink font-medium">
            მეთოდოლოგიური განმარტება: გაფორმებული კონტრაქტები ≠ 2026 წლის საკასო შესრულება
          </p>
          <p>
            2026 წელს გაფორმებული{' '}
            <span className="font-medium text-ink tabular-nums">
              {formatNumber(summary.multiYearCount)} მრავალწლიანი კონტრაქტი (
              {formatGelCompact(summary.multiYearGel)})
            </span>{' '}
            ვრცელდება 2027–2029 წლებზე, ხოლო 2025 წლიდან გადმოსული{' '}
            <span className="font-medium text-ink tabular-nums">
              {formatNumber(summary.carryover2025Count)} ტენდერი (
              {formatGelCompact(summary.carryover2025Gel)})
            </span>{' '}
            ცალკეა აღრიცხული.{' '}
            <span className="font-medium text-ink tabular-nums">
              {formatNumber(summary.smpConsentCount)} SMP თანხმობის მოთხოვნა (
              {formatGelCompact(summary.smpConsentReqGel)})
            </span>{' '}
            გამოყოფილია ცალკე ფილტრში და{' '}
            <strong className="font-semibold text-ink">არასდროს ემატება</strong> გაფორმებული
            კონტრაქტების ჯამს.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <SourceBadge source={procSource} compact label="შესყიდვების ბაზა" />
            <SourceBadge source={data.sources['ch_11m']} compact label="11 თვის ხაზინა" />
          </div>
        </div>
      </aside>

      {/* Charts row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="ტოპ 10 მიმწოდებელი (კონტრაქტების ჯამი)"
          subtitle="2026 წელს გაფორმებული ელ. ტენდერებისა და CMR ხელშეკრულებების მიხედვით; #1 მიმწოდებელი გამოყოფილია."
          source={procSource}
          footerNote="შესყიდვების პორტალი / TenderMonitor; წილი დათვლილია 36.86 მლნ ₾ ჯამური კონტრაქტებიდან."
        >
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={supplierChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E3DC" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(0)} მლნ`}
                  axisLine={{ stroke: '#E6E3DC' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={152}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11.5, fill: '#525B65' }}
                />
                <Tooltip content={<SupplierTooltip />} cursor={{ fill: '#F2EFE9', opacity: 0.65 }} />
                <Bar dataKey="totalGel" radius={[0, 3, 3, 0]} barSize={20}>
                  {supplierChartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.isTop1 ? '#1E4E79' : '#9AA4B0'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="ხარჯების განაწილება თემების მიხედვით"
          subtitle="ტოპ 8 თემატური კატეგორია გაფორმებული კონტრაქტების ღირებულებით (მლნ ₾)."
          source={procSource}
          footerNote="არ შედის SMP თანხმობის მოთხოვნები და ჯერ არგაფორმებული ტენდერები."
        >
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={themeChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E3DC" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(0)} მლნ`}
                  axisLine={{ stroke: '#E6E3DC' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={168}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11.5, fill: '#525B65' }}
                />
                <Tooltip content={<ThemeTooltip />} cursor={{ fill: '#F2EFE9', opacity: 0.65 }} />
                <Bar dataKey="totalGel" radius={[0, 3, 3, 0]} barSize={20}>
                  {themeChartData.map((entry, idx) => (
                    <Cell
                      key={entry.key}
                      fill={idx === 0 ? '#1E4E79' : idx < 3 ? '#3A6B94' : '#9AA4B0'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      {/* Interactive Procurement Explorer */}
      <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
        <header className="px-6 pt-5 pb-4 border-b border-hairline/70 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-serif text-[18px] font-semibold text-ink leading-snug">
              შესყიდვების ინტერაქტიული რეესტრი ({formatNumber(records.length)} ჩანაწერი)
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              ძიება ID-ით, საგნით, მიმწოდებლით ან შემსყიდველით. ნაგულისხმევად SMP თანხმობები
              გამორიცხულია ორმაგი აღრიცხვის თავიდან ასაცილებლად.
            </p>
          </div>
          <SourceBadge source={procSource} />
        </header>

        {/* Controls */}
        <div className="p-5 sm:p-6 bg-surface-muted/40 border-b border-hairline space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="relative lg:col-span-5">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="ძიება: ID (NAT/SPA/CMR), საგანი, მიმწოდებელი, შემსყიდველი…"
                className="w-full h-10 pl-9 pr-3 rounded border border-hairline bg-surface text-[13px] text-ink placeholder:text-ink-subtle focus:border-civic-blue"
              />
            </div>

            <div className="lg:col-span-4">
              <select
                aria-label="თემატური კატეგორია"
                value={selectedTheme}
                onChange={(e) => {
                  setSelectedTheme(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 px-3 rounded border border-hairline bg-surface text-[13px] text-ink focus:border-civic-blue"
              >
                <option value="all">ყველა თემა ({themeOptions.length})</option>
                {themeOptions.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.nameKa}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 flex items-center gap-1.5">
              <div className="inline-flex rounded border border-hairline bg-surface p-0.5 w-full">
                {BUYER_OPTIONS.map((opt) => {
                  const active = buyerScope === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setBuyerScope(opt.value);
                        setPage(1);
                      }}
                      className={[
                        'flex-1 h-8 px-2 rounded-[3px] text-xs font-medium transition-colors whitespace-nowrap',
                        active
                          ? 'bg-civic-blue text-white'
                          : 'text-ink-muted hover:text-ink hover:bg-surface-muted/70',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CHANNEL_OPTIONS.map((opt) => {
                const active = channel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setChannel(opt.value);
                      if (opt.value === 'smp') {
                        setOnlySingleBidder(false);
                        setOnlyMultiYear(false);
                      }
                      setPage(1);
                    }}
                    className={[
                      'px-3 py-1.5 rounded border text-xs font-medium transition-colors',
                      active
                        ? opt.value === 'smp'
                          ? 'bg-[#FAF3E8] border-[#EAD4B5] text-[#96570A]'
                          : 'bg-[#EEF3F7] border-[#CFDCE8] text-civic-blue'
                        : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted/70',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <span className="hidden sm:inline-block w-px h-5 bg-hairline mx-1" aria-hidden="true" />

              <button
                type="button"
                disabled={channel === 'smp'}
                onClick={() => {
                  setOnlySingleBidder((prev) => !prev);
                  setPage(1);
                }}
                className={[
                  'px-2.5 py-1.5 rounded border text-xs font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed',
                  onlySingleBidder
                    ? 'bg-[#FAF3E8] border-[#EAD4B5] text-[#96570A]'
                    : 'bg-surface border-hairline text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                1 მონაწილე
              </button>

              <button
                type="button"
                disabled={channel === 'smp'}
                onClick={() => {
                  setOnlyMultiYear((prev) => !prev);
                  setPage(1);
                }}
                className={[
                  'px-2.5 py-1.5 rounded border text-xs font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed',
                  onlyMultiYear
                    ? 'bg-[#EEF3F7] border-[#CFDCE8] text-civic-blue'
                    : 'bg-surface border-hairline text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                მრავალწლიანი
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.6} />
                  გასუფთავება
                </button>
              )}
            </div>
          </div>

          {/* Dynamic summary bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline/70 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-muted tabular-nums">
              <span>
                ნაჩვენებია:{' '}
                <strong className="font-semibold text-ink">
                  {formatNumber(filteredRecords.length)}
                </strong>{' '}
                ჩანაწერი
              </span>
              {channel === 'smp' ? (
                <span className="text-[#96570A] font-medium">
                  SMP რეჟიმი — სავარაუდო მოთხოვნილი ჯამი:{' '}
                  {formatGel(filteredMetrics.estimatedSum)} (არ შედის 36.86 მლნ ₾ კონტრაქტებში)
                </span>
              ) : (
                <span>
                  გაფორმებული ({formatNumber(filteredMetrics.signedCount)}):{' '}
                  <strong className="font-semibold text-ink">
                    {formatGel(filteredMetrics.contractedSum)}
                  </strong>
                </span>
              )}
            </div>
            <span className="text-ink-subtle tabular-nums">
              გვერდი {safePage} / {totalPages}
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/30 text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                <th className="py-3 pl-6 pr-3 whitespace-nowrap">ID / თარიღი</th>
                <th className="py-3 px-3">შემსყიდველი და საგანი</th>
                <th className="py-3 px-3">მიმწოდებელი</th>
                <th className="py-3 px-3">ტიპი / თემა</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">ღირებულება</th>
                <th className="py-3 px-3">სტატუსი</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყარო</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 text-[13px]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center text-sm text-ink-muted">
                    შერჩეული ფილტრებით ჩანაწერი ვერ მოიძებნა. სცადეთ ძიების პარამეტრების შეცვლა.
                  </td>
                </tr>
              ) : (
                pageRows.map((record) => {
                  const hasContract = record.contractGel != null;
                  const amountValue = hasContract ? record.contractGel : record.estimatedGel;
                  const amountLabel = hasContract ? 'კონტრ.' : 'სავარ.';
                  const safeLink = isSafeHttpUrl(record.url);

                  return (
                    <tr
                      key={`${record.id}-${record.date}`}
                      className="hover:bg-surface-muted/35 transition-colors align-top"
                    >
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap tabular-nums">
                        <div className="font-medium text-ink text-xs">{record.id}</div>
                        <div className="text-[11px] text-ink-subtle mt-0.5">{record.date}</div>
                      </td>

                      <td className="py-3.5 px-3 max-w-[340px]">
                        <div className="text-[11px] font-medium text-ink-muted leading-snug mb-1">
                          {record.buyer}
                        </div>
                        <div className="text-[12.5px] text-ink leading-snug line-clamp-2" title={record.title}>
                          {record.title}
                        </div>
                        {(record.isSingleBidder || record.isMultiYear || record.isSmpConsent) && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {record.isSingleBidder && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-[#EAD4B5] bg-[#FAF3E8] text-[#96570A] text-[10.5px] font-medium leading-none">
                                1 მონაწილე
                              </span>
                            )}
                            {record.isMultiYear && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-[#CFDCE8] bg-[#EEF3F7] text-civic-blue text-[10.5px] font-medium leading-none">
                                მრავალწლიანი
                              </span>
                            )}
                            {record.isSmpConsent && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-hairline bg-surface-muted text-ink-muted text-[10.5px] font-medium leading-none">
                                SMP მოთხოვნა
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 max-w-[190px]">
                        {record.supplier ? (
                          <span className="text-[12.5px] text-ink leading-snug block">
                            {record.supplier}
                          </span>
                        ) : (
                          <span className="text-xs text-ink-subtle">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="inline-block px-1.5 py-0.5 rounded border border-hairline bg-surface-muted text-[10.5px] font-semibold text-ink tabular-nums">
                          {record.type}
                        </span>
                        <div
                          className="text-[11px] text-ink-muted mt-1 max-w-[160px] truncate"
                          title={record.themeKa}
                        >
                          {record.themeKa}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums">
                        <div className="font-medium text-ink text-[12.5px]">
                          {formatGel(amountValue)}
                        </div>
                        {amountValue != null && (
                          <div className="text-[10.5px] text-ink-subtle mt-0.5">{amountLabel}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 max-w-[170px]">
                        <span
                          className={[
                            'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium leading-snug',
                            getStatusBadgeClass(record.status),
                          ].join(' ')}
                        >
                          {record.status}
                        </span>
                      </td>

                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        {safeLink ? (
                          <a
                            href={record.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="ოფიციალური ბმული შესყიდვების პორტალზე"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline bg-surface text-[11px] font-medium text-civic-blue hover:bg-[#EEF3F7] hover:border-[#CFDCE8] transition-colors"
                          >
                            <span>ბმული</span>
                            <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                          </a>
                        ) : (
                          <span className="text-xs text-ink-subtle">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-hairline flex flex-wrap items-center justify-between gap-3 bg-surface">
            <span className="text-xs text-ink-muted tabular-nums">
              {formatNumber(pageStart + 1)}–
              {formatNumber(Math.min(pageStart + PAGE_SIZE, filteredRecords.length))} /{' '}
              {formatNumber(filteredRecords.length)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-hairline bg-surface text-xs font-medium text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-muted transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
                წინა
              </button>
              <span className="px-2.5 text-xs text-ink-muted tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-hairline bg-surface text-xs font-medium text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-muted transition-colors"
              >
                შემდეგი
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.65} />
              </button>
            </div>
          </div>
        )}

        {/* Honest footnote */}
        <footer className="px-6 py-3.5 bg-surface-muted/50 border-t border-hairline/80 text-[11.5px] leading-relaxed text-ink-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            შენიშვნა: TenderMonitor-ის CMR (გამარტივებული შესყიდვების) ნაკადს აქვს ~3-დღიანი
            ტექნიკური დაყოვნება (23–25 დეკემბერი). გარდა ამისა, სტრიქონებში მონიშნული 4
            გვიანდელი „1 მონაწილე“ ტენდერი გამოყვანილია ოფიციალურ აგრეგატულ მონაცემებთან
            სხვაობის შედარებით.
          </p>
          <SourceBadge source={procSource} compact className="self-start sm:self-center shrink-0" />
        </footer>
      </section>
    </div>
  );
}
