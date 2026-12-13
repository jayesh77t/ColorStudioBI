import type { DashboardMode } from '../types/theme';

export type TimeframeOption = 'Month' | 'Week' | 'Day';
export type ChannelFilterOption = 'All' | 'Web store' | 'Retail' | 'Mobile app' | 'Partners';

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaPositive: boolean;
  sparkBars: number[];
}

export interface DailyRevenuePoint {
  day: number;
  label: string;
  revenue: number;
}

export interface TimeOrderBar {
  time: string;
  orders: number;
  highlight?: boolean;
}

export interface CityCustomerMetric {
  city: string;
  countLabel: string;
  value: number;
  tier: 'high' | 'mid' | 'low';
}

export interface ChannelComparisonBucket {
  range: string;
  stores: number;
  online: number;
}

export interface ChannelGrowthRow {
  rank: number;
  channel: string;
  revenue: number;
  revenueLabel: string;
  growth: string;
  positive: boolean;
  progressPct: number;
}

export interface RevenueShareSlice {
  label: string;
  pct: number;
}

export interface RevenueDashboardData {
  eyebrow: string;
  title: string;
  updatedLabel: string;
  kpis: KpiMetric[];
  dailyHeadline: string;
  dailySubline: string;
  dailySeries: DailyRevenuePoint[];
  ordersHeadline: string;
  ordersSubline: string;
  ordersByTime: TimeOrderBar[];
  cityHeadline: string;
  citySubline: string;
  cities: CityCustomerMetric[];
  comparisonHeadline: string;
  comparisonSubline: string;
  storesTotalLabel: string;
  onlineTotalLabel: string;
  comparisonBuckets: ChannelComparisonBucket[];
  growthHeadline: string;
  growthSubline: string;
  channelGrowth: ChannelGrowthRow[];
  shareHeadline: string;
  shareSubline: string;
  shareTotalLabel: string;
  shareSlices: RevenueShareSlice[];
}

const BASE_DAILY_SERIES: DailyRevenuePoint[] = [
  { day: 1, label: '01', revenue: 14.0 },
  { day: 2, label: '02', revenue: 13.5 },
  { day: 3, label: '03', revenue: 13.1 },
  { day: 4, label: '04', revenue: 13.0 },
  { day: 5, label: '05', revenue: 15.2 },
  { day: 6, label: '06', revenue: 17.8 },
  { day: 7, label: '07', revenue: 19.2 },
  { day: 8, label: '08', revenue: 18.0 },
  { day: 9, label: '09', revenue: 17.2 },
  { day: 10, label: '10', revenue: 16.8 },
  { day: 11, label: '11', revenue: 15.9 },
  { day: 12, label: '12', revenue: 14.8 },
  { day: 13, label: '13', revenue: 13.9 },
  { day: 14, label: '14', revenue: 12.9 },
  { day: 15, label: '15', revenue: 12.3 },
  { day: 16, label: '16', revenue: 12.1 },
  { day: 17, label: '17', revenue: 12.7 },
  { day: 18, label: '18', revenue: 13.4 },
  { day: 19, label: '19', revenue: 14.1 },
  { day: 20, label: '20', revenue: 14.8 },
  { day: 21, label: '21', revenue: 15.4 },
  { day: 22, label: '22', revenue: 16.0 },
  { day: 23, label: '23', revenue: 17.5 },
  { day: 24, label: '24', revenue: 19.3 },
  { day: 25, label: '25', revenue: 20.1 },
  { day: 26, label: '26', revenue: 19.5 },
  { day: 27, label: '27', revenue: 18.7 },
  { day: 28, label: '28', revenue: 18.0 },
  { day: 29, label: '29', revenue: 17.2 },
  { day: 30, label: '30', revenue: 16.4 },
];

