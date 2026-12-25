import { useMemo } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Calendar, FileCheck2, Landmark, MapPin } from 'lucide-react';
import type {
  BudgetTimelineStage,
  MonthlyExecutionPoint,
  PeerTransferItem,
  ScannerData,
} from '../types/scanner';
import type { ScannerTab } from '../components/Layout';
import { KpiCard } from '../components/KpiCard';
import { ChartCard } from '../components/ChartCard';
import { SourceBadge } from '../components/SourceBadge';
import { EpistemicPill } from '../components/EpistemicPill';
import { formatGel, formatGelCompact, formatPct } from '../utils/format';

export interface OverviewViewProps {
  data: ScannerData;
  onNavigate: (tab: ScannerTab) => void;
}

const GRID_STROKE = '#EAE6DF';
const AXIS_TICK = { fill: '#525B65', fontSize: 12 };

const COLOR_EXPENSES = '#1E4E79';
const COLOR_CAPEX = '#1B6B53';
const COLOR_DEBT = '#A7A299';
const COLOR_CRIMSON = '#A63232';
const COLOR_BENCHMARK_REGIONAL = '#1E4E79';
const COLOR_BENCHMARK_NATIONAL = '#64748B';
const COLOR_PEER = '#94A3B8';

function formatMillionsAxis(value: number): string {
  if (value === 0) return '0';
  return `${(value / 1_000_000).toFixed(0)} მლნ`;
}

