import {Injectable, Logger, OnApplicationBootstrap} from '@nestjs/common';
import {Cron} from '@nestjs/schedule';
import {Prisma} from '@pulse/db';
import {Db} from './db';
import {BopProvider} from './providers/bop';
import {AgroMarketProvider} from './providers/agromarket';
import {GoldPriceProvider} from './providers/gold';
import {CoffeePriceProvider,PepperPriceProvider} from './providers/agriculture';
import {NongsanProvider} from './providers/nongsan';
import {blanks,validateRecord,type PriceProvider,type Feed} from './providers/common';

export const publicCropCron = process.env.PUBLIC_CROP_CRON || '30 15 * * *';

@Injectable()
export class Sync implements OnApplicationBootstrap {
  readonly providers:PriceProvider[]=[new GoldPriceProvider(),new BopProvider('coffee'),new BopProvider('pepper'),new AgroMarketProvider(),new CoffeePriceProvider(),new PepperPriceProvider(),new NongsanProvider('durian'),new NongsanProvider('coffee'),new NongsanProvider('pepper')];
  private readonly logger=new Logger(Sync.name);
  constructor(private readonly db:Db){}
  async onApplicationBootstrap(){
    if(process.env.SYNC_ON_START==='true' && process.env.SYNC_ENABLED!=='false'){
      void Promise.all([this.run('igold'), this.syncPublicCrops()]).catch(()=>this.logger.error('STARTUP_SYNC_FAILED'));
    }
  }
  private async syncPublicCrops(){
    await Promise.all([this.run('bop'), this.run('agromarket')]);
  }
  @Cron(publicCropCron,{timeZone:'Asia/Ho_Chi_Minh',waitForCompletion:true})
  async scheduledPublicCrops(){if(process.env.SYNC_ENABLED!=='false') await this.syncPublicCrops();}
  @Cron(process.env.DLPL_CRON || '15 15 * * *',{timeZone:'Asia/Ho_Chi_Minh',waitForCompletion:true})
  async scheduledAgriculture(){if(process.env.SYNC_ENABLED!=='false') await Promise.all([this.run('dlpl'), this.run('nongsan360')]);}
  @Cron(process.env.SYNC_CRON || '5 * * * *',{timeZone:'Asia/Ho_Chi_Minh',waitForCompletion:true})
  async scheduled(){if(process.env.SYNC_ENABLED!=='false') await this.run('igold');}
  async run(slug?:string){
    const results=[];
    for(const adapter of this.providers.filter(p=>p.enabled && (!slug || p.slug===slug))) results.push(await this.collect(adapter));
    return results;
  }
  private async collect(adapter:PriceProvider){
    const provider=await this.db.dataProvider.findUniqueOrThrow({where:{slug:adapter.slug}});
    if(!provider.isActive)return {provider:adapter.slug,status:'DISABLED'};
    const commodity=await this.db.commodity.findUniqueOrThrow({where:{slug:adapter.commodity}});
    const context={providerId:provider.id,commodityId:commodity.id};
    const startedAt=new Date();
    const counts={fetched:0,inserted:0,updated:0,rejected:0};
    try{
      const status=await this.db.$transaction(async tx=>{
        const [lock]=await tx.$queryRaw<{locked:boolean}[]>`SELECT pg_try_advisory_xact_lock(79031, ${provider.id}::int) AS locked`;
        if(!lock.locked) return 'SKIPPED';
        const prior=await tx.dataSyncLog.findFirst({where:{...context,status:'SUCCESS'},orderBy:{completedAt:'desc'}});
        const latest=await adapter.fetchLatest();
        if(!latest.some(feed=>feed.records.length)) throw new Error('NO_CURRENT_QUOTE');
        const history=adapter.fetchHistory?await adapter.fetchHistory(!prior?.completedAt || startedAt.getTime()-prior.completedAt.getTime()>6*86400000):[];
        const log=await tx.dataSyncLog.create({data:{...context,status:'RUNNING',startedAt}});
        const fetchedAt=new Date();
        for(const feed of [...latest,...history]){
          const series=await this.series(tx,provider.id,commodity.id,feed);
          for(const row of feed.records){
            counts.fetched++;
            try{validateRecord(feed.quoteKind,row);}catch{counts.rejected++;throw new Error('INVALID_PRICE');}
            const identity={seriesId:series.id,recordKind:row.kind,observationKey:row.key};
            const where={seriesId_recordKind_observationKey:identity};
            const prev=await tx.priceQuote.findUnique({where});
            const fields=Object.keys(blanks) as (keyof typeof blanks)[];
            const amounts=Object.fromEntries(fields.map(k=>[k,row[k]]));
            const marketDate=new Date(row.date);
            const observedAt=row.observedAt?new Date(row.observedAt):null;
            if(prev && fields.every(k=>(prev[k]?.toNumber()??null)===row[k]) && prev.quality===row.quality && prev.sourceUrl===row.sourceUrl && prev.marketDate.getTime()===marketDate.getTime() && prev.observedAt?.getTime()===observedAt?.getTime()) continue;
            const data={...amounts,marketDate,observedAt,fetchedAt,quality:row.quality,sourceUrl:row.sourceUrl,syncLogId:log.id};
            if(prev){await tx.priceQuote.update({where,data});counts.updated++;}
            else {await tx.priceQuote.create({data:{...identity,...data,quoteKind:feed.quoteKind}});counts.inserted++;}
          }
        }
        await tx.dataSyncLog.update({where:{id:log.id},data:{...counts,status:'SUCCESS',completedAt:new Date()}});
        return 'SUCCESS';
      },{timeout:180000,maxWait:10000});
      this.logger.log({provider:adapter.slug,commodity:adapter.commodity,status,...counts});
      return {provider:adapter.slug,status,...counts};
    }catch(error){
      const message=error instanceof Error?error.message:'';
      const errorCode=/^(PROVIDER_(HTTP_\d{3}|NETWORK)|NO_CURRENT_QUOTE|INVALID_PRICE|UNMAPPED_SERIES)$/.test(message)?message:'SYNC_FAILED';
      await this.db.dataSyncLog.create({data:{...context,startedAt,completedAt:new Date(),status:'FAILED',fetched:counts.fetched,rejected:counts.rejected,errorCode}});
      this.logger.warn({provider:adapter.slug,commodity:adapter.commodity,errorCode});
      return {provider:adapter.slug,status:'FAILED',errorCode};
    }
  }
  private async series(tx:Prisma.TransactionClient,providerId:number,commodityId:number,feed:Feed){
    const variant=await tx.commodityVariant.findUniqueOrThrow({where:{commodityId_slug:{commodityId,slug:feed.variant}}});
    const region=feed.region?await tx.region.findUniqueOrThrow({where:{slug:feed.region}}):null;
    return tx.priceSeries.upsert({where:{providerId_seriesKey:{providerId,seriesKey:feed.key}},update:{},create:{providerId,seriesKey:feed.key,variantId:variant.id,regionId:region?.id,geographicScope:feed.scope,publisher:feed.publisher,marketType:feed.market,unit:feed.unit,quoteKind:feed.quoteKind}});
  }
}
