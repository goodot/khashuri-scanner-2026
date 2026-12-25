import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ExternalLink,
  Info,
  RotateCcw,
  Search,
  Shield,
  Wallet,
} from 'lucide-react';
import type {
  CityHallScaleItem,
  NnleAvgSalaryItem,
  OfficialDeclaration,
  OfficialOrgType,
  OfficialRecord,
  SakrebuloScaleItem,
  ScannerData,
} from '../types/scanner';
import { KpiCard } from '../components/KpiCard';
import { ChartCard } from '../components/ChartCard';
import { SourceBadge } from '../components/SourceBadge';
import { formatGel, formatGelCompact, formatNumber, formatPct } from '../utils/format';

export interface SalariesViewProps {
  data: ScannerData;
}

type PayMode = 'gross' | 'net_pension' | 'net_no_pension';
type OrgFilter = 'all' | OfficialOrgType;
type ScaleTab = 'city_hall' | 'sakrebulo' | 'nnle';

const PAY_MODES: { id: PayMode; label: string; shortLabel: string }[] = [
  { id: 'gross', label: 'დარიცხული (Gross)', shortLabel: 'დარიცხული' },
  {
    id: 'net_pension',
    label: 'ხელზე · 2% პენსიით (78.4%)',
    shortLabel: 'ხელზე (78.4%)',
  },
  {
    id: 'net_no_pension',
    label: 'ხელზე · პენსიის გარეშე (80%)',
    shortLabel: 'ხელზე (80%)',
  },
];

const ORG_META: Record<
  OfficialOrgType,
  { label: string; className: string }
> = {
  city_hall: {
    label: 'მერია',
    className: 'bg-[#EEF3F7] text-[#1E4E79] border-[#CFDCE8]',
  },
  sakrebulo: {
    label: 'საკრებულო',
    className: 'bg-[#ECF4F1] text-[#1B6B53] border-[#C9E0D8]',
  },
  nnle: {
    label: 'ა(ა)იპ',
    className: 'bg-[#F2EFE9] text-[#3F4852] border-[#DCD7CD]',
  },
};

