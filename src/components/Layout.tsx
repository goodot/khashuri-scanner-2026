import type { ReactNode } from 'react';
import {
  FileCheck2,
  LayoutDashboard,
  MapPin,
  Scale,
  ShieldCheck,
  Wallet,
} from 'lucide-react';

export type ScannerTab =
  | 'overview'
  | 'budget'
  | 'procurements'
  | 'salaries'
  | 'villages'
  | 'transparency';

export interface NavTabItem {
  id: ScannerTab;
  label: string;
  Icon: typeof LayoutDashboard;
}

export const NAV_TABS: NavTabItem[] = [
  { id: 'overview', label: 'მიმოხილვა', Icon: LayoutDashboard },
  { id: 'budget', label: 'ბიუჯეტი', Icon: Scale },
  { id: 'procurements', label: 'შესყიდვები', Icon: FileCheck2 },
  { id: 'salaries', label: 'ხელფასები', Icon: Wallet },
  { id: 'villages', label: 'ჩემი სოფელი', Icon: MapPin },
  { id: 'transparency', label: 'გამჭვირვალობა', Icon: ShieldCheck },
];

export interface LayoutProps {
  activeTab: ScannerTab;
  onTabChange: (tab: ScannerTab) => void;
  reportDateLabel?: string;
  taxId?: string;
  children: ReactNode;
}

export function Layout({
  activeTab,
  onTabChange,
  reportDateLabel = '25 დეკემბერი, 2026',
  taxId = '243908848',
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Top editorial ribbon */}
      <div className="bg-surface-muted border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-ink-muted">
          <span>
            საჯარო მონაცემებზე დაფუძნებული მოქალაქეობრივი პორტალი · ს/კ{' '}
            <span className="tabular-nums font-medium text-ink">{taxId}</span> ·
            განახლება: <span className="tabular-nums">{reportDateLabel}</span>
          </span>
          <span className="hidden md:inline text-ink-subtle">
            ყველა რიცხვი მიბმულია პირველწყაროზე
          </span>
        </div>
      </div>

      {/* Masthead */}
      <header className="bg-surface border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="w-1 h-7 bg-civic-blue rounded-sm shrink-0" />
                <h1 className="font-serif text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-none">
                  ხაშურის სკანერი
                </h1>
              </div>
              <p className="text-sm text-ink-muted max-w-2xl leading-relaxed pl-3.5">
                მუნიციპალიტეტის 2026 წლის ბიუჯეტის, საკასო ათვისების, საჯარო
                შესყიდვებისა და სოფლის მხარდაჭერის პროგრამის დამოუკიდებელი,
                გამჭვირვალე მიმოხილვა.
              </p>
            </div>

            <div className="hidden lg:flex items-center gap-3 text-right shrink-0">
              <div className="px-3 py-1.5 rounded border border-hairline bg-paper text-[11px] text-ink-muted">
                <div className="text-ink-subtle">მუნიციპალიტეტი</div>
                <div className="font-medium text-ink">ხაშური · შიდა ქართლი</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sticky 6-tab navigation */}
      <nav
        aria-label="მთავარი ნავიგაცია"
        className="sticky top-0 z-40 bg-surface/95 border-b border-hairline"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            role="tablist"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px"
          >
            {NAV_TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => onTabChange(id)}
                  className={[
                    'inline-flex items-center gap-2 px-3.5 sm:px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0',
                    isActive
                      ? 'border-civic-blue text-civic-blue'
                      : 'border-transparent text-ink-muted hover:text-ink hover:border-hairline',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={isActive ? 1.85 : 1.5} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main content container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        {children}
      </main>

      {/* Editorial footer */}
      <footer className="bg-surface border-t border-hairline mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <p className="font-serif text-sm font-semibold text-ink">
                მეთოდოლოგიური შენიშვნა
              </p>
              <p className="text-xs text-ink-muted leading-relaxed">
                პორტალი მკაცრად მიჯნავს ოთხ განსხვავებულ ფინანსურ კატეგორიას:{' '}
                <strong className="font-semibold text-ink">დაგეგმილ ბიუჯეტს</strong>{' '}
                (საკრებულოს დადგენილებები),{' '}
                <strong className="font-semibold text-ink">საკასო ათვისებას</strong>{' '}
                (სახელმწიფო ხაზინის ფაქტობრივი გადარიცხვები),{' '}
                <strong className="font-semibold text-ink">
                  გაფორმებულ კონტრაქტებს
                </strong>{' '}
                (რომლებიც შეიძლება მოიცავდეს მრავალწლიან და გარდამავალ ვალდებულებებს)
                და{' '}
                <strong className="font-semibold text-ink">
                  იზოლირებულ დონორულ პროექტებს
                </strong>{' '}
                (სახელმწიფო ბიუჯეტის ხაზით დაფინანსებული AFD/EU პროექტები,
                რომლებიც მუნიციპალიტეტის ბიუჯეტში არ ითვლება). რისკ-ინდიკატორები
                არ წარმოადგენს სამართლებრივ ბრალდებას.
              </p>
            </div>

            <div className="shrink-0 flex flex-col items-start md:items-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onTabChange('transparency');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-hairline bg-paper text-xs font-medium text-civic-blue hover:border-civic-blue/40 hover:bg-[#EEF3F7] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>გამჭვირვალობა და წყაროების რეესტრი</span>
              </button>
              <p className="text-[11px] text-ink-subtle tabular-nums">
                ხაშურის მუნიციპალიტეტი · ს/კ {taxId}
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
