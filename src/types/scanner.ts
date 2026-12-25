export type MetricType = 'plan' | 'actual' | 'contract' | 'norm' | 'risk' | 'audit';

export type EpistemicTier = 'proved' | 'risk' | 'unknown';

export type KpiTone = 'neutral' | 'positive' | 'caution' | 'alert';

export type ScorecardStatus = 'critical' | 'high' | 'medium';

export type SourceStatus = 'ok' | 'partial' | 'blocked' | 'empty';

export interface ScannerMeta {
  municipalityKa: string;
  taxId: string;
  reportDate: string;
  treasuryCutoff: string;
  latestDecreeNumber: string;
  latestDecreeDate: string;
  procurementCutoff: string;
}

export interface SourceRef {
  id: string;
  portal: string;
  title: string;
  date: string;
  metricType: MetricType;
  url: string;
  localRef?: string;
}

export interface KpiItem {
  id: string;
  label: string;
  valueFormatted: string;
  sublabel: string;
  deltaLabel: string;
  tone: KpiTone;
  metricType: MetricType;
  sourceId: string;
}

export interface BudgetTimelineStage {
  id: string;
  label: string;
  shortLabel: string;
  date: string;
  planGel: number;
  expensesGel: number;
  capexGel: number;
  debtGel: number;
  deltaPctVsInitial: number;
  sourceId: string;
}

export interface MonthlyExecutionPoint {
  id: string;
  label: string;
  asOfDate: string;
  actualGel: number;
  planGel: number;
  execPct: number;
  sourceId: string;
}

export interface PeerTransferItem {
  name: string;
  execPct: number;
  actualGel: number;
  planGel: number;
  isKhashuri: boolean;
  isBenchmark: boolean;
  sourceId: string;
}

export interface DonorProjectItem {
  budgetCode: string;
  nameKa: string;
  planGel: number;
  actualGel: number;
  execPct: number;
  stateCofinancingGel: number;
  euGrantGel: number;
  afdLoanGel: number;
  sourceId: string;
}

export interface DonorProjectsSection {
  totalPlanGel: number;
  totalActualGel: number;
  execPct: number;
  noteKa: string;
  sourceId: string;
  items: DonorProjectItem[];
}

export interface InsightCard {
  id: string;
  title: string;
  body: string;
  epistemicTier: 'proved' | 'risk';
  metricHighlight: string;
  sourceId: string;
}

export interface ProgramPriority {
  code: string;
  name: string;
  plan11mGel: number;
  actual11mGel: number;
  execPct: number;
  decree16PlanGel?: number;
}

export interface ProgramSubprogram {
  code: string;
  name: string;
  parentCode: string;
  plan11mGel: number;
  actual11mGel: number;
  execPct: number;
  sourceId: string;
}

export interface WorstExecutingProgram {
  code: string;
  name: string;
  plan11mGel: number;
  actual11mGel: number;
  execPct: number;
  sourceId: string;
}

export interface ProgramsSection {
  sourceId: string;
  decree16SourceId: string;
  priorities: ProgramPriority[];
  subprograms: ProgramSubprogram[];
  worstExecuting: WorstExecutingProgram[];
}

export interface EconomicRow {
  code: string;
  name: string;
  initial38Gel?: number;
  plan11mGel: number;
  actual11mGel: number;
  execPct: number;
  decree16Gel?: number;
  actual2025Gel?: number;
}

export interface EconomicClassificationSection {
  sourceId: string;
  decree16SourceId: string;
  baseline2025SourceId: string;
  rows: EconomicRow[];
}

export interface HistoricalYearRow {
  label: string;
  year: number;
  isPartial: boolean;
  revenuesGel: number;
  expensesGel: number;
  capexGel: number;
  totalPaymentsGel: number;
}

export interface HistoricalSection {
  sourceId: string;
  rows: HistoricalYearRow[];
}