function isSafeHttpUrl(url: string | undefined): url is string {
  return Boolean(url && /^https?:\/\//i.test(url));
}

function pickSummaryMayor(
  summary: ScannerData['salaries']['summary'],
  mode: PayMode,
): number {
  if (mode === 'net_pension') return summary.mayorMonthlyNetPensionGel;
  if (mode === 'net_no_pension') return summary.mayorMonthlyNetNoPensionGel;
  return summary.mayorMonthlyGrossGel;
}

function pickSummaryChair(
  summary: ScannerData['salaries']['summary'],
  mode: PayMode,
): number {
  if (mode === 'net_pension') return summary.chairMonthlyNetPensionGel;
  if (mode === 'net_no_pension') return summary.chairMonthlyNetNoPensionGel;
  return summary.chairMonthlyGrossGel;
}

function pickOfficialMonthly(row: OfficialRecord, mode: PayMode): number | null {
  if (mode === 'net_pension') return row.monthlyNetPensionGel;
  if (mode === 'net_no_pension') return row.monthlyNetNoPensionGel;
  return row.monthlyGrossGel;
}

function pickScaleMonthly(
  row: CityHallScaleItem | SakrebuloScaleItem,
  mode: PayMode,
): number {
  if (mode === 'net_pension') return row.monthlyNetPensionGel;
  if (mode === 'net_no_pension') return row.monthlyNetNoPensionGel;
  return row.monthlyGrossGel;
}

function pickNnleAvgMonthly(
  row: NnleAvgSalaryItem,
  mode: PayMode,
): number | null {
  if (mode === 'net_pension') return row.avgMonthlyNetPensionGel;
  if (mode === 'net_no_pension') return row.avgMonthlyNetNoPensionGel;
  return row.avgMonthlyGrossGel;
}

function isFlaggedDeclaration(dec: OfficialDeclaration): boolean {
  const combined = `${dec.periodKa} ${dec.noteKa}`;
  return /უზუსტ|ტექნიკ|სავარაუდო|#174554|შეცდომ/.test(combined);
}

function formatGelSmart(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const hasDecimals = Math.abs(value - Math.round(value)) > 0.004;
  return formatGel(value, hasDecimals ? 2 : 0);
}

function shortenNnleLabel(name: string, maxLen = 30): string {
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1).trimEnd()}…`;
}

export function SalariesView({ data }: SalariesViewProps) {
  const { salaries, sources } = data;
  const { summary, officials, cityHallScale, sakrebuloScale, nnleAvgSalaries, bonusesAndSupplements } =
    salaries;

  const [payMode, setPayMode] = useState<PayMode>('gross');
  const [searchQuery, setSearchQuery] = useState('');
  const [orgFilter, setOrgFilter] = useState<OrgFilter>('all');
  const [onlyDeclared, setOnlyDeclared] = useState(false);
  const [expandedOfficialId, setExpandedOfficialId] = useState<string | null>(null);
  const [scaleTab, setScaleTab] = useState<ScaleTab>('city_hall');

  const activeModeMeta = PAY_MODES.find((m) => m.id === payMode) ?? PAY_MODES[0];

  const summarySource = sources[summary.sourceId];
  const chDecreeSource = sources.sk_d11;
  const skDecreeSource = sources.sk_d3;
  const chGapSource = sources[bonusesAndSupplements.cityHallGapSourceId];
  const skGapSource = sources[bonusesAndSupplements.sakrebuloGapSourceId];
  const declPortalSource = sources[bonusesAndSupplements.declarationPortalSourceId];
  const nnleSource = sources.ch_nnle;
  const histSalarySource =
    sources[bonusesAndSupplements.historicalSakrebulo[0]?.sourceId ?? 'sk_hist_salary'];

  const orgCounts = useMemo(() => {
    const counts = { all: officials.length, city_hall: 0, sakrebulo: 0, nnle: 0, declared: 0 };
    for (const o of officials) {
      counts[o.orgType] += 1;
      if (o.declaration) counts.declared += 1;
    }
    return counts;
  }, [officials]);

  const filteredOfficials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return officials.filter((o) => {
      if (orgFilter !== 'all' && o.orgType !== orgFilter) return false;
      if (onlyDeclared && !o.declaration) return false;
      if (q) {
        const haystack = `${o.nameKa} ${o.roleKa}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [officials, orgFilter, onlyDeclared, searchQuery]);

  const hasOfficialFilters =
    searchQuery.trim() !== '' || orgFilter !== 'all' || onlyDeclared;

  const resetOfficialFilters = () => {
    setSearchQuery('');
    setOrgFilter('all');
    setOnlyDeclared(false);
  };

  const mayorMonthly = pickSummaryMayor(summary, payMode);
  const chairMonthly = pickSummaryChair(summary, payMode);
  const total11mExecPct =
    summary.total11mPlanGel > 0
      ? (summary.total11mActualGel / summary.total11mPlanGel) * 100
      : null;

  const historicalChartData = useMemo(
    () =>
      bonusesAndSupplements.historicalSakrebulo.map((row) => ({
        year: String(row.year),
        salaryGel: row.salaryGel,
        rewardGel: row.rewardGel,
        supplementGel: row.supplementGel,
        totalGel: row.totalGel,
        bonusSharePct:
          row.totalGel > 0
            ? ((row.rewardGel + row.supplementGel) / row.totalGel) * 100
            : 0,
      })),
    [bonusesAndSupplements.historicalSakrebulo],
  );

  const nnleChartData = useMemo(
    () =>
      nnleAvgSalaries
        .filter((item) => {
          const val = pickNnleAvgMonthly(item, payMode);
          return val !== null && item.staffCount > 0;
        })
        .map((item) => {
          const avgValue = pickNnleAvgMonthly(item, payMode) ?? 0;
          return {
            name: item.name,
            shortName: shortenNnleLabel(item.name, 30),
            avgValue,
            staffCount: item.staffCount,
            wagesGel: item.wagesGel,
          };
        })
        .sort((a, b) => b.avgValue - a.avgValue),
    [nnleAvgSalaries, payMode],
  );

  const nnleTotals = useMemo(() => {
    let staff = 0;
    let wages = 0;
    for (const item of nnleAvgSalaries) {
      staff += item.staffCount;
      wages += item.wagesGel;
    }
    const weightedAvgGross = staff > 0 ? wages / staff / 12 : null;
    const weightedAvg =
      weightedAvgGross === null
        ? null
        : payMode === 'net_pension'
          ? weightedAvgGross * 0.784
          : payMode === 'net_no_pension'
            ? weightedAvgGross * 0.8
            : weightedAvgGross;
    return { staff, wages, weightedAvg };
  }, [nnleAvgSalaries, payMode]);

  const sakrebuloScaleTotalUnits = useMemo(
    () => sakrebuloScale.reduce((acc, r) => acc + r.units, 0),
    [sakrebuloScale],
  );

  const nonOfficialHeadcount = Math.max(
    0,
    summary.totalSystemHeadcount - officials.length,
  );

  return (
    <div className="space-y-8">
      {/* Intro header */}
      <section className="bg-surface border border-hairline rounded-md shadow-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-civic-blue">
              <Wallet className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>შრომის ანაზღაურება · 2026</span>
            </div>
            <h2 className="font-serif text-[22px] sm:text-[26px] font-semibold text-ink leading-snug">
              ხელფასები, ქონებრივი დეკლარაციები და საშტატო ნუსხა
            </h2>
            <p className="text-[13.5px] text-ink-muted leading-relaxed">
              ნორმატიული თანამდებობრივი სარგოები (დადგენილებები D-N11 და D-N3), 11 თვის
              საკასო ფაქტი, 60 თანამდებობის პირის სახელობითი რეესტრი და წინა წლის
              დეკლარირებული წმინდა ანაზღაურება (declaration.sao.ge).
            </p>
          </div>
          <SourceBadge source={summarySource} className="self-start shrink-0" />
        </div>
      </section>

      {/* Prominent Gross ↔ Net segmented toggle */}
      <section
        aria-label="ანაზღაურების გაანგარიშების რეჟიმი"
        className="bg-surface border border-hairline rounded-md shadow-card p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="text-xs font-medium text-ink-muted">
            ჩვენების რეჟიმი — ავტომატურად განაახლებს KPI-ებს, ცხრილებსა და ა(ა)იპ დიაგრამას:
          </div>
          <div
            role="tablist"
            aria-label="დარიცხული ან ხელზე"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-muted border border-hairline self-start lg:self-auto"
          >
            {PAY_MODES.map((mode) => {
              const active = payMode === mode.id;
              return (
                <button
                  key={mode.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setPayMode(mode.id)}
                  className={[
                    'px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap',
                    active
                      ? 'bg-civic-blue text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink hover:bg-surface',
                  ].join(' ')}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
        <p className="text-[11.5px] text-ink-subtle leading-relaxed border-t border-hairline/70 pt-2.5">
          ფორმულა: 2% თანამშრომლის საპენსიო თავისუფლდება საშემოსავლოსგან + 20%
          საშემოსავლო გადასახადი დარჩენილ 98%-ზე; დამსაქმებელი იხდის დამატებით +2%-ს;
          არ მოიცავს პერსონალურ შეღავათებსა და 2026 წლის გამოუქვეყნებელ პრემია-დანამატებს.
        </p>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          label="მერის თვიური ხელფასი"
          value={formatGelSmart(mayorMonthly)}
          sublabel={`${activeModeMeta.shortLabel} · წლიური (×12): ${formatGelSmart(mayorMonthly * 12)}`}
          deltaLabel="დადგენილება D-N11"
          tone="neutral"
          metricType="norm"
          source={chDecreeSource}
        />
        <KpiCard
          label="საკრებულოს თავმჯდომარის ხელფასი"
          value={formatGelSmart(chairMonthly)}
          sublabel={`${activeModeMeta.shortLabel} · წლიური (×12): ${formatGelSmart(chairMonthly * 12)}`}
          deltaLabel="დადგენილება D-N3 · კოეფ. 4.1"
          tone="neutral"
          metricType="norm"
          source={skDecreeSource}
        />
        <KpiCard
          label="11 თვის ფაქტობრივი შრომის ანაზღაურება"
          value={formatGelCompact(summary.total11mActualGel)}
          sublabel={`მერია ${formatGelCompact(summary.cityHall11mActualGel)} + საკრებულო ${formatGelCompact(summary.sakrebulo11mActualGel)}`}
          deltaLabel={
            total11mExecPct !== null
              ? `${formatPct(total11mExecPct, 1)} გეგმიდან (${formatGelCompact(summary.total11mPlanGel)})`
              : undefined
          }
          tone="positive"
          metricType="actual"
          source={summarySource}
        />
        <KpiCard
          label="2026 პრემია-დანამატები"
          value="გამოუქვეყნებელია"
          sublabel="არც მერიას და არც საკრებულოს არ გამოუქვეყნებიათ"
          deltaLabel="იხ. 2022–2025 ისტორიული ბაზა"
          tone="caution"
          metricType="risk"
          source={chGapSource}
          className="[&_div.text-\[28px\]]:text-[20px] [&_div.text-\[28px\]]:sm:text-[21px] [&_div.text-\[28px\]]:leading-tight"
        />
      </section>

      {/* Named Officials Directory */}
      <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
        <header className="p-6 border-b border-hairline space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-[19px] font-semibold text-ink">
                  თანამდებობის პირები — სახელობითი სია
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded border border-hairline bg-surface-muted text-[11px] font-medium text-ink-muted tabular-nums">
                  {filteredOfficials.length} / {officials.length}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded border border-[#CFDCE8] bg-[#EEF3F7] text-[11px] font-medium text-civic-blue">
                  {activeModeMeta.shortLabel}
                </span>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed max-w-3xl">
                დეკლარაციის სვეტში ნაჩვენებია{' '}
                <strong className="font-semibold text-ink">
                  წინა კალენდარული წლის ფაქტობრივი, წმინდა (ხელზე) ანაზღაურება
                </strong>{' '}
                (declaration.sao.ge — მხოლოდ პირადი მუნიციპალური შემოსავალი; მეუღლისა და
                ოჯახის წევრების სამუშაო ადგილები გამორიცხულია).
              </p>
            </div>
            <SourceBadge source={declPortalSource} compact label="საჯარო რეესტრი" className="self-start shrink-0" />
          </div>

          {/* Search & filter controls */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="სახელი, გვარი ან თანამდებობა..."
                aria-label="თანამდებობის პირის ძებნა"
                className="w-full h-10 pl-9 pr-3.5 rounded border border-hairline bg-paper/60 text-sm text-ink placeholder:text-ink-subtle focus:bg-surface focus:border-civic-blue"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `ყველა (${orgCounts.all})` },
                  { id: 'city_hall', label: `მერია (${orgCounts.city_hall})` },
                  { id: 'sakrebulo', label: `საკრებულო (${orgCounts.sakrebulo})` },
                  { id: 'nnle', label: `ა(ა)იპ (${orgCounts.nnle})` },
                ] as { id: OrgFilter; label: string }[]
              ).map((pill) => {
                const active = orgFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setOrgFilter(pill.id)}
                    className={[
                      'px-2.5 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap tabular-nums',
                      active
                        ? 'bg-civic-blue text-white border-civic-blue'
                        : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted',
                    ].join(' ')}
                  >
                    {pill.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setOnlyDeclared((prev) => !prev)}
                aria-pressed={onlyDeclared}
                className={[
                  'px-2.5 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap tabular-nums',
                  onlyDeclared
                    ? 'bg-civic-teal text-white border-civic-teal'
                    : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted',
                ].join(' ')}
              >
                მხოლოდ დეკლარაციით ({orgCounts.declared})
              </button>

              {hasOfficialFilters && (
                <button
                  type="button"
                  onClick={resetOfficialFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-hairline bg-surface-muted text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.6} />
                  გასუფთავება
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-surface-muted/60 border-b border-hairline text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                <th className="py-3 pl-6 pr-3">სახელი და თანამდებობა</th>
                <th className="py-3 px-3 whitespace-nowrap">უწყება</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  თვიური სარგო ({activeModeMeta.shortLabel})
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">წლიური (×12)</th>
                <th className="py-3 px-3 whitespace-nowrap">
                  ბოლო დეკლარაცია (ფაქტობრივი წლიური, ხელზე)
                </th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყაროები</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 text-[13px]">
              {filteredOfficials.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-sm text-ink-muted">
                    შერჩეული ფილტრებით ჩანაწერი ვერ მოიძებნა.
                  </td>
                </tr>
              ) : (
                filteredOfficials.map((row) => {
                  const monthly = pickOfficialMonthly(row, payMode);
                  const annual = monthly !== null ? monthly * 12 : null;
                  const orgMeta = ORG_META[row.orgType];
                  const decreeSource = row.decreeSourceId
                    ? sources[row.decreeSourceId]
                    : undefined;
                  const dec = row.declaration;
                  const flagged = dec ? isFlaggedDeclaration(dec) : false;
                  const isExpanded = expandedOfficialId === row.id;

                  return (
                    <tr
                      key={row.id}
                      className="align-top hover:bg-paper/70 transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-3 max-w-[300px]">
                        <div className="font-semibold text-ink leading-snug">
                          {row.nameKa}
                        </div>
                        <div className="text-xs text-ink-muted leading-snug mt-0.5">
                          {row.roleKa}
                        </div>
                        {isExpanded && dec?.noteKa && (
                          <div
                            className={[
                              'mt-2.5 p-2.5 rounded border text-[11.5px] leading-relaxed',
                              flagged
                                ? 'bg-[#FAF3E8] border-[#EAD4B5] text-[#7A4708]'
                                : 'bg-surface-muted/70 border-hairline text-ink-muted',
                            ].join(' ')}
                          >
                            {dec.noteKa}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={[
                            'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium',
                            orgMeta.className,
                          ].join(' ')}
                        >
                          {orgMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap font-medium text-ink">
                        {formatGelSmart(monthly)}
                      </td>

                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap text-ink-muted">
                        {formatGelSmart(annual)}
                      </td>

                      <td className="py-3.5 px-3 max-w-[270px]">
                        {dec ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold tabular-nums text-ink">
                                {dec.annualRemunerationGel !== null
                                  ? formatGel(dec.annualRemunerationGel, 2)
                                  : '—'}
                              </span>
                              {dec.noteKa && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedOfficialId(isExpanded ? null : row.id)
                                  }
                                  title={dec.noteKa}
                                  aria-expanded={isExpanded}
                                  aria-label={
                                    flagged
                                      ? 'ტექნიკური უზუსტობის შენიშვნის ჩვენება'
                                      : 'დეკლარაციის შენიშვნის ჩვენება'
                                  }
                                  className={[
                                    'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10.5px] font-medium transition-colors',
                                    flagged
                                      ? 'bg-[#FAF3E8] border-[#EAD4B5] text-[#96570A] hover:bg-[#F3E6D1]'
                                      : 'bg-surface-muted border-hairline text-ink-subtle hover:text-ink',
                                  ].join(' ')}
                                >
                                  {flagged ? (
                                    <>
                                      <AlertTriangle className="w-3 h-3" strokeWidth={1.6} />
                                      <span>შენიშვნა</span>
                                    </>
                                  ) : (
                                    <Info className="w-3 h-3" strokeWidth={1.6} />
                                  )}
                                </button>
                              )}
                              {isSafeHttpUrl(dec.url) && (
                                <a
                                  href={dec.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-civic-blue hover:underline whitespace-nowrap"
                                >
                                  <span>დეკლარაცია</span>
                                  <ExternalLink className="w-2.5 h-2.5" strokeWidth={1.6} />
                                </a>
                              )}
                            </div>
                            <div className="text-[11px] text-ink-subtle leading-snug">
                              {dec.periodKa}
                            </div>
                            {flagged && (
                              <div className="text-[11px] text-[#96570A] leading-snug">
                                ფორმის თარიღში სავარაუდო ტექნიკური უზუსტობაა — დეტალებისთვის
                                დააჭირეთ „შენიშვნა“.
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-ink-subtle">—</span>
                        )}
                      </td>

                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1.5">
                          {isSafeHttpUrl(row.profileUrl) && (
                            <a
                              href={row.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-civic-blue hover:underline"
                            >
                              <span>პროფილი</span>
                              <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                            </a>
                          )}
                          {decreeSource && (
                            <SourceBadge
                              source={decreeSource}
                              compact
                              label={row.decreeSourceId === 'sk_d11' ? 'D-N11' : row.decreeSourceId === 'sk_d3' ? 'D-N3' : 'წყარო'}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="px-6 py-3 bg-surface-muted/50 border-t border-hairline/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span>
            ა(ა)იპ დირექტორების ინდივიდუალური თვიური სარგოები მუნიციპალიტეტის პროაქტიულ
            გვერდზე არ ქვეყნდება, ამიტომ მითითებულია „—“; დეკლარირებულ პირებთან ნაჩვენებია
            წინა წლის ფაქტი.
          </span>
          <span className="tabular-nums shrink-0 text-ink-subtle">
            დეკლარაციით: {orgCounts.declared} / {officials.length}
          </span>
        </footer>
      </section>

      {/* Bonuses & Supplements Panel */}
      <section className="space-y-6">
        <div className="bg-[#FAF3E8] border border-[#EAD4B5] border-l-4 border-l-civic-amber rounded-md p-5 sm:p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-civic-amber shrink-0 mt-0.5"
                strokeWidth={1.6}
              />
              <div className="space-y-1.5">
                <h3 className="font-serif text-[18px] font-semibold text-ink">
                  პრემიები და დანამატები — რა არის ცნობილი
                </h3>
                <p className="text-[13px] text-[#5C3A0B] leading-relaxed">
                  {bonusesAndSupplements.status2026Ka}
                </p>
                {bonusesAndSupplements.declarationBarrierNoteKa && (
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {bonusesAndSupplements.declarationBarrierNoteKa}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1 pl-0 sm:pl-8">
            <SourceBadge
              source={chGapSource}
              label="მერია · /sajaro-informacia1"
            />
            <SourceBadge
              source={skGapSource}
              label="საკრებულო · xelfasebi.pdf"
            />
            <SourceBadge
              source={declPortalSource}
              label="declaration.sao.ge"
            />
          </div>
        </div>

        <ChartCard
          title="საკრებულოს შრომის ანაზღაურება — ისტორიული ბაზა (2022–2025)"
          subtitle="საარქივო ფაქტობრივი განაწილება: ხელფასი, ჯილდო/პრემია და დანამატი. ეს არ არის 2026 წლის მონაცემი."
          source={histSalarySource}
          footerNote="2022–2025 წლებში პრემია და დანამატი საკრებულოს ჯამური ანაზღაურების 1.3%–1.8%-ს შეადგენდა."
          headerRight={
            <span className="inline-flex items-center px-2.5 py-1 rounded border border-[#EAD4B5] bg-[#FAF3E8] text-[11px] font-medium text-[#96570A]">
              ისტორიული ბაზა · არა 2026
            </span>
          }
        >
          <div className="space-y-6">
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={historicalChartData}
                  margin={{ top: 8, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E3DC" vertical={false} />
                  <XAxis dataKey="year" tickLine={false} axisLine={{ stroke: '#E6E3DC' }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={72}
                    tickFormatter={(v: number) => `${Math.round(v / 1000)} ათ.`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(30, 78, 121, 0.05)' }}
                    formatter={(value: number, name: string) => [
                      formatGel(value, 0),
                      name,
                    ]}
                    labelFormatter={(label: string) => `${label} წელი (ისტორიული ფაქტი)`}
                  />
                  <Legend wrapperStyle={{ paddingTop: 12 }} />
                  <Bar
                    dataKey="salaryGel"
                    name="ხელფასი"
                    stackId="a"
                    fill="#1E4E79"
                    radius={[0, 0, 0, 0]}
                    maxBarSize={68}
                  />
                  <Bar
                    dataKey="rewardGel"
                    name="ჯილდო / პრემია"
                    stackId="a"
                    fill="#B4690E"
                    maxBarSize={68}
                  />
                  <Bar
                    dataKey="supplementGel"
                    name="დანამატი"
                    stackId="a"
                    fill="#1B6B53"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={68}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto border border-hairline rounded-md">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-surface-muted/60 border-b border-hairline text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                    <th className="py-2.5 pl-4 pr-3">წელი</th>
                    <th className="py-2.5 px-3 text-right">ხელფასი</th>
                    <th className="py-2.5 px-3 text-right">ჯილდო / პრემია</th>
                    <th className="py-2.5 px-3 text-right">დანამატი</th>
                    <th className="py-2.5 px-3 text-right">ჯამი</th>
                    <th className="py-2.5 px-3 text-right">პრემია+დან. წილი</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">წყარო</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 text-[13px] tabular-nums">
                  {bonusesAndSupplements.historicalSakrebulo.map((row) => {
                    const sharePct =
                      row.totalGel > 0
                        ? ((row.rewardGel + row.supplementGel) / row.totalGel) * 100
                        : null;
                    return (
                      <tr key={row.year} className="hover:bg-paper/60 transition-colors">
                        <td className="py-2.5 pl-4 pr-3 font-semibold text-ink">
                          {row.year}
                        </td>
                        <td className="py-2.5 px-3 text-right text-ink">
                          {formatGel(row.salaryGel, 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#96570A]">
                          {formatGel(row.rewardGel, 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-civic-teal">
                          {formatGel(row.supplementGel, 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-ink">
                          {formatGel(row.totalGel, 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-ink-muted">
                          {formatPct(sharePct, 2)}
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right">
                          <SourceBadge source={sources[row.sourceId]} compact />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </ChartCard>
      </section>

      {/* Statutory Scales & 16 NNLE Average Salaries */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-serif text-[20px] font-semibold text-ink">
              საშტატო ნუსხები და ა(ა)იპ საშუალო ხელფასები
            </h3>
            <p className="text-xs text-ink-muted">
              ნაჩვენებია არჩეულ რეჟიმში:{' '}
              <strong className="font-semibold text-ink">{activeModeMeta.label}</strong>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="ნუსხების გადართვა"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface border border-hairline shadow-card self-start sm:self-auto"
          >
            {(
              [
                { id: 'city_hall', label: 'მერიის ნუსხა (D-N11 · 125)' },
                { id: 'sakrebulo', label: 'საკრებულოს ნუსხა (D-N3 · 24)' },
                { id: 'nnle', label: '16 ა(ა)იპ საშუალო ხელფასი' },
              ] as { id: ScaleTab; label: string }[]
            ).map((tab) => {
              const active = scaleTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setScaleTab(tab.id)}
                  className={[
                    'px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap',
                    active
                      ? 'bg-civic-blue text-white'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-muted',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {scaleTab === 'city_hall' && (
          <div className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-serif text-[17px] font-semibold text-ink">
                  მერიის საშტატო ნუსხა და თანამდებობრივი სარგოები (D-N11)
                </h4>
                <p className="text-xs text-ink-muted mt-0.5">
                  სულ დამტკიცებულია 125 საშტატო ერთეული; ცხრილში მოცემულია ნორმატიული
                  თანამდებობრივი დონეები და ადმინისტრაციული ხელშეკრულებების ჯგუფები.
                </p>
              </div>
              <SourceBadge source={chDecreeSource} compact label="D-N11" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-surface-muted/60 border-b border-hairline text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                    <th className="py-3 pl-6 pr-3">პოზიცია / კატეგორია</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">ერთეული</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      თვიური ({activeModeMeta.shortLabel})
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">წლიური (×12)</th>
                    <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყარო</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 text-[13px]">
                  {cityHallScale.map((item) => {
                    const monthly = pickScaleMonthly(item, payMode);
                    return (
                      <tr key={item.titleKa} className="hover:bg-paper/60 transition-colors">
                        <td className="py-3 pl-6 pr-3">
                          <div className="font-medium text-ink">{item.titleKa}</div>
                          {item.noteKa && (
                            <div className="text-[11px] text-ink-subtle mt-0.5">
                              {item.noteKa}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-ink-muted">
                          {item.units !== null ? formatNumber(item.units) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-medium text-ink">
                          {formatGelSmart(monthly)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-ink-muted">
                          {formatGelSmart(monthly * 12)}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right">
                          <SourceBadge source={sources[item.sourceId]} compact />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {scaleTab === 'sakrebulo' && (
          <div className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-serif text-[17px] font-semibold text-ink">
                  საკრებულოს საშტატო ნუსხა და თანამდებობრივი სარგოები (D-N3)
                </h4>
                <p className="text-xs text-ink-muted mt-0.5">
                  საბაზისო სარგო და კოეფიციენტები საკრებულოს თანამდებობის პირებისა და აპარატისთვის
                  ({sakrebuloScaleTotalUnits} ერთეული).
                </p>
              </div>
              <SourceBadge source={skDecreeSource} compact label="D-N3" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-surface-muted/60 border-b border-hairline text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                    <th className="py-3 pl-6 pr-3">პოზიცია</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">ერთეული</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">კოეფიციენტი</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      თვიური ({activeModeMeta.shortLabel})
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">წლიური (×12)</th>
                    <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყარო</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70 text-[13px]">
                  {sakrebuloScale.map((item) => {
                    const monthly = pickScaleMonthly(item, payMode);
                    return (
                      <tr key={item.titleKa} className="hover:bg-paper/60 transition-colors">
                        <td className="py-3 pl-6 pr-3 font-medium text-ink">
                          {item.titleKa}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-ink-muted">
                          {formatNumber(item.units)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-ink-muted">
                          {item.coeff !== null ? item.coeff.toFixed(1) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-medium text-ink">
                          {formatGelSmart(monthly)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-ink-muted">
                          {formatGelSmart(monthly * 12)}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right">
                          <SourceBadge source={sources[item.sourceId]} compact />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-surface-muted/60 border-t border-hairline text-xs font-semibold text-ink">
                    <td className="py-3 pl-6 pr-3">ჯამი</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {formatNumber(sakrebuloScaleTotalUnits)}
                    </td>
                    <td className="py-3 px-3 text-right text-ink-subtle">—</td>
                    <td className="py-3 px-3 text-right text-ink-subtle">—</td>
                    <td className="py-3 px-3 text-right text-ink-subtle">—</td>
                    <td className="py-3 pl-3 pr-6 text-right">
                      <SourceBadge source={skDecreeSource} compact />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {scaleTab === 'nnle' && (
          <div className="space-y-6">
            <ChartCard
              title="ა(ა)იპ საშუალო თვიური ხელფასი თანამშრომელზე (2026 გეგმა)"
              subtitle={`გაანგარიშება: წლიური სახელფასო ფონდი ÷ თანამშრომელთა რაოდენობა ÷ 12 (${activeModeMeta.shortLabel}).`}
              source={nnleSource}
              footerNote={`აქტიურია 14 ქვეგანყოფილება/ა(ა)იპ (${formatNumber(nnleTotals.staff)} თანამშრომელი); 2 პროგრამული ჩანაწერი შტატის გარეშეა.`}
              headerRight={
                <span className="inline-flex items-center px-2 py-0.5 rounded border border-[#CFDCE8] bg-[#EEF3F7] text-[11px] font-medium text-civic-blue">
                  {activeModeMeta.shortLabel}
                </span>
              }
            >
              <div className="h-[460px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={nnleChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E3DC" horizontal={false} />
                    <XAxis
                      type="number"
                      tickLine={false}
                      axisLine={{ stroke: '#E6E3DC' }}
                      tickFormatter={(v: number) => `${formatNumber(v)} ₾`}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={215}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11.5, fill: '#14191F' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(30, 78, 121, 0.05)' }}
                      formatter={(value: number) => [
                        `${formatGel(value, 2)} / თვე`,
                        activeModeMeta.shortLabel,
                      ]}
                      labelFormatter={(_, payload) => {
                        const item = payload?.[0]?.payload as
                          | (typeof nnleChartData)[number]
                          | undefined;
                        if (!item) return '';
                        return `${item.name} (${item.staffCount} შტატი · ფონდი: ${formatGel(item.wagesGel, 0)})`;
                      }}
                    />
                    <Bar
                      dataKey="avgValue"
                      name="საშუალო თვიური"
                      radius={[0, 4, 4, 0]}
                      barSize={20}
                    >
                      {nnleChartData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={idx < 3 ? '#1E4E79' : idx < 8 ? '#2F6592' : '#6F93B0'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <div className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
              <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-[17px] font-semibold text-ink">
                    16 ა(ა)იპ და პროგრამული ხაზი — შტატები და სახელფასო ფონდი
                  </h4>
                  <p className="text-xs text-ink-muted mt-0.5">
                    საშუალო თვიური ანაზღაურება ასახავს გეგმურ ფონდს და არ მოიცავს ინდივიდუალურ
                    სახელფასო დიფერენციაციას.
                  </p>
                </div>
                <SourceBadge source={nnleSource} compact />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-surface-muted/60 border-b border-hairline text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                      <th className="py-3 pl-6 pr-3">ა(ა)იპ / პროგრამა</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">შტატი</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">
                        წლიური სახელფასო ფონდი
                      </th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">
                        საშუალო თვიური ({activeModeMeta.shortLabel})
                      </th>
                      <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყარო</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/70 text-[13px]">
                    {nnleAvgSalaries.map((item) => {
                      const avg = pickNnleAvgMonthly(item, payMode);
                      return (
                        <tr key={item.name} className="hover:bg-paper/60 transition-colors">
                          <td className="py-3 pl-6 pr-3 font-medium text-ink">
                            {item.name}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-ink-muted">
                            {formatNumber(item.staffCount)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-ink">
                            {item.wagesGel > 0 ? formatGel(item.wagesGel, 0) : '—'}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-semibold text-ink">
                            {avg !== null ? formatGel(avg, 2) : '—'}
                          </td>
                          <td className="py-3 pl-3 pr-6 text-right">
                            <SourceBadge source={sources[item.sourceId]} compact />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-surface-muted/60 border-t border-hairline text-xs font-semibold text-ink">
                      <td className="py-3 pl-6 pr-3">ჯამი / შეწონილი საშუალო</td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        {formatNumber(nnleTotals.staff)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        {formatGel(nnleTotals.wages, 0)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        {nnleTotals.weightedAvg !== null
                          ? formatGel(nnleTotals.weightedAvg, 2)
                          : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right">
                        <SourceBadge source={nnleSource} compact />
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Calm Privacy & Legal Callout */}
      <section className="bg-surface-muted/65 border border-hairline rounded-md p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3.5">
          <Shield
            className="w-5 h-5 text-civic-blue shrink-0 mt-0.5"
            strokeWidth={1.5}
          />
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-[16px] font-semibold text-ink">
                პერსონალურ მონაცემთა დაცვა და აგრეგაციის საფუძველი
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded border border-hairline bg-surface text-[11px] font-medium text-ink-muted tabular-nums">
                სულ სისტემაში: {formatNumber(summary.totalSystemHeadcount)} ერთეული
              </span>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              დაახლოებით{' '}
              <strong className="font-semibold text-ink tabular-nums">
                {formatNumber(nonOfficialHeadcount)} არათანამდებობის პირი
              </strong>{' '}
              (მერიისა და საკრებულოს სპეციალისტები, ბაღების პედაგოგები, დასუფთავებისა და
              კულტურის სექტორის თანამშრომლები) წარმოდგენილია{' '}
              <strong className="font-semibold text-ink">
                პოზიციის, რანგის ან ა(ა)იპ-ის დონეზე
              </strong>{' '}
              და არა სახელობითად — „პერსონალურ მონაცემთა დაცვის შესახებ“ კანონის
              შესაბამისად.
            </p>
            <p className="text-xs text-ink-subtle leading-relaxed">
              {bonusesAndSupplements.legalPrivacyNoteKa}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <SourceBadge source={chDecreeSource} compact label="D-N11" />
              <SourceBadge source={skDecreeSource} compact label="D-N3" />
              <SourceBadge source={nnleSource} compact label="ა(ა)იპ რეესტრი" />
              <SourceBadge source={declPortalSource} compact label="declaration.sao.ge" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
