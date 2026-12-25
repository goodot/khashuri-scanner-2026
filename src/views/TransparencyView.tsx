import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  HelpCircle,
  Search,
} from 'lucide-react';
import type {
  ScannerData,
  ScorecardStatus,
  SourceStatus,
} from '../types/scanner';
import { SourceBadge } from '../components/SourceBadge';
import { EpistemicPill } from '../components/EpistemicPill';
import { METRIC_TYPE_META } from '../utils/format';

export interface TransparencyViewProps {
  data: ScannerData;
}

type RegistryStatusFilter = 'all' | 'ok' | 'partial' | 'blocked_empty';

const SCORECARD_META: Record<
  ScorecardStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  critical: {
    label: 'კრიტიკული',
    badgeClass: 'bg-[#F9EDED] text-[#8F2A2A] border-[#E6CACA]',
    dotClass: 'bg-[#A63232]',
  },
  high: {
    label: 'მაღალი',
    badgeClass: 'bg-[#FAF3E8] text-[#96570A] border-[#EAD4B5]',
    dotClass: 'bg-[#B4690E]',
  },
  medium: {
    label: 'საშუალო',
    badgeClass: 'bg-[#EEF3F7] text-[#1E4E79] border-[#CFDCE8]',
    dotClass: 'bg-[#1E4E79]',
  },
};

const SOURCE_STATUS_META: Record<
  SourceStatus,
  { label: string; badgeClass: string }
> = {
  ok: {
    label: 'ხელმისაწვდომი',
    badgeClass: 'bg-[#ECF4F1] text-[#1B6B53] border-[#C9E0D8]',
  },
  partial: {
    label: 'ნაწილობრივი',
    badgeClass: 'bg-[#FAF3E8] text-[#96570A] border-[#EAD4B5]',
  },
  blocked: {
    label: 'დაბლოკილი',
    badgeClass: 'bg-[#F9EDED] text-[#8F2A2A] border-[#E6CACA]',
  },
  empty: {
    label: 'ცარიელი',
    badgeClass: 'bg-[#F9EDED] text-[#8F2A2A] border-[#E6CACA]',
  },
};