export interface NnleEntity {
  name: string;
  taxId?: string;
  staffCount: number;
  totalReceiptsGel: number;
  municipalTransferGel: number;
  ownRevenueGel: number;
  targetedGel: number;
  wagesGel: number;
  fuelMaintGel?: number;
  tripsGel?: number;
  note?: string;
}

export interface LlcEntity {
  name: string;
  taxId?: string;
  staffCount: number;
  ownRevenueGel: number;
}

export interface NnlesSection {
  sourceId: string;
  formulaBugNoteKa: string;
  correctedTotalReceiptsGel: number;
  rawBuggyTotalGel: number;
  understatedGel: number;
  understatedExpensesGel: number;
  totalStaff: number;
  totalWagesGel: number;
  entities: NnleEntity[];
  llcs: LlcEntity[];
}

export interface StaffingSection {
  sourceId: string;
  cityHallStaff: number;
  cityHallPrevStaff: number;
  mayorMonthlyGel: number;
  sakrebuloStaff: number;
  chairMonthlyGel: number;
  councillorAllowanceGel: number;
  contractCap: number;
  reserveFundPlanGel: number;
  reserveFundActualGel: number;
  reserveSourceId: string;
}

export interface VillageItem {
  no: number;
  territorialUnit: string;
  village: string;
  projectKa: string;
  amountGel: number;
}

export interface VillagesSection {
  sourceId: string;
  program0206SourceId: string;
  totalGrantGel: number;
  program0206PlanGel: number;
  program0206ActualGel: number;
  program0206ExecPct: number;
  count: number;
  items: VillageItem[];
}

export interface TopSupplier {
  name: string;
  contractCount: number;
  totalGel: number;
  sharePct: number;
  isEtenderCount: number;
  cmrCount: number;
}

export interface ThemeSummary {
  key: string;
  nameKa: string;
  recordCount: number;
  contractedCount: number;
  totalGel: number;
  estimatedGel: number;
  sharePct: number;
}

export interface BuyerSummary {
  name: string;
  taxId: string;
  isCityHall: boolean;
  eplanGel: number;
  contractGel: number;
  etenderCount: number;
  cmrCount: number;
}

export interface ProcurementSummarySection {
  sourceId: string;
  contractedTotalGel: number;
  contractedCount: number;
  etenderGel: number;
  etenderCount: number;
  cmrGel: number;
  cmrCount: number;
  cityHallGel: number;
  nnleGel: number;
  singleBidderCount: number;
  singleBidderCountPct: number;
  singleBidderValueGel: number;
  singleBidderValuePct: number;
  failedRatePct: number;
  avgSavingsPct: number;
  multiYearCount: number;
  multiYearGel: number;
  carryover2025Count: number;
  carryover2025Gel: number;
  smpConsentCount: number;
  smpConsentReqGel: number;
  topSuppliers: TopSupplier[];
  byTheme: ThemeSummary[];
  byBuyer: BuyerSummary[];
}

export interface TransparencyScorecardItem {
  id: string;
  area: string;
  status: ScorecardStatus;
  findingKa: string;
  evidenceKa: string;
  sourceId: string;
}

export interface EpistemicItem {
  text: string;
  sourceId: string;
}

export interface EpistemicMatrix {
  proved: EpistemicItem[];
  risk: EpistemicItem[];
  unknown: EpistemicItem[];
}

export interface SourceRegistryEntry {
  id: string;
  portal: string;
  title: string;
  date: string;
  metricType: MetricType;
  url: string;
  coverageNoteKa: string;
  status: SourceStatus;
}

export type OfficialOrgType = 'city_hall' | 'sakrebulo' | 'nnle';

export interface SalariesSummary {
  cityHall11mActualGel: number;
  cityHall11mPlanGel: number;
  sakrebulo11mActualGel: number;
  sakrebulo11mPlanGel: number;
  total11mActualGel: number;
  total11mPlanGel: number;
  mayorMonthlyGrossGel: number;
  mayorMonthlyNetPensionGel: number;
  mayorMonthlyNetNoPensionGel: number;
  chairMonthlyGrossGel: number;
  chairMonthlyNetPensionGel: number;
  chairMonthlyNetNoPensionGel: number;
  totalSystemHeadcount: number;
  bonuses2026StatusKa: string;
  sourceId: string;
}

