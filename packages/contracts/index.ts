export type CommoditySlug = 'coffee'|'pepper'|'durian'|'gold';
export type Unit = 'VND_KG'|'VND_TAEL';
export type PriceKind = 'POINT'|'RANGE'|'BID_ASK';
export type Quality = 'REPORTED'|'REFERENCE'|'ESTIMATED';
export type Availability = 'current'|'last_available'|'historical'|'unavailable';
export type PriceFields = {price:number|null;priceMin:number|null;priceMax:number|null;buyPrice:number|null;sellPrice:number|null};
export interface Quote extends PriceFields {
  date:string; observedAt:string|null; fetchedAt:string; sourceUrl:string; quality:Quality; kind:'OBSERVATION'|'DAILY';
}
export interface Series {
  id:number; commodity:CommoditySlug; variety:string; variantName:string; grade:string|null; region:string|null; regionName:string;
  provider:string; providerName:string; attribution:string; publisher:string; unit:Unit; quoteKind:PriceKind; marketType:string;
}
export interface Change { amount:number; percent:number; previousDate:string; }
export interface Listing extends Series {
  quote:Quote|null; state:Availability; changes:Partial<Record<keyof PriceFields,Change>>; spark:{date:string;value:number|null}[];
}
export interface Commodity {slug:CommoditySlug;name:string;category:string;defaultUnit:Unit;variants:{slug:string;name:string;grade:string|null}[]}
export interface Overview { commodity:Commodity; listing:Listing|null; }
export interface History { series:Series; points:Quote[]; }
export interface ProviderStatus {slug:string;name:string;docsUrl:string;termsUrl:string;attribution:string;enabled:boolean;detail:string;schedule:string|null;lastSuccess:string|null;lastRun:string|null;status:string;errorCode:string|null;}
export interface Insight {series:Series; low:number|null;high:number|null;trend7:number|null;trend30:number|null;dailyPercent:number|null; date:string|null; field:keyof PriceFields}
export interface Insights {series:Insight[];best:Insight|null;increase:Insight|null;decrease:Insight|null}
export interface Envelope<T> {data:T; meta?:{total:number;page:number;limit:number}}

export type OutlookStatus = 'insufficient' | 'stale' | 'not_evaluated' | 'unvalidated' | 'up' | 'down' | 'unclear';
export interface Outlook {
  seriesId: number;
  field: keyof PriceFields;
  asOf: string;
  baseDate: string | null;
  targetDate: string | null;
  status: OutlookStatus;
  reason: string;
  observedDays: number;
  recentDays: number;
  testPeriods: number;
  modelMae: number | null;
  baselineMae: number | null;
  interval: { low: number; high: number } | null;
}
