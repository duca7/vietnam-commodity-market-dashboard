import {BadRequestException,Injectable,NotFoundException} from '@nestjs/common';
import {Type} from 'class-transformer';
import {IsIn,IsInt,IsOptional,IsString,Matches,Max,Min,MaxLength} from 'class-validator';
import {ApiPropertyOptional} from '@nestjs/swagger';
import {Prisma,type PriceQuote} from '@pulse/db';
import type {Availability,Change,Commodity,CommoditySlug,History,Insight,Insights,Listing,Overview,PriceFields,ProviderStatus,Quote,Series} from '@pulse/contracts';
import {Db} from './db';
import {evaluateOutlook} from './outlook';
import {Sync,publicCropCron} from './sync';
import {blanks,day,marketDate} from './providers/common';

export class Filters {
  @ApiPropertyOptional() @IsOptional() @IsIn(['coffee','pepper','durian','gold']) commodity?:CommoditySlug;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) variety?:string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) grade?:string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) region?:string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) provider?:string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) marketType?:string;
  @ApiPropertyOptional() @IsOptional() @Type(()=>Number) @IsInt() @Min(1) seriesId?:number;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) startDate?:string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) endDate?:string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['day','week','month']) interval?:'day'|'week'|'month';
  @ApiPropertyOptional() @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(10000) page?:number;
  @ApiPropertyOptional() @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit?:number;
  @ApiPropertyOptional() @IsOptional() @IsIn(['region','latest','price']) sort?:'region'|'latest'|'price';
  @ApiPropertyOptional() @IsOptional() @IsIn(['asc','desc']) order?:'asc'|'desc';
}
export const offsetDay=(d:string,n:number)=>new Date(new Date(d).getTime()+n*86400000).toISOString().slice(0,10);
function range(q:Filters,days=30){
  const end=q.endDate??marketDate(),start=q.startDate??offsetDay(day.safeParse(end).success?end:marketDate(),1-days);
  if(!day.safeParse(start).success||!day.safeParse(end).success||end<start||offsetDay(start,730)<end) throw new BadRequestException('Khoảng ngày không hợp lệ (tối đa 731 ngày).');
  return {start,end};
}
function pack(row:PriceQuote):Quote{
  return {price:row.price?.toNumber()??null,priceMin:row.priceMin?.toNumber()??null,priceMax:row.priceMax?.toNumber()??null,buyPrice:row.buyPrice?.toNumber()??null,sellPrice:row.sellPrice?.toNumber()??null,date:row.marketDate.toISOString().slice(0,10),quality:row.quality,observedAt:row.observedAt?.toISOString()??null,fetchedAt:row.fetchedAt.toISOString(),sourceUrl:row.sourceUrl,kind:row.recordKind};
}
export function daily(points:Quote[]){
  const days=new Map<string,Quote>();
  for(const point of points){
    const prev=days.get(point.date);
    if(!prev || (point.kind==='DAILY'&&prev.kind!=='DAILY') || (point.kind===prev.kind && (point.observedAt??'')>=(prev.observedAt??''))) days.set(point.date,point);
  }
  return Array.from(days.values()).sort((a,b)=>a.date.localeCompare(b.date));
}
export const mainField=(s:Series):keyof PriceFields=>s.quoteKind==='BID_ASK'?'sellPrice':s.quoteKind==='RANGE'?'priceMin':'price';
export function changes(a:Quote|null,b:Quote|null){
  const result:Partial<Record<keyof PriceFields,Change>>={};
  if(!a||!b||a.date===b.date||a.quality!=='REPORTED'||b.quality!=='REPORTED') return result;
  for(const k of Object.keys(blanks) as (keyof PriceFields)[]){
    const current=a[k],before=b[k];
    if(current!==null && before!==null && before>0) result[k]={amount:current-before,percent:(current-before)*100/before,previousDate:b.date};
  }
  return result;
}
export function availability(quote:Quote|null,healthy:boolean,today=marketDate()):Availability{
  if(!quote) return 'unavailable';
  if(quote.kind==='DAILY') return 'historical';
  return healthy && quote.date===today && quote.quality==='REPORTED'?'current':'last_available';
}
const relations={provider:true,variant:{include:{commodity:true}},region:true} as const;
type Joined=Prisma.PriceSeriesGetPayload<{include:typeof relations}>;
function series(s:Joined):Series{
  return {id:s.id,commodity:s.variant.commodity.slug as CommoditySlug,variety:s.variant.slug,variantName:s.variant.name,grade:s.variant.grade,region:s.region?.slug??null,regionName:s.region?.name??(s.geographicScope==='NATIONAL'?'Toàn quốc':'Chưa rõ địa bàn'),provider:s.provider.slug,providerName:s.provider.name,attribution:s.provider.slug==='bop'?s.provider.attribution+' · '+s.publisher:s.provider.attribution,publisher:s.publisher,unit:s.unit,quoteKind:s.quoteKind,marketType:s.marketType};
}
function paged<T>(data:T[],q:Filters){
  const page=q.page??1,limit=q.limit??50;
  return {data:data.slice((page-1)*limit,page*limit),meta:{page,limit,total:data.length}};
}
@Injectable()
export class Market {
  constructor(private readonly db:Db,private readonly sync:Sync){}
  async commodities():Promise<Commodity[]>{
    return (await this.db.commodity.findMany({where:{isActive:true},include:{variants:true},orderBy:{id:'asc'}})).map(c=>({slug:c.slug as CommoditySlug,name:c.name,category:c.category,defaultUnit:c.defaultUnit,variants:c.variants.map(({slug,name,grade})=>({slug,name,grade}))}));
  }
  async commodity(slug:string){const c=(await this.commodities()).find(c=>c.slug===slug);if(!c) throw new NotFoundException();return c;}
  private series(q:Filters){
    return this.db.priceSeries.findMany({include:relations,where:{id:q.seriesId,variant:{slug:q.variety,grade:q.grade,commodity:{slug:q.commodity,isActive:true}},region:q.region?{slug:q.region}:undefined,provider:{slug:q.provider},marketType:q.marketType},orderBy:{id:'asc'}});
  }
  async latest(q:Filters,regionalOnly=false){
    return paged(await this.listings(q, regionalOnly), q);
  }
  private async listings(q:Filters, regionalOnly=false, preferReported=false){
    const {start,end}=range(q);const rows=(await this.series(q)).filter(s=>!regionalOnly||s.geographicScope==='REGION');
    const listings=await Promise.all(rows.map(async s=>{
      const dates={lte:new Date(end),gte:q.startDate?new Date(start):undefined};
      const base={seriesId:s.id,marketDate:dates};
      const orderBy:Prisma.PriceQuoteOrderByWithRelationInput[]=[{marketDate:'desc'},{observedAt:{sort:'desc',nulls:'last'}},{id:'desc'}];
      const direct = preferReported ? await this.db.priceQuote.findFirst({
        where:{...base,quality:'REPORTED',recordKind:'OBSERVATION',[mainField(series(s))]:{not:null}},orderBy
      }) : null;
      const latest=direct??(await this.db.priceQuote.findFirst({where:{...base,recordKind:'OBSERVATION'},orderBy}))??await this.db.priceQuote.findFirst({where:base,orderBy});
      const view=series(s);
      const quote=latest?pack(latest):null;
      const [prior,recent,log]=await Promise.all([
        latest?this.db.priceQuote.findFirst({where:{seriesId:s.id,marketDate:{lt:latest.marketDate}},orderBy:[{marketDate:'desc'},{recordKind:'desc'},...orderBy.slice(1)]}):null,
        this.db.priceQuote.findMany({where:{seriesId:s.id,marketDate:{gte:new Date(offsetDay(end,-6)),lte:new Date(end)}},orderBy:{id:'asc'}}),
        this.db.dataSyncLog.findFirst({where:{providerId:s.providerId,commodityId:s.variant.commodityId},orderBy:{startedAt:'desc'}})
      ]);
      const points=daily(recent.map(pack));const field=mainField(view);
      const spark=Array.from({length:7},(_,i)=>{const date=offsetDay(end,i-6);return {date,value:points.find(p=>p.date===date)?.[field]??null};});
      const healthy=log?.status==='SUCCESS' && !!log.completedAt && Date.now()-log.completedAt.getTime()<Number(process.env.STALE_AFTER_HOURS??26)*3600000;
      return {...view,quote,state:quote && q.endDate && q.endDate<marketDate()?'historical':availability(quote,healthy),changes:changes(quote,prior?pack(prior):null),spark} satisfies Listing;
    }));
    const dir=q.order==='asc'?1:-1;
    listings.sort((a,b)=>{
      if(q.sort==='region') return (q.order==='desc'?-1:1)*a.regionName.localeCompare(b.regionName,'vi');
      if(q.sort==='price'){
        const unit=a.unit.localeCompare(b.unit);if(unit)return unit;
        const left=a.quote?.[mainField(a)],right=b.quote?.[mainField(b)];
        if(left==null)return right==null?0:1;if(right==null)return -1;return dir*(left-right);
      }
      return dir*(a.quote?.date??'').localeCompare(b.quote?.date??'') || a.id-b.id;
    });
    return listings;
  }
  async history(q:Filters){
    const {start,end}=range(q);
    const selected=paged(await this.series(q),q);
    const data:History[]=await Promise.all(selected.data.map(async s=>{
      const quotes=await this.db.priceQuote.findMany({where:{seriesId:s.id,marketDate:{gte:new Date(start),lte:new Date(end)}},orderBy:{id:'asc'}});
      let points=daily(quotes.map(pack));
      if(q.interval && q.interval!=='day'){
        const buckets=new Map<string,Quote>();
        for(const p of points){const key=q.interval==='month'?p.date.slice(0,7):offsetDay(p.date,-((new Date(p.date).getUTCDay()+6)%7));buckets.set(key,p);}
        points=Array.from(buckets.values());
      }
      return {series:series(s),points};
    }));
    return {data,meta:selected.meta};
  }
  async overview(q:Filters):Promise<Overview[]>{
    const [commodities, listings] = await Promise.all([this.commodities(), this.listings(q,false,true)]);
    const days = await this.db.priceQuote.groupBy({
      by:['seriesId','marketDate'], where:{seriesId:{in:listings.map(s=>s.id)},quality:'REPORTED',marketDate:{lte:new Date(q.endDate??marketDate())}},
    });
    const coverage = new Map<number,number>();
    for(const row of days) coverage.set(row.seriesId,(coverage.get(row.seriesId)??0)+1);
    const direct = (s:Listing) => Number(s.quote?.kind==='OBSERVATION' && s.quote.quality==='REPORTED' && s.quote[mainField(s)]!==null);
    listings.sort((a,b)=>direct(b)-direct(a) || (b.quote?.date??'').localeCompare(a.quote?.date??'') ||
      (coverage.get(b.id)??0)-(coverage.get(a.id)??0) || a.id-b.id);
    return commodities.filter(c=>!q.commodity||c.slug===q.commodity).map(commodity=>({
      commodity,listing:listings.find(s=>s.commodity===commodity.slug)??null
    }));
  }
  async outlook(seriesId:number){
    const [row] = await this.series({seriesId});
    if(!row) throw new NotFoundException('Không tìm thấy chuỗi giá.');
    const view=series(row),field=mainField(view),asOf=marketDate();
    const quotes=await this.db.priceQuote.findMany({where:{seriesId,quality:'REPORTED',
      marketDate:{lte:new Date(asOf)},[field]:{not:null}},orderBy:{id:'asc'}});
    const points=daily(quotes.map(pack)).map(p=>({date:p.date,value:p[field]!}));
    const pilot=view.provider==='igold' && view.commodity==='gold' && view.variety==='sjc-1l' &&
      view.region==='ho-chi-minh' && field==='sellPrice';
    return evaluateOutlook(seriesId,field,points,asOf,pilot);
  }
  async insights(q:Filters):Promise<Insights>{
    const {start,end}=range(q);const [hist,overview]=await Promise.all([this.history({...q,startDate:[start,offsetDay(end,-29)].sort()[0],endDate:end,interval:'day'}),this.overview(q)]);
    const items:Insight[]=hist.data.map(({series,points})=>{
      const field=mainField(series);const usable=points.filter(p=>p.quality==='REPORTED'&&p[field]!==null);
      const window=usable.filter(p=>p.date>=start);const values=window.map(p=>p[field]!);
      const trend=(days:number)=>{const p=usable.filter(p=>p.date>=offsetDay(end,1-days));return p.length>1?changes(p.at(-1)!,p[0])[field]?.percent??null:null;};
      const listing=overview.find(o=>o.listing?.id===series.id)?.listing;
      return {series,field,low:values.length?Math.min(...values):null,high:values.length?Math.max(...values):null,trend7:trend(7),trend30:trend(30),dailyPercent:listing?.quote?.date===end && (end!==marketDate()||listing.state==='current')?listing.changes[field]?.percent??null:null,date:listing?.quote?.date??null};
    });
    const ranked=items.filter(i=>i.dailyPercent!==null).sort((a,b)=>b.dailyPercent!-a.dailyPercent!);
    return {series:items,best:ranked[0]??null,increase:ranked.find(i=>i.dailyPercent!>0)??null,decrease:[...ranked].reverse().find(i=>i.dailyPercent!<0)??null};
  }
  async status():Promise<ProviderStatus[]>{
    const providers=await this.db.dataProvider.findMany({orderBy:{id:'asc'}});
    return Promise.all(providers.map(async p=>{
      const [last,success]=await Promise.all([this.db.dataSyncLog.findFirst({where:{providerId:p.id},orderBy:{startedAt:'desc'}}),this.db.dataSyncLog.findFirst({where:{providerId:p.id,status:'SUCCESS'},orderBy:{completedAt:'desc'}})]);
      const adapters=this.sync.providers.filter(a=>a.slug===p.slug),enabled=p.isActive && adapters.some(a=>a.enabled);
      const schedules:Record<string,string>={igold:process.env.SYNC_CRON??'5 * * * *',dlpl:process.env.DLPL_CRON??'15 15 * * *',nongsan360:process.env.DLPL_CRON??'15 15 * * *',bop:publicCropCron,agromarket:publicCropCron};
      return {slug:p.slug,name:p.name,docsUrl:p.docsUrl,termsUrl:p.termsUrl,attribution:p.attribution,enabled,schedule:schedules[p.slug]??null,detail:(adapters.find(a=>a.enabled)??adapters[0])?.detail??'Chưa cấu hình nguồn',lastSuccess:success?.completedAt?.toISOString()??null,lastRun:last?.startedAt.toISOString()??null,status:last?.status??'PENDING',errorCode:last?.errorCode??null};
    }));
  }
}
