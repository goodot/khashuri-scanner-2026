import { useMemo, useState } from 'react';
import { Info, MapPin, RotateCcw, Search } from 'lucide-react';
import type { ScannerData } from '../types/scanner';
import { KpiCard } from '../components/KpiCard';
import { SourceBadge } from '../components/SourceBadge';
import { formatGel, formatGelCompact, formatNumber, formatPct } from '../utils/format';

export interface VillagesViewProps {
  data: ScannerData;
}

export function VillagesView({ data }: VillagesViewProps) {
  const { villages } = data;
  const villageSource = data.sources[villages.sourceId];
  const program0206Source = data.sources[villages.program0206SourceId];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');

  const territorialUnits = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of villages.items) {
      counts.set(item.territorialUnit, (counts.get(item.territorialUnit) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([unit, count]) => ({ unit, count }))
      .sort((a, b) => a.unit.localeCompare(b.unit, 'ka'));
  }, [villages.items]);

  const filteredVillages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return villages.items.filter((v) => {
      if (selectedUnit !== 'all' && v.territorialUnit !== selectedUnit) return false;
      if (q) {
        const haystack = `${v.village} ${v.territorialUnit} ${v.projectKa} ${v.no}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [villages.items, searchQuery, selectedUnit]);

  const filteredTotalGel = useMemo(
    () => filteredVillages.reduce((acc, v) => acc + v.amountGel, 0),
    [filteredVillages],
  );

  const hasFilters = searchQuery.trim() !== '' || selectedUnit !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedUnit('all');
  };

  return (
    <div className="space-y-8">
      {/* Citizen-facing hero card */}
      <section className="bg-surface border border-hairline rounded-md shadow-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-civic-blue">
              <MapPin className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>მოქალაქის გზამკვლევი · {formatNumber(villages.count)} სოფელი</span>
            </div>
            <h2 className="font-serif text-[22px] sm:text-[26px] font-semibold text-ink leading-snug">
              ჩემი სოფელი — სოფლის მხარდაჭერის პროგრამა (2026)
            </h2>
            <p className="text-[13.5px] text-ink-muted leading-relaxed">
              მოძებნეთ თქვენი სოფელი, ტერიტორიული ერთეული ან დაგეგმილი პროექტის საკვანძო სიტყვა და
              ნახეთ ცენტრალური გრანტიდან გამოყოფილი თანხა.
            </p>
          </div>
          <SourceBadge source={villageSource} className="self-start shrink-0" />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="მაგ: ალი, სურამი, გზა, განათება, წყალი…"
              className="w-full h-11 pl-10 pr-4 rounded border border-hairline bg-paper/60 text-sm text-ink placeholder:text-ink-subtle focus:bg-surface focus:border-civic-blue"
            />
          </div>
          <select
            aria-label="ტერიტორიული ერთეული"
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="h-11 px-3.5 rounded border border-hairline bg-surface text-[13px] text-ink sm:w-[220px] focus:border-civic-blue"
          >
            <option value="all">ყველა ერთეული ({territorialUnits.length})</option>
            {territorialUnits.map((u) => (
              <option key={u.unit} value={u.unit}>
                {u.unit} ({u.count})
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-3.5 rounded border border-hairline bg-surface text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.6} />
              გასუფთავება
            </button>
          )}
        </div>

        {/* Unit filter pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedUnit('all')}
            className={[
              'px-2.5 py-1 rounded border text-xs font-medium transition-colors',
              selectedUnit === 'all'
                ? 'bg-[#EEF3F7] border-[#CFDCE8] text-civic-blue'
                : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted/70',
            ].join(' ')}
          >
            ყველა ({villages.count})
          </button>
          {territorialUnits.map((u) => {
            const active = selectedUnit === u.unit;
            return (
              <button
                key={u.unit}
                type="button"
                onClick={() => setSelectedUnit(u.unit)}
                className={[
                  'px-2.5 py-1 rounded border text-xs font-medium transition-colors',
                  active
                    ? 'bg-[#EEF3F7] border-[#CFDCE8] text-civic-blue'
                    : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted/70',
                ].join(' ')}
              >
                {u.unit}{' '}
                <span className="text-ink-subtle tabular-nums font-normal">({u.count})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3 summary KPI stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <KpiCard
          label="ცენტრალური გრანტი (სმპ)"
          value={formatGel(villages.totalGrantGel, 0)}
          sublabel={`${formatNumber(villages.count)} სოფელი · ${territorialUnits.length} ტერიტორიული ერთეული`}
          tone="neutral"
          metricType="plan"
          source={villageSource}
        />
        <KpiCard
          label="02 06 პროგრამის სრული გეგმა"
          value={formatGelCompact(villages.program0206PlanGel)}
          sublabel="სოფლის მხარდაჭერისა და მუნიციპალური თანადაფინანსების ჯამი"
          deltaLabel={`ზუსტი: ${formatGel(villages.program0206PlanGel)}`}
          tone="neutral"
          metricType="plan"
          source={program0206Source}
        />
        <KpiCard
          label="11 თვის საკასო ათვისება (02 06)"
          value={formatPct(villages.program0206ExecPct, 1)}
          sublabel={`ფაქტი: ${formatGelCompact(villages.program0206ActualGel)}`}
          deltaLabel={`ათვისებული: ${formatGel(villages.program0206ActualGel)}`}
          tone={villages.program0206ExecPct < 50 ? 'caution' : 'positive'}
          metricType="actual"
          source={program0206Source}
        />
      </section>

      {/* Editorial table of all 77 villages */}
      <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
        <header className="px-6 py-4 border-b border-hairline/80 flex flex-wrap items-center justify-between gap-3 bg-surface-muted/35">
          <div className="space-y-0.5">
            <h3 className="font-serif text-[17px] font-semibold text-ink">
              სოფლების და პროექტების სია
            </h3>
            <p className="text-xs text-ink-muted tabular-nums">
              ნაჩვენებია <strong className="font-semibold text-ink">{filteredVillages.length}</strong>{' '}
              სოფელი · გამოყოფილი ჯამი:{' '}
              <strong className="font-semibold text-ink">{formatGel(filteredTotalGel, 0)}</strong>
            </p>
          </div>
          <SourceBadge source={villageSource} compact />
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/25 text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                <th className="py-3 pl-6 pr-3 w-12">№</th>
                <th className="py-3 px-3 whitespace-nowrap">ერთეული</th>
                <th className="py-3 px-3 whitespace-nowrap">სოფელი</th>
                <th className="py-3 px-3">დაგეგმილი პროექტი</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">თანხა (გრანტი)</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყარო</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 text-[13px]">
              {filteredVillages.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-sm text-ink-muted">
                    თქვენი ძიებით სოფელი ან პროექტი ვერ მოიძებნა.
                  </td>
                </tr>
              ) : (
                filteredVillages.map((item) => (
                  <tr
                    key={`${item.no}-${item.village}`}
                    className="hover:bg-surface-muted/35 transition-colors align-top"
                  >
                    <td className="py-3.5 pl-6 pr-3 text-xs text-ink-subtle tabular-nums">
                      {item.no}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded border border-hairline bg-surface-muted/70 text-[11px] font-medium text-ink-muted">
                        {item.territorialUnit}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-ink whitespace-nowrap">
                      {item.village}
                    </td>
                    <td className="py-3.5 px-3 text-[12.5px] text-ink leading-relaxed max-w-[420px]">
                      {item.projectKa}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                      {formatGel(item.amountGel, 0)}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <SourceBadge source={villageSource} compact />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Media reconciliation note */}
      <aside className="bg-surface border border-hairline border-l-4 border-l-civic-amber rounded-md p-5 flex items-start gap-3.5 shadow-card">
        <Info className="w-4 h-4 text-civic-amber mt-0.5 shrink-0" strokeWidth={1.65} />
        <div className="space-y-1.5 text-[13px] leading-relaxed text-ink-muted">
          <p className="text-ink font-medium">
            განმარტება მედიაში გავრცელებულ რიცხვებთან დაკავშირებით
          </p>
          <p>
            მედიაში (<span className="font-medium text-ink">qartli.ge</span>) ნახსენები{' '}
            <span className="tabular-nums font-medium text-ink">„2 მლნ ₾“</span> არ უნდა აირიოს
            ოფიციალური სოფლის მხარდაჭერის პროგრამის ცენტრალურ გრანტთან: მერიის დამტკიცებული
            განაწილებით ცენტრალური გრანტი{' '}
            <span className="tabular-nums font-medium text-ink">
              {formatGel(villages.totalGrantGel, 0)}
            </span>{' '}
            არის (77 სოფელი), ხოლო ბიუჯეტის{' '}
            <span className="font-medium text-ink tabular-nums">02 06</span> ქვეპროგრამის სრული
            გეგმა —{' '}
            <span className="tabular-nums font-medium text-ink">
              {formatGel(villages.program0206PlanGel)}
            </span>{' '}
            (11 თვის საკასო ათვისება: {formatPct(villages.program0206ExecPct, 1)}).
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <SourceBadge source={villageSource} compact label="სოფლის განაწილება" />
            <SourceBadge source={program0206Source} compact label="02 06 შესრულება" />
            <SourceBadge source={data.sources['qartli_village']} compact label="qartli.ge" />
          </div>
        </div>
      </aside>
    </div>
  );
}