function formatIsoToShortKa(isoDate: string): string {
  const months: Record<string, string> = {
    '01': 'იან',
    '02': 'თებ',
    '03': 'მარ',
    '04': 'აპრ',
    '05': 'მაი',
    '06': 'ივნ',
    '07': 'ივლ',
    '08': 'აგვ',
    '09': 'სექ',
    '10': 'ოქტ',
    '11': 'ნოე',
    '12': 'დეკ',
  };
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${Number(day)} ${months[month] ?? month}. ${year}`;
}

interface TimelineTooltipPayload {
  payload?: BudgetTimelineStage & { planMillions: number };
}

function TimelineTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TimelineTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-3 text-xs text-ink min-w-[230px]">
      <div className="font-semibold text-ink mb-0.5">{row.label}</div>
      <div className="text-[11px] text-ink-subtle mb-2.5 tabular-nums">
        {formatIsoToShortKa(row.date)}
      </div>

      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_EXPENSES }} />
            მიმდინარე ხარჯი
          </span>
          <span className="font-medium">{formatGelCompact(row.expensesGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_CAPEX }} />
            კაპიტალური
          </span>
          <span className="font-medium">{formatGelCompact(row.capexGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: COLOR_DEBT }} />
            ვალის დაფარვა
          </span>
          <span className="font-medium">{formatGelCompact(row.debtGel)}</span>
        </div>
      </div>

      <div className="mt-2.5 pt-2 border-t border-hairline flex items-center justify-between gap-4 tabular-nums">
        <span className="font-semibold text-ink">სულ გეგმა</span>
        <span className="font-semibold text-ink">{formatGelCompact(row.planGel)}</span>
      </div>
      {row.deltaPctVsInitial > 0 && (
        <div className="mt-1 text-[11px] text-civic-teal tabular-nums text-right">
          +{formatPct(row.deltaPctVsInitial, 2)} საწყის №38-თან
        </div>
      )}
    </div>
  );
}

interface PeerTooltipPayload {
  payload?: PeerTransferItem;
}

function PeerTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: PeerTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-3 text-xs text-ink min-w-[215px]">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="font-semibold text-ink">{row.name}</span>
        <span
          className={[
            'font-semibold tabular-nums',
            row.isKhashuri ? 'text-civic-red' : 'text-ink',
          ].join(' ')}
        >
          {formatPct(row.execPct, 2)}
        </span>
      </div>
      <div className="space-y-1 tabular-nums text-ink-muted">
        <div className="flex items-center justify-between gap-4">
          <span>ჩარიცხულია (11 თვე)</span>
          <span className="text-ink font-medium">{formatGelCompact(row.actualGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>წლიური გეგმა</span>
          <span className="text-ink font-medium">{formatGelCompact(row.planGel)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-hairline/70">
          <span>დარჩენილი</span>
          <span className="text-ink">{formatGelCompact(Math.max(0, row.planGel - row.actualGel))}</span>
        </div>
      </div>
    </div>
  );
}

interface ExecutionTooltipPayload {
  payload?: MonthlyExecutionPoint;
}

function ExecutionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ExecutionTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const remaining = Math.max(0, row.planGel - row.actualGel);

  return (
    <div className="bg-surface border border-hairline rounded-md shadow-popover px-3.5 py-3 text-xs text-ink min-w-[235px]">
      <div className="flex items-center justify-between gap-3 mb-0.5">
        <span className="font-semibold text-ink">{row.label}</span>
        <span className="font-semibold text-civic-teal tabular-nums">
          {formatPct(row.execPct, 2)}
        </span>
      </div>
      <div className="text-[11px] text-ink-subtle mb-2.5 tabular-nums">
        მდგომარეობით: {formatIsoToShortKa(row.asOfDate)}
      </div>

      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2.5 h-0.5 rounded-full bg-civic-teal" />
            ფაქტობრივი ათვისება
          </span>
          <span className="font-semibold text-ink">{formatGel(row.actualGel, 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <span className="w-2.5 h-0.5 border-t border-dashed border-[#94A3B8]" />
            მიმდინარე გეგმა
          </span>
          <span className="font-medium text-ink">{formatGel(row.planGel, 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-hairline/70">
          <span className="text-ink-muted">აუთვისებელი ნაშთი</span>
          <span className="text-civic-amber font-medium">{formatGel(remaining, 0)}</span>
        </div>
      </div>
    </div>
  );
}

function getPeerBarColor(item: PeerTransferItem): string {
  if (item.isKhashuri) return COLOR_CRIMSON;
  if (item.isBenchmark) {
    return item.name.includes('შიდა ქართლი')
      ? COLOR_BENCHMARK_REGIONAL
      : COLOR_BENCHMARK_NATIONAL;
  }
  return COLOR_PEER;
}

export function OverviewView({ data, onNavigate }: OverviewViewProps) {
  const timelineChartData = useMemo(
    () =>
      data.budgetTimeline.map((stage) => ({
        ...stage,
        totalLabel: `${(stage.planGel / 1_000_000).toFixed(2)} მლნ`,
      })),
    [data.budgetTimeline],
  );

  const sortedPeerTransfers = useMemo(
    () => [...data.peerTransfers].sort((a, b) => b.execPct - a.execPct),
    [data.peerTransfers],
  );

  const latestExecution = data.monthlyExecution[data.monthlyExecution.length - 1];
  const nationalBenchmark = data.peerTransfers.find(
    (item) => item.isBenchmark && !item.name.includes('შიდა ქართლი'),
  );

  const donorItems = data.donorProjects.items;

  return (
    <div className="space-y-8">
      {/* Editorial Intro Strip */}
      <section className="bg-surface border border-hairline rounded-md shadow-card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-subtle tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                ხაზინა: {formatIsoToShortKa(data.meta.treasuryCutoff)}
              </span>
              <span className="text-hairline hidden sm:inline">•</span>
              <span>
                ბოლო დადგენილება: {data.meta.latestDecreeNumber} (
                {formatIsoToShortKa(data.meta.latestDecreeDate)})
              </span>
              <span className="text-hairline hidden sm:inline">•</span>
              <span>შესყიდვები: {formatIsoToShortKa(data.meta.procurementCutoff)}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              პორტალი ერთ სივრცეში აერთიანებს ხაშურის მუნიციპალიტეტის 2026 წლის
              დაგეგმილ ბიუჯეტს, სახელმწიფო ხაზინის საკასო შესრულებასა და საჯარო
              შესყიდვების რეესტრს — თითოეული მაჩვენებელი პირველწყაროზე მითითებით
              და სახელმწიფო დონორული პროექტების მკაფიო გამიჯვნით.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('villages')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-hairline bg-paper text-xs font-medium text-ink hover:border-civic-blue/45 hover:text-civic-blue hover:bg-[#EEF3F7] transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>ჩემი სოფელი</span>
              <ArrowRight className="w-3 h-3" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('procurements')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-civic-blue/25 bg-[#EEF3F7] text-xs font-medium text-civic-blue hover:bg-civic-blue hover:text-white transition-colors"
            >
              <FileCheck2 className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>შესყიდვები</span>
              <ArrowRight className="w-3 h-3" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Headline KPIs */}
      <section aria-label="ძირითადი მაჩვენებლები">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.kpis.map((kpi) => (
            <KpiCard
              key={kpi.id}
              label={kpi.label}
              value={kpi.valueFormatted}
              sublabel={kpi.sublabel}
              deltaLabel={kpi.deltaLabel}
              tone={kpi.tone}
              metricType={kpi.metricType}
              source={data.sources[kpi.sourceId]}
            />
          ))}
        </div>
      </section>

      {/* 2-Column Main Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="ბიუჯეტის ზრდა წლის განმავლობაში (2026)"
          subtitle="დადგენილება №38-დან №16-მდე (35.66 → 69.82 მლნ ₾) — მიმდინარე, კაპიტალური და ვალის კომპონენტებით."
          source={data.sources['sk_d16']}
          footerNote="ყველა სვეტი ასახავს დამტკიცებულ წლიურ გეგმას (არა საკასო ათვისებას)."
          headerRight={
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_EXPENSES }} />
                მიმდინარე
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_CAPEX }} />
                კაპიტალური
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_DEBT }} />
                ვალი
              </span>
            </div>
          }
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timelineChartData}
                margin={{ top: 24, right: 10, left: -4, bottom: 4 }}
                barCategoryGap="24%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={AXIS_TICK}
                  axisLine={{ stroke: '#E6E3DC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatMillionsAxis}
                  domain={[0, 82_000_000]}
                  width={56}
                />
                <Tooltip content={<TimelineTooltip />} cursor={{ fill: '#F2EFE9', opacity: 0.65 }} />
                <Bar dataKey="expensesGel" stackId="budget" fill={COLOR_EXPENSES} maxBarSize={56} />
                <Bar dataKey="capexGel" stackId="budget" fill={COLOR_CAPEX} maxBarSize={56} />
                <Bar
                  dataKey="debtGel"
                  stackId="budget"
                  fill={COLOR_DEBT}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={56}
                >
                  <LabelList
                    dataKey="totalLabel"
                    position="top"
                    offset={8}
                    style={{
                      fill: '#14191F',
                      fontSize: 11,
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="ცენტრალური ტრანსფერების ათვისება — შედარება (11 თვე)"
          subtitle="წლიური გეგმიდან ფაქტობრივად ჩარიცხული ტრანსფერების წილი — მეზობელი მუნიციპალიტეტები და საშუალოები."
          source={data.sources['tr_p11_10']}
          footerNote="ხაშური გამოყოფილია მუქ წითელ ფერში; ლურჯი და ნაცრისფერი ზოლები საორიენტაციო საშუალოებია."
          headerRight={
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_CRIMSON }} />
                ხაშური
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_BENCHMARK_REGIONAL }} />
                რეგიონი
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_BENCHMARK_NATIONAL }} />
                ქვეყანა
              </span>
            </div>
          }
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sortedPeerTransfers}
                layout="vertical"
                margin={{ top: 6, right: 54, left: 6, bottom: 4 }}
                barCategoryGap="24%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={AXIS_TICK}
                  axisLine={{ stroke: '#E6E3DC' }}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={122}
                  tick={{ fill: '#14191F', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<PeerTooltip />} cursor={{ fill: '#F2EFE9', opacity: 0.65 }} />
                {nationalBenchmark && (
                  <ReferenceLine
                    x={nationalBenchmark.execPct}
                    stroke="#64748B"
                    strokeDasharray="3 3"
                    strokeOpacity={0.7}
                  />
                )}
                <Bar dataKey="execPct" radius={[0, 3, 3, 0]} maxBarSize={24}>
                  {sortedPeerTransfers.map((entry) => (
                    <Cell key={entry.name} fill={getPeerBarColor(entry)} />
                  ))}
                  <LabelList
                    dataKey="execPct"
                    position="right"
                    offset={8}
                    formatter={(value: number) => `${Number(value).toFixed(1)}%`}
                    style={{
                      fill: '#14191F',
                      fontSize: 12,
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      {/* Monthly Cumulative Execution Area/Line Chart */}
      <section>
        <ChartCard
          title="ყოველთვიური საკასო ათვისების დინამიკა (3–11 თვე)"
          subtitle="ფაქტობრივი გადარიცხვები (კუმულატიური) მიმდინარე დაზუსტებული წლიური გეგმის ფონზე."
          source={data.sources['ch_11m']}
          footerNote="4 თვის ხაზინის ცხრილი საჯარო პორტალზე არ გამოქვეყნებულა; ნაჩვენებია ყველა ხელმისაწვდომი თვე."
          headerRight={
            latestExecution ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-civic-teal rounded-full" />
                    ფაქტობრივი ათვისება
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 border-t-2 border-dashed border-[#94A3B8]" />
                    გეგმა
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#C9E0D8] bg-[#ECF4F1] text-civic-teal text-[11px] font-semibold tabular-nums">
                  11 თვე: {formatPct(latestExecution.execPct, 2)}
                </span>
              </div>
            ) : undefined
          }
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data.monthlyExecution}
                margin={{ top: 14, right: 18, left: 2, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="actualFillSubtle" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLOR_CAPEX} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={COLOR_CAPEX} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={AXIS_TICK}
                  axisLine={{ stroke: '#E6E3DC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatMillionsAxis}
                  domain={[0, 75_000_000]}
                  width={58}
                />
                <Tooltip content={<ExecutionTooltip />} />
                <Line
                  type="monotone"
                  dataKey="planGel"
                  name="გეგმა"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ r: 3, fill: '#FFFFFF', stroke: '#94A3B8', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#FFFFFF', stroke: '#64748B', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="actualGel"
                  name="ფაქტობრივი ათვისება"
                  stroke={COLOR_CAPEX}
                  strokeWidth={2.5}
                  fill="url(#actualFillSubtle)"
                  dot={{ r: 3.5, fill: COLOR_CAPEX, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 5.5, fill: COLOR_CAPEX, stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      {/* Main Findings — 2×2 Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-[21px] font-semibold text-ink leading-tight">
              მთავარი მიგნებები
            </h2>
            <p className="text-xs text-ink-muted mt-1">
              დადასტურებული ფაქტები და რისკ-ინდიკატორები მკაფიოდ არის გამიჯნული.
            </p>
          </div>
          <SourceBadge source={data.sources['ch_11m']} compact label="ხაზინის ბაზა" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.insights.map((item) => (
            <article
              key={item.id}
              className="bg-surface border border-hairline rounded-md shadow-card p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EpistemicPill tier={item.epistemicTier} />
                  <span className="text-xs font-semibold text-ink bg-surface-muted border border-hairline rounded px-2.5 py-0.5 tabular-nums">
                    {item.metricHighlight}
                  </span>
                </div>

                <h3 className="font-serif text-[17px] font-semibold text-ink leading-snug">
                  {item.title}
                </h3>

                <p className="text-[13px] text-ink-muted leading-relaxed">{item.body}</p>
              </div>

              <div className="pt-3 border-t border-hairline/80 flex items-center justify-end">
                <SourceBadge source={data.sources[item.sourceId]} compact />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Isolated State-Budget Donor Projects Callout */}
      <section
        aria-label="იზოლირებული დონორული პროექტები"
        className="bg-surface border border-hairline border-l-4 border-l-civic-blue rounded-md shadow-card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-5 border-b border-hairline/80">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-civic-blue bg-[#EEF3F7] border border-[#CFDCE8] rounded px-2 py-0.5">
                <Landmark className="w-3 h-3" strokeWidth={1.6} />
                მუნიციპალური ბიუჯეტის გარეთ · ორმაგი აღრიცხვის გარეშე
              </span>
            </div>
            <h3 className="font-serif text-[18px] font-semibold text-ink leading-snug">
              სახელმწიფო ბიუჯეტის დონორული პროექტები ხაშურში (AFD / EU)
            </h3>
            <p className="text-[13px] text-ink-muted leading-relaxed">
              {data.donorProjects.noteKa}
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2">
            <div className="lg:text-right tabular-nums">
              <div className="text-[11px] text-ink-subtle">11 თვის ათვისება</div>
              <div className="text-2xl font-semibold text-civic-blue leading-tight">
                {formatGelCompact(data.donorProjects.totalActualGel)}
              </div>
              <div className="text-xs text-ink-muted">
                {formatGelCompact(data.donorProjects.totalPlanGel)} გეგმიდან ·{' '}
                <strong className="text-ink font-semibold">
                  {formatPct(data.donorProjects.execPct, 2)}
                </strong>
              </div>
            </div>
            <SourceBadge source={data.sources[data.donorProjects.sourceId]} />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline text-[11px] text-ink-subtle uppercase tracking-[0.02em]">
                <th className="py-2.5 pr-4 font-medium">კოდი</th>
                <th className="py-2.5 pr-4 font-medium">პროექტი</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">გეგმა</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">ფაქტი</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">ათვისება</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">AFD სესხი</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">EU გრანტი</th>
                <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">სახ. თანადაფ.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 tabular-nums">
              {donorItems.map((item) => (
                <tr key={item.budgetCode} className="hover:bg-paper/70 transition-colors">
                  <td className="py-3 pr-4 font-medium text-civic-blue whitespace-nowrap">
                    {item.budgetCode}
                  </td>
                  <td className="py-3 pr-4 text-ink leading-snug min-w-[240px] max-w-md">
                    {item.nameKa}
                  </td>
                  <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                    {formatGelCompact(item.planGel)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-ink whitespace-nowrap">
                    {formatGelCompact(item.actualGel)}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#ECF4F1] border border-[#C9E0D8] text-civic-teal font-semibold">
                      {formatPct(item.execPct, 2)}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                    {formatGelCompact(item.afdLoanGel)}
                  </td>
                  <td className="py-3 px-3 text-right text-ink-muted whitespace-nowrap">
                    {item.euGrantGel > 0 ? formatGelCompact(item.euGrantGel) : '—'}
                  </td>
                  <td className="py-3 pl-3 text-right text-ink-muted whitespace-nowrap">
                    {formatGelCompact(item.stateCofinancingGel)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