export function getRevenueDashboardData(
  timeframe: TimeframeOption,
  channel: ChannelFilterOption
): RevenueDashboardData {
  const tfScale = timeframe === 'Month' ? 1 : timeframe === 'Week' ? 0.26 : 0.042;
  const chScale =
    channel === 'All'
      ? 1
      : channel === 'Web store'
        ? 0.35
        : channel === 'Retail'
          ? 0.28
          : channel === 'Mobile app'
            ? 0.23
            : 0.14;
  const scale = tfScale * chScale;

  const totalRev = Math.round(486 * scale);
  const revLabel = totalRev >= 100 ? `$${totalRev}K` : `$${(486 * scale).toFixed(1)}K`;

  return {
    eyebrow: 'MONTHLY REVENUE REVIEW',
    title: 'Revenue by Channel',
    updatedLabel: 'November 2025 · Updated today',
    kpis: [
      {
        id: 'rev',
        label: 'Revenue',
        value: revLabel,
        delta: '+9.2%',
        deltaPositive: true,
        sparkBars: [26, 28, 32, 34, 42, 46, 56, 62, 70, 78, 86, 100],
      },
      {
        id: 'share',
        label: 'Online share',
        value: channel === 'Retail' || channel === 'Partners' ? '12%' : '58%',
        delta: '+4 pts',
        deltaPositive: true,
        sparkBars: [24, 28, 30, 35, 41, 46, 54, 60, 66, 74, 84, 98],
      },
      {
        id: 'conv',
        label: 'Conversion rate',
        value: channel === 'Mobile app' ? '4.2%' : '3.4%',
        delta: '+0.3 pts',
        deltaPositive: true,
        sparkBars: [22, 26, 30, 34, 40, 44, 52, 58, 66, 72, 82, 96],
      },
      {
        id: 'ret',
        label: 'Return rate',
        value: channel === 'Retail' ? '3.2%' : '4.1%',
        delta: '-0.6 pts',
        deltaPositive: true,
        sparkBars: [92, 86, 82, 76, 70, 64, 58, 50, 44, 38, 32, 24],
      },
    ],
    dailyHeadline: 'Revenue peaks on the 7th and 25th',
    dailySubline: 'Daily revenue through the month',
    dailySeries: BASE_DAILY_SERIES.map((d) => ({
      ...d,
      revenue: Number((d.revenue * chScale * (timeframe === 'Day' ? 0.14 : 1)).toFixed(1)),
    })),
    ordersHeadline: 'Orders peak at 2pm',
    ordersSubline: 'Orders by time of day',
    ordersByTime: [
      { time: '8am', orders: Math.round(340 * chScale) },
      { time: '10am', orders: Math.round(610 * chScale) },
      { time: '12pm', orders: Math.round(720 * chScale) },
      { time: '2pm', orders: Math.round(980 * chScale), highlight: true },
      { time: '4pm', orders: Math.round(640 * chScale) },
      { time: '6pm', orders: Math.round(410 * chScale) },
    ],
    cityHeadline: 'Half of customers are in Mumbai',
    citySubline: 'Customers by city',
    cities: [
      { city: 'Mumbai', countLabel: `${(5.2 * chScale).toFixed(1)}K`, value: 5.2 * chScale, tier: 'high' },
      { city: 'Delhi', countLabel: `${(3.4 * chScale).toFixed(1)}K`, value: 3.4 * chScale, tier: 'mid' },
      { city: 'Pune', countLabel: `${(1.9 * chScale).toFixed(1)}K`, value: 1.9 * chScale, tier: 'low' },
    ],
    comparisonHeadline: 'Online pulled ahead of stores',
    comparisonSubline: 'Revenue by day of the month',
    storesTotalLabel: `$${Math.round(204 * scale)}K`,
    onlineTotalLabel: `$${Math.round(282 * scale)}K`,
    comparisonBuckets: [
      { range: '1-5', stores: Math.round(35 * scale), online: Math.round(36 * scale) },
      { range: '6-10', stores: Math.round(38 * scale), online: Math.round(45 * scale) },
      { range: '11-15', stores: Math.round(36 * scale), online: Math.round(47 * scale) },
      { range: '16-20', stores: Math.round(34 * scale), online: Math.round(48 * scale) },
      { range: '21-25', stores: Math.round(32 * scale), online: Math.round(50 * scale) },
      { range: '26-30', stores: Math.round(29 * scale), online: Math.round(56 * scale) },
    ],
    growthHeadline: 'Mobile app grew fastest',
    growthSubline: 'Revenue and growth by channel',
    channelGrowth: [
      {
        rank: 1,
        channel: 'Web store',
        revenue: Math.round(168 * tfScale),
        revenueLabel: `$${Math.round(168 * tfScale)}K`,
        growth: '+7.4%',
        positive: true,
        progressPct: 86,
      },
      {
        rank: 2,
        channel: 'Retail',
        revenue: Math.round(136 * tfScale),
        revenueLabel: `$${Math.round(136 * tfScale)}K`,
        growth: '+2.2%',
        positive: true,
        progressPct: 72,
      },
      {
        rank: 3,
        channel: 'Mobile app',
        revenue: Math.round(114 * tfScale),
        revenueLabel: `$${Math.round(114 * tfScale)}K`,
        growth: '+24.6%',
        positive: true,
        progressPct: 60,
      },
      {
        rank: 4,
        channel: 'Partners',
        revenue: Math.round(68 * tfScale),
        revenueLabel: `$${Math.round(68 * tfScale)}K`,
        growth: '-1.8%',
        positive: false,
        progressPct: 38,
      },
    ],
    shareHeadline: 'Web store is the largest channel',
    shareSubline: 'Share of revenue',
    shareTotalLabel: revLabel,
    shareSlices: [
      { label: 'Web', pct: 35 },
      { label: 'Retail', pct: 28 },
      { label: 'App', pct: 23 },
      { label: 'Partners', pct: 14 },
    ],
  };
}