export interface OfficialDeclaration {
  date: string;
  periodKa: string;
  annualRemunerationGel: number | null;
  bonusNoteKa?: string;
  currency: string;
  noteKa: string;
  url: string;
}

export interface OfficialRecord {
  id: string;
  nameKa: string;
  roleKa: string;
  orgType: OfficialOrgType;
  monthlyGrossGel: number | null;
  monthlyNetPensionGel: number | null;
  monthlyNetNoPensionGel: number | null;
  profileUrl: string;
  decreeSourceId?: string;
  declaration?: OfficialDeclaration;
}

export interface CityHallScaleItem {
  titleKa: string;
  units: number | null;
  monthlyGrossGel: number;
  monthlyNetPensionGel: number;
  monthlyNetNoPensionGel: number;
  noteKa?: string;
  sourceId: string;
}

export interface SakrebuloScaleItem {
  titleKa: string;
  units: number;
  coeff: number | null;
  monthlyGrossGel: number;
  monthlyNetPensionGel: number;
  monthlyNetNoPensionGel: number;
  sourceId: string;
}

export interface NnleAvgSalaryItem {
  name: string;
  staffCount: number;
  wagesGel: number;
  avgMonthlyGrossGel: number | null;
  avgMonthlyNetPensionGel: number | null;
  avgMonthlyNetNoPensionGel: number | null;
  sourceId: string;
}

export interface HistoricalSakrebuloRow {
  year: number;
  salaryGel: number;
  rewardGel: number;
  supplementGel: number;
  totalGel: number;
  sourceId: string;
}

export interface BonusesAndSupplementsSection {
  status2026Ka: string;
  cityHall2026Disclosed: boolean;
  sakrebulo2026Disclosed: boolean;
  cityHallGapSourceId: string;
  sakrebuloGapSourceId: string;
  declarationPortalSourceId: string;
  declarationBarrierNoteKa?: string;
  historicalSakrebulo: HistoricalSakrebuloRow[];
  legalPrivacyNoteKa: string;
  taxFormulaNoteKa: string;
}

export interface SalariesSection {
  summary: SalariesSummary;
  officials: OfficialRecord[];
  cityHallScale: CityHallScaleItem[];
  sakrebuloScale: SakrebuloScaleItem[];
  nnleAvgSalaries: NnleAvgSalaryItem[];
  bonusesAndSupplements: BonusesAndSupplementsSection;
}

export interface ScannerData {
  meta: ScannerMeta;
  sources: Record<string, SourceRef>;
  kpis: KpiItem[];
  budgetTimeline: BudgetTimelineStage[];
  monthlyExecution: MonthlyExecutionPoint[];
  peerTransfers: PeerTransferItem[];
  donorProjects: DonorProjectsSection;
  insights: InsightCard[];
  programs: ProgramsSection;
  economicClassification: EconomicClassificationSection;
  historical2016_2026: HistoricalSection;
  nnles: NnlesSection;
  staffing: StaffingSection;
  salaries: SalariesSection;
  villages: VillagesSection;
  procurementSummary: ProcurementSummarySection;
  transparencyScorecard: TransparencyScorecardItem[];
  epistemicMatrix: EpistemicMatrix;
  sourceRegistry: SourceRegistryEntry[];
}

export interface ProcurementRecord {
  id: string;
  buyer: string;
  buyerTaxId: string;
  isCityHall: boolean;
  type: string;
  themeKey: string;
  themeKa: string;
  title: string;
  supplier: string;
  estimatedGel: number | null;
  contractGel: number | null;
  status: string;
  date: string;
  url: string;
  isSingleBidder: boolean;
  isMultiYear: boolean;
  isSmpConsent: boolean;
}