const FOI_CHECKLIST = [
  {
    id: 'foi-1',
    title: 'პრემიები და სახელფასო დანამატები (2026)',
    detail:
      'მერიის, საკრებულოსა და ა(ა)იპ-ების 2026 წლის ფაქტობრივად გაცემული პრემიების, დანამატებისა და ჯილდოების ყოველთვიური ჩაშლა თანამდებობების მიხედვით.',
  },
  {
    id: 'foi-2',
    title: 'საწვავი, მივლინებები, კავშირგაბმულობა და წარმომადგენლობითი ხარჯები',
    detail:
      '2026 წლის სამსახურებრივი ავტომობილების ნუსხა, საწვავის ლიმიტები და ფაქტობრივი ხარჯი, მივლინებებისა და სატელეფონო/წარმომადგენლობითი ხარჯების დეტალიზაცია.',
  },
  {
    id: 'foi-3',
    title: '6 აგვისტოს შემდეგ მიღებული საკრებულოს აქტები და ცვლილებები',
    detail:
      'საკრებულოს განკარგულებები და დადგენილებები 2026 წლის 6 აგვისტოს შემდეგ (განსაკუთრებით ბიუჯეტის კორექტირებისა და ა(ა)იპ-ების დაფინანსების ცვლილების ნაწილში).',
  },
  {
    id: 'foi-4',
    title: 'შეფერხებული კაპიტალური პროექტების მიღება-ჩაბარების აქტები',
    detail:
      'დაბალი საკასო ათვისების მქონე ინფრასტრუქტურული პროექტების შესრულებული სამუშაოების აქტები (ფორმა №2), გადავადების ბრძანებები და პირგასამტეხლოს დარიცხვის შესახებ ინფორმაცია.',
  },
  {
    id: 'foi-5',
    title: '№1137 განკარგულებისა და №16 დადგენილების მე-14 მუხლის შეჯერება',
    detail:
      'ოფიციალური წერილობითი განმარტება მთავრობის №1137 განკარგულებასა და საკრებულოს №16 დადგენილების მე-14 მუხლში ასახული ტრანსფერების/თანადაფინანსების თანხობრივი შეჯერების შესახებ.',
  },
];

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function TransparencyView({ data }: TransparencyViewProps) {
  const { epistemicMatrix, transparencyScorecard, sourceRegistry, sources } = data;

  const [registrySearch, setRegistrySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RegistryStatusFilter>('all');

  const registryCounts = useMemo(() => {
    let ok = 0;
    let partial = 0;
    let blockedOrEmpty = 0;
    for (const entry of sourceRegistry) {
      if (entry.status === 'ok') ok += 1;
      else if (entry.status === 'partial') partial += 1;
      else blockedOrEmpty += 1;
    }
    return { total: sourceRegistry.length, ok, partial, blockedOrEmpty };
  }, [sourceRegistry]);

  const filteredRegistry = useMemo(() => {
    const q = registrySearch.trim().toLowerCase();
    return sourceRegistry.filter((entry) => {
      if (statusFilter === 'ok' && entry.status !== 'ok') return false;
      if (statusFilter === 'partial' && entry.status !== 'partial') return false;
      if (
        statusFilter === 'blocked_empty' &&
        entry.status !== 'blocked' &&
        entry.status !== 'empty'
      ) {
        return false;
      }
      if (q) {
        const hay = `${entry.portal} ${entry.title} ${entry.coverageNoteKa}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sourceRegistry, registrySearch, statusFilter]);

  const statusFilterOptions: { value: RegistryStatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'ყველა', count: registryCounts.total },
    { value: 'ok', label: 'ხელმისაწვდომი', count: registryCounts.ok },
    { value: 'partial', label: 'ნაწილობრივი', count: registryCounts.partial },
    {
      value: 'blocked_empty',
      label: 'დაბლოკილი / ცარიელი',
      count: registryCounts.blockedOrEmpty,
    },
  ];

  return (
    <div className="space-y-8">
      {/* 3-Tier Epistemic Verdict Matrix */}
      <section className="space-y-4">
        <header className="space-y-1">
          <h2 className="font-serif text-[21px] font-semibold text-ink leading-snug">
            შეიძლება თუ არა ამ მონაცემებზე დაყრდნობით დასკვნების გაკეთება?
          </h2>
          <p className="text-[13px] text-ink-muted leading-relaxed">
            ეპისტემიური მატრიცა მკაფიოდ მიჯნავს დადასტურებულ ოფიციალურ ფაქტებს, რისკ-ინდიკატორებსა
            და იმ საკითხებს, რომლებიც საჯარო მონაცემებით ჯერჯერობით უცნობია.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Column 1: Proved */}
          <article className="bg-surface border border-hairline border-t-[3px] border-t-civic-teal rounded-md shadow-card p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-civic-teal shrink-0" strokeWidth={1.7} />
                <h3 className="font-serif text-[16px] font-semibold text-ink">
                  დადასტურებული ფაქტები
                </h3>
              </div>
              <span className="text-xs font-medium text-civic-teal tabular-nums">
                {epistemicMatrix.proved.length}
              </span>
            </div>
            <ul className="space-y-3.5 text-[12.5px] leading-relaxed text-ink">
              {epistemicMatrix.proved.map((item, idx) => (
                <li key={idx} className="space-y-1.5">
                  <p>{item.text}</p>
                  <div>
                    <SourceBadge source={sources[item.sourceId]} compact />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-3 border-t border-hairline/70">
              <EpistemicPill tier="proved" />
            </div>
          </article>

          {/* Column 2: Risk indicators */}
          <article className="bg-surface border border-hairline border-t-[3px] border-t-civic-amber rounded-md shadow-card p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline/80">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-civic-amber shrink-0" strokeWidth={1.7} />
                <h3 className="font-serif text-[16px] font-semibold text-ink">
                  მხოლოდ რისკ-ინდიკატორები
                </h3>
              </div>
              <span className="text-xs font-medium text-civic-amber tabular-nums">
                {epistemicMatrix.risk.length}
              </span>
            </div>
            <ul className="space-y-3.5 text-[12.5px] leading-relaxed text-ink">
              {epistemicMatrix.risk.map((item, idx) => (
                <li key={idx} className="space-y-1.5">
                  <p>{item.text}</p>
                  <div>
                    <SourceBadge source={sources[item.sourceId]} compact />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-3 border-t border-hairline/70">
              <EpistemicPill tier="risk" />
            </div>
          </article>

          {/* Column 3: Unknown */}
          <article className="bg-surface border border-hairline border-t-[3px] border-t-ink-subtle rounded-md shadow-card p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline/80">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.7} />
                <h3 className="font-serif text-[16px] font-semibold text-ink">
                  უცნობია საჯარო მონაცემებით
                </h3>
              </div>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {epistemicMatrix.unknown.length}
              </span>
            </div>
            <ul className="space-y-3.5 text-[12.5px] leading-relaxed text-ink-muted">
              {epistemicMatrix.unknown.map((item, idx) => (
                <li key={idx} className="space-y-1.5">
                  <p className="text-ink">{item.text}</p>
                  <div>
                    <SourceBadge source={sources[item.sourceId]} compact />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-3 border-t border-hairline/70">
              <EpistemicPill tier="unknown" />
            </div>
          </article>
        </div>
      </section>

      {/* Transparency & data quality scorecard */}
      <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
        <header className="px-6 py-5 border-b border-hairline/80 space-y-1">
          <h3 className="font-serif text-[18px] font-semibold text-ink">
            გამჭვირვალობისა და მონაცემთა ხარისხის შეფასება
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {transparencyScorecard.length} შემოწმებული მიმართულება — სიმწვავის დონე, კონკრეტული
            მიგნება და პირველწყარო.
          </p>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/30 text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                <th className="py-3 pl-6 pr-3 whitespace-nowrap">სტატუსი</th>
                <th className="py-3 px-3">მიმართულება</th>
                <th className="py-3 px-3">მიგნება</th>
                <th className="py-3 px-3">მტკიცებულება</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">წყარო</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 text-[13px]">
              {transparencyScorecard.map((item) => {
                const meta = SCORECARD_META[item.status];
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-surface-muted/35 transition-colors align-top"
                  >
                    <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <span
                        className={[
                          'inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium leading-tight',
                          meta.badgeClass,
                        ].join(' ')}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-ink min-w-[180px] max-w-[230px] leading-snug">
                      {item.area}
                    </td>
                    <td className="py-3.5 px-3 text-[12.5px] text-ink leading-relaxed max-w-[360px]">
                      {item.findingKa}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-ink-muted leading-relaxed max-w-[240px]">
                      {item.evidenceKa}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <SourceBadge source={sources[item.sourceId]} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* FOI Checklist */}
      <section className="bg-surface border border-hairline rounded-md shadow-card p-6 space-y-4">
        <header className="flex items-start gap-3">
          <ClipboardCheck
            className="w-5 h-5 text-civic-blue mt-0.5 shrink-0"
            strokeWidth={1.6}
          />
          <div className="space-y-1">
            <h3 className="font-serif text-[18px] font-semibold text-ink">
              საჯარო ინფორმაციის გამოთხოვის (FOI) რეკომენდაციები
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              მოქალაქეებისა და ჟურნალისტებისთვის — ზუსტი 2026 წლის დოკუმენტები, რომლებიც საჯარო
              პორტალებზე არასრულად ან საერთოდ არ არის გამოქვეყნებული.
            </p>
          </div>
        </header>

        <ol className="divide-y divide-hairline/70 border border-hairline rounded-md overflow-hidden">
          {FOI_CHECKLIST.map((item, idx) => (
            <li
              key={item.id}
              className="p-4 bg-paper/35 hover:bg-surface-muted/40 transition-colors flex items-start gap-3.5"
            >
              <span className="w-6 h-6 rounded border border-hairline bg-surface text-civic-blue text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                {idx + 1}
              </span>
              <div className="space-y-1 min-w-0">
                <h4 className="text-[13.5px] font-semibold text-ink leading-snug">
                  {item.title}
                </h4>
                <p className="text-[12.5px] text-ink-muted leading-relaxed">{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Source Registry */}
      <section className="bg-surface border border-hairline rounded-md shadow-card overflow-hidden">
        <header className="px-6 pt-5 pb-4 border-b border-hairline/70 space-y-1">
          <h3 className="font-serif text-[18px] font-semibold text-ink">
            ყველა გამოყენებული წყაროს რეესტრი ({registryCounts.total})
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            პორტალი, დოკუმენტი, თარიღი, მეტრიკის ტიპი, დაფარვის შენიშვნა და პირდაპირი ოფიციალური
            ბმული.
          </p>
        </header>

        <div className="p-5 sm:px-6 bg-surface-muted/40 border-b border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {statusFilterOptions.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={[
                    'px-3 py-1.5 rounded border text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#EEF3F7] border-[#CFDCE8] text-civic-blue'
                      : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted/70',
                  ].join(' ')}
                >
                  {opt.label}{' '}
                  <span className="text-ink-subtle tabular-nums font-normal">({opt.count})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-[300px]">
            <Search
              className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={registrySearch}
              onChange={(e) => setRegistrySearch(e.target.value)}
              placeholder="წყაროს ძიება…"
              className="w-full h-9 pl-9 pr-3 rounded border border-hairline bg-surface text-xs text-ink placeholder:text-ink-subtle focus:border-civic-blue"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/25 text-[11px] font-semibold text-ink-muted uppercase tracking-[0.02em]">
                <th className="py-3 pl-6 pr-3 whitespace-nowrap">პორტალი / თარიღი</th>
                <th className="py-3 px-3">დოკუმენტი</th>
                <th className="py-3 px-3 whitespace-nowrap">ტიპი</th>
                <th className="py-3 px-3 whitespace-nowrap">სტატუსი</th>
                <th className="py-3 px-3">დაფარვის შენიშვნა</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">ბმული</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 text-[13px]">
              {filteredRegistry.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-6 text-center text-sm text-ink-muted">
                    შერჩეული ფილტრებით წყარო ვერ მოიძებნა.
                  </td>
                </tr>
              ) : (
                filteredRegistry.map((entry) => {
                  const metricMeta = METRIC_TYPE_META[entry.metricType] ?? METRIC_TYPE_META.norm;
                  const statusMeta = SOURCE_STATUS_META[entry.status];
                  const safeLink = isSafeHttpUrl(entry.url);

                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-surface-muted/35 transition-colors align-top"
                    >
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div className="text-xs font-semibold text-ink">{entry.portal}</div>
                        <div className="text-[11px] text-ink-subtle tabular-nums mt-0.5">
                          {entry.date}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[12.5px] font-medium text-ink leading-snug max-w-[260px]">
                        {entry.title}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={[
                            'inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium leading-tight',
                            metricMeta.bgClass,
                            metricMeta.textClass,
                            metricMeta.borderClass,
                          ].join(' ')}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${metricMeta.dotClass}`} />
                          {metricMeta.shortLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={[
                            'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium leading-tight',
                            statusMeta.badgeClass,
                          ].join(' ')}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-ink-muted leading-relaxed max-w-[300px]">
                        {entry.coverageNoteKa}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        {safeLink ? (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-surface text-[11px] font-medium text-civic-blue hover:bg-[#EEF3F7] hover:border-[#CFDCE8] transition-colors"
                          >
                            <span>გახსნა</span>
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
      </section>
    </div>
  );
}