export interface SecondaryDashboardConfig {
  mode: Exclude<DashboardMode, 'revenue'>;
  eyebrow: string;
  title: string;
  updatedLabel: string;
  kpis: KpiMetric[];
  mainChartTitle: string;
  mainChartSub: string;
  mainChartSeries: Array<{ label: string; primary: number; secondary: number }>;
  mainPrimaryLabel: string;
  mainSecondaryLabel: string;
  barChartTitle: string;
  barChartSub: string;
  barItems: TimeOrderBar[];
  rankedTitle: string;
  rankedSub: string;
  rankedRows: ChannelGrowthRow[];
  donutTitle: string;
  donutSub: string;
  donutCenterValue: string;
  donutCenterLabel: string;
  donutSlices: RevenueShareSlice[];
}

export const SECONDARY_DASHBOARDS: Record<Exclude<DashboardMode, 'revenue'>, SecondaryDashboardConfig> = {
  sales: {
    mode: 'sales',
    eyebrow: 'QUARTERLY PIPELINE & CLOSINGS',
    title: 'Sales Performance Overview',
    updatedLabel: 'Q4 2025 · Updated today',
    kpis: [
      { id: 's1', label: 'Closed Sales', value: '$1.42M', delta: '+14.8%', deltaPositive: true, sparkBars: [30, 35, 38, 45, 50, 58, 63, 72, 80, 88, 92, 100] },
      { id: 's2', label: 'Gross Profit', value: '$512K', delta: '+11.2%', deltaPositive: true, sparkBars: [26, 32, 36, 40, 48, 52, 60, 66, 74, 81, 87, 94] },
      { id: 's3', label: 'Total Orders', value: '4,820', delta: '+6.4%', deltaPositive: true, sparkBars: [40, 42, 46, 51, 55, 62, 65, 70, 74, 80, 85, 92] },
      { id: 's4', label: 'Avg Deal Size', value: '$295', delta: '+3.1%', deltaPositive: true, sparkBars: [52, 54, 58, 57, 62, 65, 68, 70, 74, 78, 82, 86] },
    ],
    mainChartTitle: 'Monthly sales accelerated in October and November',
    mainChartSub: 'Monthly closed revenue vs target ($K)',
    mainPrimaryLabel: 'Actual Sales',
    mainSecondaryLabel: 'Target',
    mainChartSeries: [
      { label: 'Jan', primary: 92, secondary: 85 },
      { label: 'Feb', primary: 98, secondary: 90 },
      { label: 'Mar', primary: 112, secondary: 100 },
      { label: 'Apr', primary: 106, secondary: 105 },
      { label: 'May', primary: 118, secondary: 110 },
      { label: 'Jun', primary: 124, secondary: 115 },
      { label: 'Jul', primary: 119, secondary: 118 },
      { label: 'Aug', primary: 132, secondary: 120 },
      { label: 'Sep', primary: 138, secondary: 126 },
      { label: 'Oct', primary: 152, secondary: 135 },
      { label: 'Nov', primary: 164, secondary: 142 },
      { label: 'Dec', primary: 171, secondary: 150 },
    ],
    barChartTitle: 'North America leads regional sales',
    barChartSub: 'Regional sales volume ($K)',
    barItems: [
      { time: 'NA', orders: 540, highlight: true },
      { time: 'EMEA', orders: 410 },
      { time: 'APAC', orders: 320 },
      { time: 'LATAM', orders: 150 },
    ],
    rankedTitle: 'Enterprise SaaS leads category growth',
    rankedSub: 'Product category revenue & YoY growth',
    rankedRows: [
      { rank: 1, channel: 'Enterprise Suite', revenue: 580, revenueLabel: '$580K', growth: '+18.4%', positive: true, progressPct: 90 },
      { rank: 2, channel: 'Cloud Analytics', revenue: 410, revenueLabel: '$410K', growth: '+12.9%', positive: true, progressPct: 68 },
      { rank: 3, channel: 'Team Licenses', revenue: 275, revenueLabel: '$275K', growth: '+6.1%', positive: true, progressPct: 48 },
      { rank: 4, channel: 'Legacy Add-ons', revenue: 155, revenueLabel: '$155K', growth: '-4.2%', positive: false, progressPct: 28 },
    ],
    donutTitle: 'Category share of total sales',
    donutSub: 'Revenue split across lines',
    donutCenterValue: '$1.42M',
    donutCenterLabel: 'Sales',
    donutSlices: [
      { label: 'Enterprise', pct: 41 },
      { label: 'Analytics', pct: 29 },
      { label: 'Teams', pct: 19 },
      { label: 'Add-ons', pct: 11 },
    ],
  },
  finance: {
    mode: 'finance',
    eyebrow: 'TREASURY & FP&A SUMMARY',
    title: 'Financial Health & Cash Flow',
    updatedLabel: 'FY 2025 · Closed Books',
    kpis: [
      { id: 'f1', label: 'Total Revenue', value: '$3.84M', delta: '+11.4%', deltaPositive: true, sparkBars: [35, 39, 44, 48, 52, 59, 64, 71, 76, 84, 91, 100] },
      { id: 'f2', label: 'Operating Expenses', value: '$2.18M', delta: '-2.1%', deltaPositive: true, sparkBars: [84, 82, 79, 77, 74, 72, 69, 68, 65, 64, 62, 60] },
      { id: 'f3', label: 'Net Profit', value: '$1.66M', delta: '+19.8%', deltaPositive: true, sparkBars: [22, 28, 34, 41, 47, 54, 61, 69, 76, 84, 92, 98] },
      { id: 'f4', label: 'Operating Margin', value: '43.2%', delta: '+3.4 pts', deltaPositive: true, sparkBars: [45, 48, 51, 55, 58, 63, 66, 70, 74, 79, 83, 88] },
    ],
    mainChartTitle: 'Net cash flow strengthened through H2',
    mainChartSub: 'Monthly cash inflow vs operating outflow ($K)',
    mainPrimaryLabel: 'Cash Inflow',
    mainSecondaryLabel: 'Outflow',
    mainChartSeries: [
      { label: 'Jan', primary: 265, secondary: 190 },
      { label: 'Feb', primary: 274, secondary: 185 },
      { label: 'Mar', primary: 298, secondary: 192 },
      { label: 'Apr', primary: 310, secondary: 188 },
      { label: 'May', primary: 325, secondary: 184 },
      { label: 'Jun', primary: 332, secondary: 180 },
      { label: 'Jul', primary: 340, secondary: 176 },
      { label: 'Aug', primary: 356, secondary: 179 },
      { label: 'Sep', primary: 368, secondary: 175 },
      { label: 'Oct', primary: 382, secondary: 174 },
      { label: 'Nov', primary: 396, secondary: 172 },
      { label: 'Dec', primary: 414, secondary: 170 },
    ],
    barChartTitle: 'Q4 beat budget variance by 12%',
    barChartSub: 'Quarterly profit vs budget ($K)',
    barItems: [
      { time: 'Q1', orders: 340 },
      { time: 'Q2', orders: 395 },
      { time: 'Q3', orders: 430 },
      { time: 'Q4', orders: 495, highlight: true },
    ],
    rankedTitle: 'Cloud infrastructure costs remained under budget',
    rankedSub: 'Department budget vs actual utilization',
    rankedRows: [
      { rank: 1, channel: 'Engineering R&D', revenue: 840, revenueLabel: '$840K', growth: '-3.1%', positive: true, progressPct: 86 },
      { rank: 2, channel: 'Sales & Marketing', revenue: 620, revenueLabel: '$620K', growth: '+1.8%', positive: true, progressPct: 68 },
      { rank: 3, channel: 'Cloud Hosting', revenue: 410, revenueLabel: '$410K', growth: '-6.4%', positive: true, progressPct: 50 },
      { rank: 4, channel: 'G&A Operations', revenue: 310, revenueLabel: '$310K', growth: '+0.9%', positive: false, progressPct: 36 },
    ],
    donutTitle: 'Expense allocation breakdown',
    donutSub: 'Share of operating spend',
    donutCenterValue: '$2.18M',
    donutCenterLabel: 'OpEx',
    donutSlices: [
      { label: 'R&D', pct: 39 },
      { label: 'Sales', pct: 28 },
      { label: 'Cloud', pct: 19 },
      { label: 'Admin', pct: 14 },
    ],
  },
  hr: {
    mode: 'hr',
    eyebrow: 'PEOPLE & WORKFORCE ANALYTICS',
    title: 'Headcount, Hiring & Retention',
    updatedLabel: 'November 2025 · HRIS Sync',
    kpis: [
      { id: 'h1', label: 'Active Headcount', value: '1,248', delta: '+8.5%', deltaPositive: true, sparkBars: [45, 49, 53, 58, 62, 67, 72, 78, 84, 89, 94, 100] },
      { id: 'h2', label: 'Annual Turnover', value: '6.8%', delta: '-1.9 pts', deltaPositive: true, sparkBars: [88, 84, 80, 76, 72, 68, 62, 58, 52, 46, 42, 38] },
      { id: 'h3', label: 'Quarterly Hires', value: '94', delta: '+18%', deltaPositive: true, sparkBars: [30, 36, 40, 48, 52, 60, 64, 70, 76, 82, 90, 96] },
      { id: 'h4', label: 'Offer Acceptance', value: '91.4%', delta: '+2.6 pts', deltaPositive: true, sparkBars: [60, 64, 68, 71, 74, 77, 80, 83, 86, 88, 90, 94] },
    ],
    mainChartTitle: 'Net hiring outpaced attrition every month',
    mainChartSub: 'Monthly new hires vs departures',
    mainPrimaryLabel: 'New Hires',
    mainSecondaryLabel: 'Attrition',
    mainChartSeries: [
      { label: 'Jan', primary: 24, secondary: 9 },
      { label: 'Feb', primary: 26, secondary: 8 },
      { label: 'Mar', primary: 29, secondary: 10 },
      { label: 'Apr', primary: 28, secondary: 7 },
      { label: 'May', primary: 31, secondary: 8 },
      { label: 'Jun', primary: 35, secondary: 9 },
      { label: 'Jul', primary: 32, secondary: 7 },
      { label: 'Aug', primary: 36, secondary: 8 },
      { label: 'Sep', primary: 34, secondary: 6 },
      { label: 'Oct', primary: 38, secondary: 7 },
      { label: 'Nov', primary: 42, secondary: 6 },
      { label: 'Dec', primary: 40, secondary: 5 },
    ],
    barChartTitle: 'Engineering accounts for largest hiring cohort',
    barChartSub: 'Active staff by department',
    barItems: [
      { time: 'Eng', orders: 460, highlight: true },
      { time: 'Sales', orders: 290 },
      { time: 'Ops', orders: 240 },
      { time: 'Product', orders: 148 },
      { time: 'People', orders: 110 },
    ],
    rankedTitle: 'Product and Data teams achieved highest retention',
    rankedSub: 'Department size & annual headcount growth',
    rankedRows: [
      { rank: 1, channel: 'Engineering', revenue: 460, revenueLabel: '460 staff', growth: '+12.4%', positive: true, progressPct: 92 },
      { rank: 2, channel: 'Sales & CS', revenue: 290, revenueLabel: '290 staff', growth: '+7.8%', positive: true, progressPct: 64 },
      { rank: 3, channel: 'Operations', revenue: 240, revenueLabel: '240 staff', growth: '+4.1%', positive: true, progressPct: 52 },
      { rank: 4, channel: 'Product & Design', revenue: 148, revenueLabel: '148 staff', growth: '+14.2%', positive: true, progressPct: 36 },
    ],
    donutTitle: 'Workforce distribution',
    donutSub: 'Share of total headcount',
    donutCenterValue: '1,248',
    donutCenterLabel: 'Employees',
    donutSlices: [
      { label: 'Eng', pct: 37 },
      { label: 'Sales', pct: 23 },
      { label: 'Ops', pct: 19 },
      { label: 'Product', pct: 21 },
    ],
  },
  marketing: {
    mode: 'marketing',
    eyebrow: 'ACQUISITION & CAMPAIGN ATTRIBUTION',
    title: 'Campaign Performance & Funnel',
    updatedLabel: 'Last 30 Days · Live Attribution',
    kpis: [
      { id: 'm1', label: 'Attributed Leads', value: '18.4K', delta: '+16.2%', deltaPositive: true, sparkBars: [28, 32, 38, 43, 49, 55, 62, 69, 77, 84, 91, 100] },
      { id: 'm2', label: 'Blended CTR', value: '4.6%', delta: '+0.8 pts', deltaPositive: true, sparkBars: [35, 38, 42, 46, 51, 56, 61, 66, 72, 78, 84, 92] },
      { id: 'm3', label: 'Funnel Conversion', value: '6.2%', delta: '+1.1 pts', deltaPositive: true, sparkBars: [30, 34, 37, 42, 46, 50, 56, 61, 68, 74, 81, 89] },
      { id: 'm4', label: 'Organic Traffic', value: '242K', delta: '+21.4%', deltaPositive: true, sparkBars: [25, 31, 37, 44, 50, 58, 65, 72, 79, 86, 93, 100] },
    ],
    mainChartTitle: 'Organic search & paid social lifted weekly sessions',
    mainChartSub: 'Weekly qualified visits vs conversions (K)',
    mainPrimaryLabel: 'Qualified Visits',
    mainSecondaryLabel: 'Leads',
    mainChartSeries: [
      { label: 'W1', primary: 42, secondary: 14 },
      { label: 'W2', primary: 48, secondary: 17 },
      { label: 'W3', primary: 51, secondary: 19 },
      { label: 'W4', primary: 58, secondary: 23 },
      { label: 'W5', primary: 62, secondary: 26 },
      { label: 'W6', primary: 69, secondary: 29 },
      { label: 'W7', primary: 74, secondary: 32 },
      { label: 'W8', primary: 81, secondary: 36 },
    ],
    barChartTitle: 'Paid Search delivers highest CTR',
    barChartSub: 'Campaign engagement index by channel',
    barItems: [
      { time: 'Search', orders: 890, highlight: true },
      { time: 'Organic', orders: 760 },
      { time: 'Social', orders: 620 },
      { time: 'Email', orders: 510 },
      { time: 'Partner', orders: 340 },
    ],
    rankedTitle: 'Search and Email generated highest ROAS',
    rankedSub: 'Campaign qualified pipeline & conversion lift',
    rankedRows: [
      { rank: 1, channel: 'Organic SEO', revenue: 7200, revenueLabel: '7.2K leads', growth: '+22.1%', positive: true, progressPct: 90 },
      { rank: 2, channel: 'Paid Search', revenue: 5400, revenueLabel: '5.4K leads', growth: '+14.8%', positive: true, progressPct: 72 },
      { rank: 3, channel: 'Lifecycle Email', revenue: 3600, revenueLabel: '3.6K leads', growth: '+9.5%', positive: true, progressPct: 50 },
      { rank: 4, channel: 'Paid Social', revenue: 2200, revenueLabel: '2.2K leads', growth: '-2.3%', positive: false, progressPct: 32 },
    ],
    donutTitle: 'Traffic source mix',
    donutSub: 'Share of total acquisition',
    donutCenterValue: '242K',
    donutCenterLabel: 'Visits',
    donutSlices: [
      { label: 'Organic', pct: 39 },
      { label: 'Search', pct: 29 },
      { label: 'Email', pct: 19 },
      { label: 'Social', pct: 13 },
    ],
  },
};
