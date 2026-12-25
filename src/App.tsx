import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Layout, NAV_TABS, type ScannerTab } from './components/Layout';
import type { ProcurementRecord, ScannerData } from './types/scanner';
import { OverviewView } from './views/OverviewView';
import { BudgetView } from './views/BudgetView';
import { ProcurementsView } from './views/ProcurementsView';
import { SalariesView } from './views/SalariesView';
import { VillagesView } from './views/VillagesView';
import { TransparencyView } from './views/TransparencyView';

const VALID_TABS = new Set<ScannerTab>(NAV_TABS.map((t) => t.id));

function readTabFromHash(): ScannerTab {
  if (typeof window === 'undefined') return 'overview';
  const raw = window.location.hash.replace(/^#/, '').trim() as ScannerTab;
  return VALID_TABS.has(raw) ? raw : 'overview';
}

interface LoadState {
  status: 'loading' | 'ready' | 'error';
  data: ScannerData | null;
  records: ProcurementRecord[];
  errorMessage: string | null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ScannerTab>(readTabFromHash);
  const [state, setState] = useState<LoadState>({
    status: 'loading',
    data: null,
    records: [],
    errorMessage: null,
  });

  const handleTabChange = useCallback((tab: ScannerTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const nextHash = `#${tab}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onHashOrPop = () => setActiveTab(readTabFromHash());
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const loadData = useCallback(async () => {
    setState((prev) => ({ ...prev, status: 'loading', errorMessage: null }));
    try {
      const [scannerRes, procRes] = await Promise.all([
        fetch(`${import.meta.env.BASE_URL}data/scanner_data.json`, { cache: 'no-cache' }),
        fetch(`${import.meta.env.BASE_URL}data/procurements_records.json`, { cache: 'no-cache' }),
      ]);

      if (!scannerRes.ok) {
        throw new Error(
          `ვერ ჩაიტვირთა ბიუჯეტის მონაცემები (HTTP ${scannerRes.status})`,
        );
      }
      if (!procRes.ok) {
        throw new Error(
          `ვერ ჩაიტვირთა შესყიდვების რეესტრი (HTTP ${procRes.status})`,
        );
      }

      const [scannerJson, procJson] = await Promise.all([
        scannerRes.json() as Promise<ScannerData>,
        procRes.json() as Promise<ProcurementRecord[]>,
      ]);

      setState({
        status: 'ready',
        data: scannerJson,
        records: Array.isArray(procJson) ? procJson : [],
        errorMessage: null,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'მონაცემების ჩატვირთვისას მოხდა გაუთვალისწინებელი შეცდომა.';
      setState({
        status: 'error',
        data: null,
        records: [],
        errorMessage: message,
      });
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={handleTabChange}
      taxId={state.data?.meta.taxId ?? '243908848'}
    >
      {state.status === 'loading' && (
        <div
          role="status"
          aria-live="polite"
          className="bg-surface border border-hairline rounded-md shadow-card p-10 text-center space-y-3"
        >
          <RefreshCw
            className="w-5 h-5 mx-auto text-civic-blue animate-spin"
            strokeWidth={1.6}
          />
          <p className="font-serif text-base font-semibold text-ink">
            მონაცემები იტვირთება...
          </p>
          <p className="text-xs text-ink-muted">
            მიმდინარეობს საჯარო ფინანსური ბაზისა და შესყიდვების რეესტრის წაკითხვა.
          </p>
        </div>
      )}

      {state.status === 'error' && (
        <div
          role="alert"
          className="bg-surface border border-hairline border-t-2 border-t-civic-red rounded-md shadow-card p-8 max-w-2xl mx-auto space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="w-5 h-5 text-civic-red shrink-0 mt-0.5"
              strokeWidth={1.7}
            />
            <div className="space-y-1">
              <h2 className="font-serif text-lg font-semibold text-ink">
                მონაცემების ჩატვირთვა ვერ მოხერხდა
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                {state.errorMessage}
              </p>
              <p className="text-xs text-ink-subtle pt-1">
                შეამოწმეთ, რომ <code className="font-mono">data/scanner_data.json</code>{' '}
                და <code className="font-mono">data/procurements_records.json</code>{' '}
                ფაილები ხელმისაწვდომია.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-civic-blue/30 bg-[#EEF3F7] text-civic-blue text-xs font-medium hover:bg-civic-blue hover:text-white transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span>თავიდან ცდა</span>
          </button>
        </div>
      )}

      {state.status === 'ready' && state.data && (
        <>
          {activeTab === 'overview' && (
            <OverviewView data={state.data} onNavigate={handleTabChange} />
          )}
          {activeTab === 'budget' && <BudgetView data={state.data} />}
          {activeTab === 'procurements' && (
            <ProcurementsView data={state.data} records={state.records} />
          )}
          {activeTab === 'salaries' && <SalariesView data={state.data} />}
          {activeTab === 'villages' && <VillagesView data={state.data} />}
          {activeTab === 'transparency' && <TransparencyView data={state.data} />}
        </>
      )}
    </Layout>
  );
}
