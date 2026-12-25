import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  History,
  Layers,
  ListChecks,
  Search,
  X,
} from 'lucide-react';
import type {
  EconomicRow,
  HistoricalYearRow,
  NnleEntity,
  ProgramPriority,
  ProgramSubprogram,
  ScannerData,
} from '../types/scanner';
import { ChartCard } from '../components/ChartCard';
import { KpiCard } from '../components/KpiCard';
import { SourceBadge } from '../components/SourceBadge';
import {
  formatGel,
  formatGelCompact,
  formatNumber,
  formatPct,
} from '../utils/format';

export interface BudgetViewProps {
  data: ScannerData;
}

type BudgetSubTab = 'programs' | 'economic' | 'nnles' | 'history';
type SortDirection = 'asc' | 'desc';
type SubprogramSortKey = 'code' | 'plan11mGel' | 'actual11mGel' | 'execPct';
type NnleSortKey =
  | 'name'
  | 'staffCount'
  | 'totalReceiptsGel'
  | 'municipalTransferGel'
  | 'ownRevenueGel'
  | 'wagesGel'
  | 'fuelMaintGel';

const GRID_STROKE = '#EAE6DF';
const AXIS_TICK = { fill: '#525B65', fontSize: 12 };
const COLOR_PLAN = '#1E4E79';
const COLOR_ACTUAL = '#1B6B53';
const COLOR_AMBER = '#B4690E';

const SUB_TABS: Array<{ id: BudgetSubTab; label: string; Icon: typeof Layers }> = [
  { id: 'programs', label: 'პროგრამული ჭრილი', Icon: Layers },
  { id: 'economic', label: 'ეკონომიკური ჭრილი', Icon: ListChecks },
  { id: 'nnles', label: 'ა(ა)იპ და შტატები', Icon: Building2 },
  { id: 'history', label: '2016–2026 ისტორია', Icon: History },
];

function formatMillionsAxis(value: number): string {
  if (value === 0) return '0';
  return `${(value / 1_000_000).toFixed(0)} მლნ`;
}

function shortenPriorityName(name: string): string {
  const map: Record<string, string> = {
    'მმართველობა და საერთო დანიშნულების ხარჯები': 'მმართველობა',
    'ინფრასტრუქტურის განვითარება': 'ინფრასტრუქტურა',
    'დასუფთავება და გარემოს დაცვა': 'დასუფთავება / გარემო',
    'განათლება': 'განათლება',
    'კულტურა, ახალგაზრდობა და სპორტი': 'კულტურა და სპორტი',
    'ჯანმრთელობის დაცვა და სოციალური უზრუნველყოფა': 'ჯანდაცვა / სოც.',
  };
  return map[name] ?? (name.length > 22 ? `${name.slice(0, 20)}…` : name);
}

function getExecBarColorClass(pct: number): string {
  if (pct < 25) return 'bg-civic-red';
  if (pct < 55) return 'bg-civic-amber';
  if (pct < 80) return 'bg-civic-blue';
  return 'bg-civic-teal';
}

function getExecTextColorClass(pct: number): string {
  if (pct < 25) return 'text-civic-red';
  if (pct < 55) return 'text-[#96570A]';
  if (pct < 80) return 'text-civic-blue';
  return 'text-civic-teal';
}

function SortIcon({
  active,
  direction,
}: {
  active: boolean;
  direction: SortDirection;
}) {
  if (!active) {
    return <ArrowUpDown className="w-3 h-3 text-ink-subtle/70" strokeWidth={1.6} />;
  }
  return direction === 'asc' ? (
    <ArrowUp className="w-3 h-3 text-civic-blue" strokeWidth={2} />
  ) : (
    <ArrowDown className="w-3 h-3 text-civic-blue" strokeWidth={2} />
  );
}

interface PriorityTooltipPayload {
  payload?: ProgramPriority & { shortName: string };
}

function PriorityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: PriorityTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-3 text-xs text-ink min-w-[240px]">
      <div className="text-[11px] text-ink-subtle tabular-nums">{row.code}</div>
      <div className="font-semibold text-ink leading-snug mb-2">{row.name}</div>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_PLAN }} />
            11 თვის გეგმა
          </span>
          <span className="font-medium">{formatGel(row.plan11mGel, 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_ACTUAL }} />
            11 თვის ფაქტი
          </span>
          <span className="font-semibold">{formatGel(row.actual11mGel, 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">ათვისება</span>
          <span className={`font-semibold ${getExecTextColorClass(row.execPct)}`}>
            {formatPct(row.execPct, 2)}
          </span>
        </div>
        {row.decree16PlanGel !== undefined && (
          <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-hairline/70">
            <span className="text-ink-muted">დადგენილება №16 გეგმა</span>
            <span className="font-medium text-ink">{formatGel(row.decree16PlanGel, 0)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface EconomicTooltipPayload {
  payload?: EconomicRow & { shortLabel: string };
}

function EconomicTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: EconomicTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-3 text-xs text-ink min-w-[235px]">
      <div className="text-[11px] text-ink-subtle tabular-nums">მუხლი {row.code}</div>
      <div className="font-semibold text-ink mb-2">{row.name}</div>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_PLAN }} />
            11 თვის გეგმა
          </span>
          <span className="font-medium">{formatGelCompact(row.plan11mGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_ACTUAL }} />
            11 თვის ფაქტი
          </span>
          <span className="font-semibold">{formatGelCompact(row.actual11mGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">ათვისება</span>
          <span className={`font-semibold ${getExecTextColorClass(row.execPct)}`}>
            {formatPct(row.execPct, 2)}
          </span>
        </div>
        {row.actual2025Gel !== undefined && (
          <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-hairline/70">
            <span className="text-ink-muted">2025 ფაქტი</span>
            <span className="text-ink">{formatGelCompact(row.actual2025Gel)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface HistoryChartPoint extends HistoricalYearRow {
  revenuesFull: number | null;
  expensesFull: number | null;
  capexFull: number | null;
  revenuesPartial: number | null;
  expensesPartial: number | null;
  capexPartial: number | null;
}

interface HistoryTooltipPayload {
  payload?: HistoryChartPoint;
}

function HistoryTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: HistoryTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-3 text-xs text-ink min-w-[230px]">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="font-semibold text-ink tabular-nums">{row.label}</span>
        {row.isPartial && (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF3E8] border border-[#EAD4B5] text-[#96570A]">
            არასრული წელი
          </span>
        )}
      </div>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2.5 h-0.5 rounded-full" style={{ backgroundColor: COLOR_PLAN }} />
            შემოსავლები
          </span>
          <span className="font-semibold">{formatGelCompact(row.revenuesGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2.5 h-0.5 rounded-full" style={{ backgroundColor: COLOR_AMBER }} />
            მიმდინარე ხარჯები
          </span>
          <span className="font-medium">{formatGelCompact(row.expensesGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2.5 h-0.5 rounded-full" style={{ backgroundColor: COLOR_ACTUAL }} />
            კაპიტალური ხარჯები
          </span>
          <span className="font-medium">{formatGelCompact(row.capexGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-hairline/70">
          <span className="text-ink-muted">სულ გადასახდელები</span>
          <span className="font-semibold text-ink">{formatGelCompact(row.totalPaymentsGel)}</span>
        </div>
      </div>
    </div>
  );
}

export function BudgetView({ data }: BudgetViewProps) {
  const [subTab, setSubTab] = useState<BudgetSubTab>('programs');

  // Programs filter/sort state
  const [parentFilter, setParentFilter] = useState<string>('all');
  const [subSearch, setSubSearch] = useState('');
  const [subSortKey, setSubSortKey] = useState<SubprogramSortKey>('code');
  const [subSortDir, setSubSortDir] = useState<SortDirection>('asc');

  // NNLE search/sort state
  const [nnleSearch, setNnleSearch] = useState('');
  const [nnleSortKey, setNnleSortKey] = useState<NnleSortKey>('totalReceiptsGel');
  const [nnleSortDir, setNnleSortDir] = useState<SortDirection>('desc');

  const priorityChartData = useMemo(
    () =>
      data.programs.priorities.map((p) => ({
        ...p,
        shortName: shortenPriorityName(p.name),
      })),
    [data.programs.priorities],
  );

  const priorityNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of data.programs.priorities) {
      map.set(p.code, shortenPriorityName(p.name));
    }
    return map;
  }, [data.programs.priorities]);

  const filteredSubprograms = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    const list = data.programs.subprograms.filter((sp: ProgramSubprogram) => {
      if (parentFilter !== 'all' && sp.parentCode !== parentFilter) return false;
      if (q) {
        return (
          sp.name.toLowerCase().includes(q) ||
          sp.code.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (subSortKey === 'code') {
        cmp = a.code.localeCompare(b.code);
      } else {
        cmp = a[subSortKey] - b[subSortKey];
      }
      return subSortDir === 'asc' ? cmp : -cmp;
    });
  }, [data.programs.subprograms, parentFilter, subSearch, subSortKey, subSortDir]);

  const economicChartRows = useMemo(
    () =>
      data.economicClassification.rows
        .filter((row) => row.code !== '2')
        .map((row) => ({
          ...row,
          shortLabel:
            row.code === '31'
              ? '31 · კაპიტ.'
              : row.code === '33'
                ? '33 · ვალი'
                : `${row.code} · ${row.name.split(' ')[0]}`,
        })),
    [data.economicClassification.rows],
  );

  const filteredNnles = useMemo(() => {
    const q = nnleSearch.trim().toLowerCase();
    const list = data.nnles.entities.filter((entity: NnleEntity) => {
      if (!q) return true;
      return (
        entity.name.toLowerCase().includes(q) ||
        (entity.taxId ?? '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (nnleSortKey === 'name') {
        cmp = a.name.localeCompare(b.name, 'ka');
      } else {
        const av = a[nnleSortKey] ?? 0;
        const bv = b[nnleSortKey] ?? 0;
        cmp = av - bv;
      }
      return nnleSortDir === 'asc' ? cmp : -cmp;
    });
  }, [data.nnles.entities, nnleSearch, nnleSortKey, nnleSortDir]);

  const nnleTotals = useMemo(
    () =>
      data.nnles.entities.reduce(
        (acc, e) => ({
          staff: acc.staff + e.staffCount,
          receipts: acc.receipts + e.totalReceiptsGel,
          transfer: acc.transfer + e.municipalTransferGel,
          own: acc.own + e.ownRevenueGel,
          targeted: acc.targeted + e.targetedGel,
          wages: acc.wages + e.wagesGel,
          fuel: acc.fuel + (e.fuelMaintGel ?? 0),
        }),
        { staff: 0, receipts: 0, transfer: 0, own: 0, targeted: 0, wages: 0, fuel: 0 },
      ),
    [data.nnles.entities],
  );

  const historyChartData = useMemo<HistoryChartPoint[]>(() => {
    const rows = data.historical2016_2026.rows;
    const lastFullIdx = rows.reduce((idx, r, i) => (!r.isPartial ? i : idx), -1);
    return rows.map((row, idx) => {
      const isLastFull = idx === lastFullIdx;
      return {
        ...row,
        revenuesFull: !row.isPartial ? row.revenuesGel : null,
        expensesFull: !row.isPartial ? row.expensesGel : null,
        capexFull: !row.isPartial ? row.capexGel : null,
        revenuesPartial: row.isPartial || isLastFull ? row.revenuesGel : null,
        expensesPartial: row.isPartial || isLastFull ? row.expensesGel : null,
        capexPartial: row.isPartial || isLastFull ? row.capexGel : null,
      };
    });
  }, [data.historical2016_2026.rows]);

  const partialYearLabel = data.historical2016_2026.rows.find((r) => r.isPartial)?.label;

  const toggleSubSort = (key: SubprogramSortKey) => {
    if (subSortKey === key) {
      setSubSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSubSortKey(key);
      setSubSortDir(key === 'code' || key === 'execPct' ? 'asc' : 'desc');
    }
  };

  const toggleNnleSort = (key: NnleSortKey) => {
    if (nnleSortKey === key) {
      setNnleSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setNnleSortKey(key);
      setNnleSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header + Section Switcher Pills */}
      <header className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-serif text-[24px] font-semibold text-ink leading-tight">
              ბიუჯეტი და ხარჯები
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted">
              11 თვის საკასო შესრულება (1 დეკ. 2026), დაზუსტებული დადგენილება №16,
              მუნიციპალური ა(ა)იპ-ები და 10-წლიანი დინამიკა.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SourceBadge source={data.sources['ch_11m']} compact label="11 თვე" />
            <SourceBadge source={data.sources['sk_d16']} compact label="№16 გეგმა" />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="ბიუჯეტის განყოფილებები"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {SUB_TABS.map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                className={[
                  'inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-[13px] font-medium border transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'bg-civic-blue text-white border-civic-blue shadow-card'
                    : 'bg-surface text-ink-muted border-hairline hover:text-ink hover:border-civic-blue/35 hover:bg-paper',
                ].join(' ')}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={active ? 1.85 : 1.5} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* SECTION 1: პროგრამული ჭრილი */}
      {subTab === 'programs' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Grouped Horizontal Bar Chart of 6 Priorities */}
            <ChartCard
              className="xl:col-span-7"
              title="6 ძირითადი პრიორიტეტი — გეგმა და ფაქტი (11 თვე)"
              subtitle="1 დეკემბრის გეგმა და საკასო ათვისება. მიიტანეთ კურსორი №16 დაზუსტებული წლიური გეგმის სანახავად."
              source={data.sources[data.programs.sourceId]}
              footerNote="ინფრასტრუქტურა (02 00) ბიუჯეტის 58.9%-ია, თუმცა ათვისება 49.66%-ზეა."
              headerRight={
                <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_PLAN }} />
                    11 თვის გეგმა
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_ACTUAL }} />
                    11 თვის ფაქტი
                  </span>
                </div>
              }
            >
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={priorityChartData}
                    layout="vertical"
                    margin={{ top: 6, right: 18, left: 6, bottom: 4 }}
                    barGap={3}
                    barCategoryGap="24%"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                    <XAxis
                      type="number"
                      tick={AXIS_TICK}
                      axisLine={{ stroke: '#E6E3DC' }}
                      tickLine={false}
                      tickFormatter={formatMillionsAxis}
                      domain={[0, 44_000_000]}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={142}
                      tick={{ fill: '#14191F', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<PriorityTooltip />}
                      cursor={{ fill: '#F2EFE9', opacity: 0.65 }}
                    />
                    <Bar
                      dataKey="plan11mGel"
                      name="11 თვის გეგმა"
                      fill={COLOR_PLAN}
                      radius={[0, 3, 3, 0]}
                      maxBarSize={14}
                    />
                    <Bar
                      dataKey="actual11mGel"
                      name="11 თვის ფაქტი"
                      fill={COLOR_ACTUAL}
                      radius={[0, 3, 3, 0]}
                      maxBarSize={14}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Worst Executing Programs */}
            <section className="xl:col-span-5 bg-surface border border-hairline rounded-md shadow-card flex flex-col min-w-0 overflow-hidden">
              <header className="px-6 pt-5 pb-4 border-b border-hairline/70 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-serif text-[17px] font-semibold text-ink leading-snug">
                    ყველაზე დაბალი ათვისების პროგრამები
                  </h3>
                  <p className="text-xs text-ink-muted">
                    100 ათას ლარზე მეტი გეგმის მქონე მუხლები 11 თვის მდგომარეობით.
                  </p>
                </div>
                <SourceBadge source={data.sources[data.programs.sourceId]} compact />
              </header>

              <div className="p-5 flex-1 space-y-3.5 overflow-y-auto max-h-[388px]">
                {data.programs.worstExecuting.map((item, idx) => {
                  const isCritical = item.execPct < 25;
                  return (
                    <div key={item.code} className="space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-ink-subtle tabular-nums w-4">
                              {idx + 1}.
                            </span>
                            <span className="text-[11px] font-medium text-ink-subtle tabular-nums">
                              {item.code}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-ink leading-snug pl-[22px] line-clamp-2">
                            {item.name}
                          </p>
                        </div>
                        <span
                          className={[
                            'shrink-0 text-xs font-semibold tabular-nums px-1.5 py-0.5 rounded border',
                            isCritical
                              ? 'bg-[#F9EDED] text-[#8F2A2A] border-[#E6CACA]'
                              : 'bg-[#FAF3E8] text-[#96570A] border-[#EAD4B5]',
                          ].join(' ')}
                        >
                          {formatPct(item.execPct, 1)}
                        </span>
                      </div>

                      <div className="pl-[22px] space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                          <div
                            className={[
                              'h-full rounded-full transition-all',
                              isCritical ? 'bg-civic-red' : 'bg-civic-amber',
                            ].join(' ')}
                            style={{ width: `${Math.max(item.execPct > 0 ? 2 : 0, Math.min(100, item.execPct))}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-ink-subtle tabular-nums">
                          <span>
                            {formatGelCompact(item.actual11mGel)} / {formatGelCompact(item.plan11mGel)}
                          </span>
                          <SourceBadge source={data.sources[item.sourceId]} compact />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 6 Priorities Table */}
          <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <header className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-[17px] font-semibold text-ink">
                  პრიორიტეტების შემაჯამებელი ცხრილი
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  დააწკაპუნეთ პრიორიტეტზე ქვეპროგრამების გასაფილტრად.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <SourceBadge source={data.sources[data.programs.sourceId]} compact label="11 თვე" />
                <SourceBadge
                  source={data.sources[data.programs.decree16SourceId]}
                  compact
                  label="№16"
                />
              </div>
            </header>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-muted/50 border-b border-hairline text-[11px] text-ink-muted">
                    <th className="py-3 pl-6 pr-3 font-medium">კოდი</th>
                    <th className="py-3 px-3 font-medium">პრიორიტეტი</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">11 თვის გეგმა</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">11 თვის ფაქტი</th>
                    <th className="py-3 px-3 font-medium w-[170px]">ათვისება</th>
                    <th className="py-3 pl-3 pr-6 font-medium text-right whitespace-nowrap">
                      დადგ. №16 გეგმა
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 tabular-nums">
                  {data.programs.priorities.map((p) => {
                    const selected = parentFilter === p.code;
                    return (
                      <tr
                        key={p.code}
                        onClick={() =>
                          setParentFilter((prev) => (prev === p.code ? 'all' : p.code))
                        }
                        className={[
                          'cursor-pointer transition-colors',
                          selected ? 'bg-[#EEF3F7]/70' : 'hover:bg-paper/80',
                        ].join(' ')}
                      >
                        <td className="py-3 pl-6 pr-3 font-semibold text-civic-blue whitespace-nowrap">
                          {p.code}
                        </td>
                        <td className="py-3 px-3 font-medium text-ink min-w-[220px]">
                          {p.name}
                        </td>
                        <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                          {formatGel(p.plan11mGel, 0)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-ink whitespace-nowrap">
                          {formatGel(p.actual11mGel, 0)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-1.5 flex-1 rounded-full bg-surface-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${getExecBarColorClass(p.execPct)}`}
                                style={{ width: `${Math.min(100, Math.max(0, p.execPct))}%` }}
                              />
                            </div>
                            <span
                              className={`text-[11px] font-semibold w-12 text-right ${getExecTextColorClass(
                                p.execPct,
                              )}`}
                            >
                              {formatPct(p.execPct, 1)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right text-ink-muted whitespace-nowrap">
                          {p.decree16PlanGel !== undefined ? formatGel(p.decree16PlanGel, 0) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* All Subprograms Searchable & Filterable Table */}
          <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <header className="px-6 py-5 border-b border-hairline space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-[17px] font-semibold text-ink">
                    პროგრამები და ქვეპროგრამები ({formatNumber(filteredSubprograms.length)} /{' '}
                    {formatNumber(data.programs.subprograms.length)})
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    სრული პროგრამული კლასიფიკაცია 11 თვის საკასო ათვისებით.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.6}
                    />
                    <input
                      type="text"
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="ძებნა კოდით ან სახელით..."
                      className="w-full pl-8 pr-8 py-1.5 rounded border border-hairline bg-paper text-xs text-ink placeholder:text-ink-subtle focus:bg-surface"
                    />
                    {subSearch && (
                      <button
                        type="button"
                        onClick={() => setSubSearch('')}
                        aria-label="ძებნის გასუფთავება"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <SourceBadge source={data.sources[data.programs.sourceId]} compact />
                </div>
              </div>

              {/* parentCode filter pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setParentFilter('all')}
                  className={[
                    'px-2.5 py-1 rounded text-[11px] font-medium border transition-colors',
                    parentFilter === 'all'
                      ? 'bg-civic-blue text-white border-civic-blue'
                      : 'bg-paper text-ink-muted border-hairline hover:text-ink hover:border-civic-blue/35',
                  ].join(' ')}
                >
                  ყველა
                </button>
                {data.programs.priorities.map((p) => {
                  const active = parentFilter === p.code;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => setParentFilter(p.code)}
                      className={[
                        'px-2.5 py-1 rounded text-[11px] font-medium border transition-colors tabular-nums',
                        active
                          ? 'bg-civic-blue text-white border-civic-blue'
                          : 'bg-paper text-ink-muted border-hairline hover:text-ink hover:border-civic-blue/35',
                      ].join(' ')}
                    >
                      {p.code} · {shortenPriorityName(p.name)}
                    </button>
                  );
                })}
              </div>
            </header>

            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-surface-muted border-b border-hairline text-[11px] text-ink-muted">
                  <tr>
                    <th className="py-2.5 pl-6 pr-3 font-medium whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSubSort('code')}
                        className="inline-flex items-center gap-1 hover:text-ink"
                      >
                        კოდი
                        <SortIcon active={subSortKey === 'code'} direction={subSortDir} />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 font-medium">დასახელება</th>
                    <th className="py-2.5 px-3 font-medium whitespace-nowrap hidden md:table-cell">
                      პრიორიტეტი
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSubSort('plan11mGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        გეგმა (11 თვე)
                        <SortIcon active={subSortKey === 'plan11mGel'} direction={subSortDir} />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSubSort('actual11mGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        ფაქტი (11 თვე)
                        <SortIcon active={subSortKey === 'actual11mGel'} direction={subSortDir} />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 font-medium w-[155px]">
                      <button
                        type="button"
                        onClick={() => toggleSubSort('execPct')}
                        className="inline-flex items-center gap-1 hover:text-ink"
                      >
                        ათვისება
                        <SortIcon active={subSortKey === 'execPct'} direction={subSortDir} />
                      </button>
                    </th>
                    <th className="py-2.5 pl-2 pr-6 font-medium text-right">წყარო</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/60 tabular-nums">
                  {filteredSubprograms.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-ink-subtle">
                        მოცემული ფილტრით ჩანაწერი ვერ მოიძებნა.
                      </td>
                    </tr>
                  ) : (
                    filteredSubprograms.map((sp) => {
                      const depth = sp.code.trim().split(/\s+/).length;
                      const isTop = depth === 2;
                      return (
                        <tr
                          key={sp.code}
                          className={[
                            'hover:bg-paper/80 transition-colors',
                            isTop ? 'bg-surface-muted/25' : '',
                          ].join(' ')}
                        >
                          <td
                            className={[
                              'py-2.5 pl-6 pr-3 whitespace-nowrap',
                              isTop ? 'font-semibold text-ink' : 'text-ink-muted',
                            ].join(' ')}
                          >
                            {sp.code}
                          </td>
                          <td
                            className={[
                              'py-2.5 px-3 leading-snug min-w-[240px] max-w-md',
                              isTop ? 'font-semibold text-ink' : 'text-ink',
                              depth >= 4 ? 'pl-6' : depth === 3 ? 'pl-4' : '',
                            ].join(' ')}
                          >
                            {sp.name}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-ink-subtle whitespace-nowrap hidden md:table-cell">
                            {priorityNameMap.get(sp.parentCode) ?? sp.parentCode}
                          </td>
                          <td className="py-2.5 px-3 text-right text-ink-muted whitespace-nowrap">
                            {formatGel(sp.plan11mGel, 0)}
                          </td>
                          <td
                            className={[
                              'py-2.5 px-3 text-right whitespace-nowrap',
                              isTop ? 'font-semibold text-ink' : 'text-ink',
                            ].join(' ')}
                          >
                            {formatGel(sp.actual11mGel, 0)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 flex-1 rounded-full bg-surface-muted overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${getExecBarColorClass(sp.execPct)}`}
                                  style={{ width: `${Math.min(100, Math.max(0, sp.execPct))}%` }}
                                />
                              </div>
                              <span
                                className={`text-[11px] font-semibold w-11 text-right ${getExecTextColorClass(
                                  sp.execPct,
                                )}`}
                              >
                                {formatPct(sp.execPct, 1)}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 pl-2 pr-6 text-right">
                            <SourceBadge source={data.sources[sp.sourceId]} compact />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SECTION 2: ეკონომიკური ჭრილი */}
      {subTab === 'economic' && (
        <div className="space-y-8">
          <ChartCard
            title="ეკონომიკური კლასიფიკაცია — 11 თვის გეგმა და ფაქტი"
            subtitle="ჯამური მუხლი „2 — ხარჯები“ გამოტოვებულია გრაფიკზე, რათა არ მოხდეს ქვემუხლებთან (2.1–2.8) ორმაგი დათვლა."
            source={data.sources[data.economicClassification.sourceId]}
            footerNote="კაპიტალური მუხლი (31) ყველაზე დიდი კომპონენტია და მხოლოდ 49.33%-ით არის ათვისებული."
            headerRight={
              <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_PLAN }} />
                  11 თვის გეგმა
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_ACTUAL }} />
                  11 თვის ფაქტი
                </span>
              </div>
            }
          >
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={economicChartRows}
                  margin={{ top: 10, right: 16, left: 0, bottom: 26 }}
                  barGap={3}
                  barCategoryGap="22%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: '#525B65', fontSize: 11 }}
                    axisLine={{ stroke: '#E6E3DC' }}
                    tickLine={false}
                    angle={-20}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatMillionsAxis}
                    width={58}
                  />
                  <Tooltip
                    content={<EconomicTooltip />}
                    cursor={{ fill: '#F2EFE9', opacity: 0.65 }}
                  />
                  <Bar
                    dataKey="plan11mGel"
                    name="11 თვის გეგმა"
                    fill={COLOR_PLAN}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={22}
                  />
                  <Bar
                    dataKey="actual11mGel"
                    name="11 თვის ფაქტი"
                    fill={COLOR_ACTUAL}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <header className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-[17px] font-semibold text-ink">
                  შედარებითი ცხრილი — საწყისი №38, 11 თვე, №16 და 2025 ფაქტი
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  ყველა თანხა მითითებულია ზუსტ ლარებში.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SourceBadge
                  source={data.sources[data.economicClassification.sourceId]}
                  compact
                  label="11 თვე"
                />
                <SourceBadge
                  source={data.sources[data.economicClassification.decree16SourceId]}
                  compact
                  label="№16"
                />
                <SourceBadge
                  source={data.sources[data.economicClassification.baseline2025SourceId]}
                  compact
                  label="2025 ფაქტი"
                />
              </div>
            </header>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-muted/50 border-b border-hairline text-[11px] text-ink-muted">
                    <th className="py-3 pl-6 pr-3 font-medium">კოდი</th>
                    <th className="py-3 px-3 font-medium">ეკონომიკური მუხლი</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">საწყისი №38</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">11 თვის გეგმა</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">11 თვის ფაქტი</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">ათვისება</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">დადგ. №16</th>
                    <th className="py-3 pl-3 pr-6 font-medium text-right whitespace-nowrap">2025 ფაქტი</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 tabular-nums">
                  {data.economicClassification.rows.map((row) => {
                    const isMain = row.code === '2' || row.code === '31' || row.code === '33';
                    return (
                      <tr
                        key={row.code}
                        className={[
                          'hover:bg-paper/80 transition-colors',
                          isMain ? 'bg-surface-muted/35 font-semibold' : '',
                        ].join(' ')}
                      >
                        <td className="py-3 pl-6 pr-3 text-civic-blue font-semibold whitespace-nowrap">
                          {row.code}
                        </td>
                        <td
                          className={[
                            'py-3 px-3 text-ink min-w-[210px]',
                            !isMain ? 'pl-6 font-normal' : '',
                          ].join(' ')}
                        >
                          {row.name}
                        </td>
                        <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                          {row.initial38Gel !== undefined ? formatGel(row.initial38Gel, 0) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                          {formatGel(row.plan11mGel, 0)}
                        </td>
                        <td className="py-3 px-3 text-right text-ink whitespace-nowrap">
                          {formatGel(row.actual11mGel, 0)}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold ${getExecTextColorClass(
                              row.execPct,
                            )}`}
                          >
                            {formatPct(row.execPct, 2)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                          {row.decree16Gel !== undefined ? formatGel(row.decree16Gel, 0) : '—'}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right text-ink-muted whitespace-nowrap">
                          {row.actual2025Gel !== undefined ? formatGel(row.actual2025Gel, 0) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: ა(ა)იპ და შტატები */}
      {subTab === 'nnles' && (
        <div className="space-y-8">
          {/* 4-metric Staffing & Reserve Fund strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="მერიის საშტატო რიცხოვნობა"
              value={formatNumber(data.staffing.cityHallStaff)}
              sublabel={`წინა ნუსხა: ${data.staffing.cityHallPrevStaff} · მერის სარგო: ${formatGel(
                data.staffing.mayorMonthlyGel,
                0,
              )}/თვე`}
              deltaLabel={`საკონტრაქტო ლიმიტი: ${data.staffing.contractCap}`}
              tone="neutral"
              metricType="norm"
              source={data.sources[data.staffing.sourceId]}
            />
            <KpiCard
              label="საკრებულოს საშტატო რიცხოვნობა"
              value={formatNumber(data.staffing.sakrebuloStaff)}
              sublabel={`თავმჯდომარე: ${formatGel(data.staffing.chairMonthlyGel, 0)}/თვე`}
              deltaLabel={`წევრის ანაზღაურება: ${formatGel(
                data.staffing.councillorAllowanceGel,
                0,
              )}/თვე`}
              tone="neutral"
              metricType="norm"
              source={data.sources[data.staffing.sourceId]}
            />
            <KpiCard
              label="ა(ა)იპ-ების საშტატო ერთეულები"
              value={formatNumber(data.nnles.totalStaff)}
              sublabel={`${data.nnles.entities.length} ჩანაწერი / საქმიანობის ხაზი`}
              deltaLabel={`შრომის ფონდი: ${formatGelCompact(data.nnles.totalWagesGel)}`}
              tone="neutral"
              metricType="plan"
              source={data.sources[data.nnles.sourceId]}
            />
            <KpiCard
              label="სარეზერვო ფონდი (11 თვე)"
              value={`${formatNumber(data.staffing.reserveFundActualGel)} / ${formatGel(
                data.staffing.reserveFundPlanGel,
                0,
              )}`}
              sublabel="პროგრამა 01 02 01"
              deltaLabel="0.0% ათვისებული"
              tone="positive"
              metricType="actual"
              source={data.sources[data.staffing.reserveSourceId]}
            />
          </section>

          {/* Official NNLE Excel Formula Bug Amber Notice */}
          <section className="bg-[#FAF3E8] border border-[#EAD4B5] border-l-4 border-l-civic-amber rounded-md p-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="flex items-start gap-3 max-w-4xl">
                <AlertTriangle
                  className="w-5 h-5 text-[#96570A] shrink-0 mt-0.5"
                  strokeWidth={1.7}
                />
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[#7A4608]">
                    დადასტურებული ფორმულის შეცდომა მერიის ოფიციალურ ა(ა)იპ Excel ფაილში
                  </h3>
                  <p className="text-xs text-[#6B4210] leading-relaxed">
                    {data.nnles.formulaBugNoteKa}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs tabular-nums">
                    <span className="text-[#7A4608]">
                      ოფიციალური ჯამი (შეცდომით):{' '}
                      <strong className="line-through font-medium">
                        {formatGel(data.nnles.rawBuggyTotalGel, 0)}
                      </strong>
                    </span>
                    <span className="text-[#14191F]">
                      კორექტირებული ჯამი:{' '}
                      <strong className="font-semibold">
                        {formatGel(data.nnles.correctedTotalReceiptsGel, 0)}
                      </strong>
                    </span>
                    <span className="text-[#8F2A2A] font-semibold">
                      განსხვავება: −{formatGelCompact(data.nnles.understatedExpensesGel)} ხარჯებში / −
                      {formatGelCompact(data.nnles.understatedGel)} შემოსავლებში
                    </span>
                  </div>
                </div>
              </div>
              <div className="shrink-0 self-start">
                <SourceBadge source={data.sources[data.nnles.sourceId]} />
              </div>
            </div>
          </section>

          {/* 16 NNLEs Sortable Table */}
          <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <header className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-[17px] font-semibold text-ink">
                  მუნიციპალური ა(ა)იპ-ები ({data.nnles.entities.length} ხაზი)
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  კორექტირებული 2026 წლის საპროექტო დაფინანსება (სუბსიდია შედის ბიუჯეტის 2.5 მუხლში).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search
                    className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.6}
                  />
                  <input
                    type="text"
                    value={nnleSearch}
                    onChange={(e) => setNnleSearch(e.target.value)}
                    placeholder="ძებნა ა(ა)იპ-ით..."
                    className="w-full pl-8 pr-7 py-1.5 rounded border border-hairline bg-paper text-xs text-ink placeholder:text-ink-subtle focus:bg-surface"
                  />
                  {nnleSearch && (
                    <button
                      type="button"
                      onClick={() => setNnleSearch('')}
                      aria-label="ძებნის გასუფთავება"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <SourceBadge source={data.sources[data.nnles.sourceId]} compact />
              </div>
            </header>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-muted/50 border-b border-hairline text-[11px] text-ink-muted">
                    <th className="py-3 pl-6 pr-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-ink"
                      >
                        ორგანიზაცია
                        <SortIcon active={nnleSortKey === 'name'} direction={nnleSortDir} />
                      </button>
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('staffCount')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        შტატი
                        <SortIcon active={nnleSortKey === 'staffCount'} direction={nnleSortDir} />
                      </button>
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('totalReceiptsGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        სულ დაფინანსება
                        <SortIcon
                          active={nnleSortKey === 'totalReceiptsGel'}
                          direction={nnleSortDir}
                        />
                      </button>
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('municipalTransferGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        მუნიც. სუბსიდია
                        <SortIcon
                          active={nnleSortKey === 'municipalTransferGel'}
                          direction={nnleSortDir}
                        />
                      </button>
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('ownRevenueGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        საკუთარი შემ.
                        <SortIcon
                          active={nnleSortKey === 'ownRevenueGel'}
                          direction={nnleSortDir}
                        />
                      </button>
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('wagesGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        ხელფასები
                        <SortIcon active={nnleSortKey === 'wagesGel'} direction={nnleSortDir} />
                      </button>
                    </th>
                    <th className="py-3 pl-3 pr-6 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleNnleSort('fuelMaintGel')}
                        className="inline-flex items-center gap-1 hover:text-ink ml-auto"
                      >
                        საწვავი / მოვლა
                        <SortIcon active={nnleSortKey === 'fuelMaintGel'} direction={nnleSortDir} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 tabular-nums">
                  {filteredNnles.map((entity) => (
                    <tr key={entity.name} className="hover:bg-paper/80 transition-colors">
                      <td className="py-3 pl-6 pr-3 min-w-[240px]">
                        <div className="font-medium text-ink">{entity.name}</div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-subtle mt-0.5">
                          {entity.taxId && <span>ს/კ {entity.taxId}</span>}
                          {entity.targetedGel > 0 && (
                            <span className="text-civic-blue">
                              მიზნობრივი ტრანსფერი: {formatGel(entity.targetedGel, 0)}
                            </span>
                          )}
                          {entity.note && (
                            <span className="text-[#96570A]">{entity.note}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right text-ink whitespace-nowrap">
                        {formatNumber(entity.staffCount)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-ink whitespace-nowrap">
                        {formatGel(entity.totalReceiptsGel, 0)}
                      </td>
                      <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                        {entity.municipalTransferGel > 0
                          ? formatGel(entity.municipalTransferGel, 0)
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                        {entity.ownRevenueGel > 0 ? formatGel(entity.ownRevenueGel, 0) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                        {entity.wagesGel > 0 ? formatGel(entity.wagesGel, 0) : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right text-ink-muted whitespace-nowrap">
                        {(entity.fuelMaintGel ?? 0) > 0
                          ? formatGel(entity.fuelMaintGel ?? 0, 0)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-surface-muted/70 border-t border-hairline font-semibold text-ink tabular-nums">
                    <td className="py-3 pl-6 pr-3">კორექტირებული ჯამი</td>
                    <td className="py-3 px-3 text-right">{formatNumber(nnleTotals.staff)}</td>
                    <td className="py-3 px-3 text-right">{formatGel(nnleTotals.receipts, 0)}</td>
                    <td className="py-3 px-3 text-right">{formatGel(nnleTotals.transfer, 0)}</td>
                    <td className="py-3 px-3 text-right">{formatGel(nnleTotals.own, 0)}</td>
                    <td className="py-3 px-3 text-right">{formatGel(nnleTotals.wages, 0)}</td>
                    <td className="py-3 pl-3 pr-6 text-right">{formatGel(nnleTotals.fuel, 0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* 2 Municipal LLCs Table */}
          <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <header className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-[16px] font-semibold text-ink">
                  მუნიციპალური შპს-ები ({data.nnles.llcs.length} ორგანიზაცია)
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  საკუთარ შემოსავლებზე მოქმედი მუნიციპალიტეტის მიერ დაფუძნებული საწარმოები.
                </p>
              </div>
              <SourceBadge source={data.sources[data.nnles.sourceId]} compact />
            </header>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-muted/50 border-b border-hairline text-[11px] text-ink-muted">
                    <th className="py-2.5 pl-6 pr-3 font-medium">დასახელება</th>
                    <th className="py-2.5 px-3 font-medium whitespace-nowrap">ს/კ</th>
                    <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">შტატი</th>
                    <th className="py-2.5 pl-3 pr-6 font-medium text-right whitespace-nowrap">
                      საკუთარი შემოსავალი
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 tabular-nums">
                  {data.nnles.llcs.map((llc) => (
                    <tr key={llc.name} className="hover:bg-paper/80 transition-colors">
                      <td className="py-3 pl-6 pr-3 font-medium text-ink">{llc.name}</td>
                      <td className="py-3 px-3 text-ink-subtle whitespace-nowrap">
                        {llc.taxId ?? '—'}
                      </td>
                      <td className="py-3 px-3 text-right text-ink whitespace-nowrap">
                        {formatNumber(llc.staffCount)}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right font-semibold text-ink whitespace-nowrap">
                        {formatGel(llc.ownRevenueGel, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SECTION 4: 2016–2026 ისტორია */}
      {subTab === 'history' && (
        <div className="space-y-8">
          <ChartCard
            title="ბიუჯეტის 10-წლიანი დინამიკა (2016–2026)"
            subtitle="სრული წლები (2016–2025) ნაჩვენებია უწყვეტი ხაზებით; 2026 (9 თვე) გამოყოფილია წყვეტილი ხაზით, რადგან არასრული წელია."
            source={data.sources[data.historical2016_2026.sourceId]}
            footerNote="წყარო: საქართველოს ფინანსთა სამინისტრო — მუნიციპალიტეტების დინამიკა (2026 წლის მონაცემი მხოლოდ 9 თვეს მოიცავს)."
            headerRight={
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: COLOR_PLAN }} />
                  შემოსავლები
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: COLOR_AMBER }} />
                  მიმდინარე ხარჯი
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: COLOR_ACTUAL }} />
                  კაპიტალური
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 border-t-2 border-dashed border-ink-subtle" />
                  9 თვე (არასრული)
                </span>
              </div>
            }
          >
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={historyChartData}
                  margin={{ top: 14, right: 20, left: 2, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                  {partialYearLabel && (
                    <ReferenceArea
                      x1="2025"
                      x2={partialYearLabel}
                      fill="#FAF3E8"
                      fillOpacity={0.65}
                      label={{
                        value: 'არასრული',
                        position: 'insideTopRight',
                        fill: '#96570A',
                        fontSize: 10,
                        offset: 6,
                      }}
                    />
                  )}
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#525B65', fontSize: 11 }}
                    axisLine={{ stroke: '#E6E3DC' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatMillionsAxis}
                    width={58}
                  />
                  <Tooltip content={<HistoryTooltip />} />

                  {/* Solid full-year lines 2016–2025 */}
                  <Line
                    type="monotone"
                    dataKey="revenuesFull"
                    stroke={COLOR_PLAN}
                    strokeWidth={2.3}
                    dot={{ r: 3, fill: COLOR_PLAN, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="expensesFull"
                    stroke={COLOR_AMBER}
                    strokeWidth={2.1}
                    dot={{ r: 3, fill: COLOR_AMBER, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="capexFull"
                    stroke={COLOR_ACTUAL}
                    strokeWidth={2.1}
                    dot={{ r: 3, fill: COLOR_ACTUAL, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                    connectNulls={false}
                  />

                  {/* Dashed transition into partial 2026 (9 months) */}
                  <Line
                    type="linear"
                    dataKey="revenuesPartial"
                    stroke={COLOR_PLAN}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: COLOR_PLAN, strokeWidth: 2 }}
                    activeDot={{ r: 5.5 }}
                    connectNulls={false}
                  />
                  <Line
                    type="linear"
                    dataKey="expensesPartial"
                    stroke={COLOR_AMBER}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: COLOR_AMBER, strokeWidth: 2 }}
                    activeDot={{ r: 5.5 }}
                    connectNulls={false}
                  />
                  <Line
                    type="linear"
                    dataKey="capexPartial"
                    stroke={COLOR_ACTUAL}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: COLOR_ACTUAL, strokeWidth: 2 }}
                    activeDot={{ r: 5.5 }}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <header className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-[17px] font-semibold text-ink">
                  წლიური მაჩვენებლები (2016–2026)
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  ფინანსთა სამინისტროს ისტორიული რიგი — ზუსტ ლარებში.
                </p>
              </div>
              <SourceBadge source={data.sources[data.historical2016_2026.sourceId]} compact />
            </header>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-muted/50 border-b border-hairline text-[11px] text-ink-muted">
                    <th className="py-3 pl-6 pr-3 font-medium">წელი</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">შემოსავლები</th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      მიმდინარე ხარჯები
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      კაპიტალური ხარჯები
                    </th>
                    <th className="py-3 px-3 font-medium text-right whitespace-nowrap">
                      კაპიტალურის წილი
                    </th>
                    <th className="py-3 pl-3 pr-6 font-medium text-right whitespace-nowrap">
                      სულ გადასახდელები
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 tabular-nums">
                  {data.historical2016_2026.rows.map((row) => {
                    const capexShare =
                      row.totalPaymentsGel > 0
                        ? (row.capexGel / row.totalPaymentsGel) * 100
                        : 0;
                    return (
                      <tr
                        key={row.label}
                        className={[
                          'hover:bg-paper/80 transition-colors',
                          row.isPartial ? 'bg-[#FAF3E8]/45' : '',
                        ].join(' ')}
                      >
                        <td className="py-3 pl-6 pr-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span className="font-semibold text-ink">{row.label}</span>
                            {row.isPartial && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FAF3E8] border border-[#EAD4B5] text-[10px] font-semibold text-[#96570A]">
                                არასრული
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-ink whitespace-nowrap">
                          {formatGel(row.revenuesGel, 0)}
                        </td>
                        <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                          {formatGel(row.expensesGel, 0)}
                        </td>
                        <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                          {formatGel(row.capexGel, 0)}
                        </td>
                        <td className="py-3 px-3 text-right text-civic-teal font-medium whitespace-nowrap">
                          {formatPct(capexShare, 1)}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-semibold text-ink whitespace-nowrap">
                          {formatGel(row.totalPaymentsGel, 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
