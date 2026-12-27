import {z} from 'zod';
import {blanks,day,getJson,marketDate,type Feed,type Observation,type PriceProvider} from './common';
const root='https://api.igoldvn.com/api/v1/public';
const product='sjc-gold-bar-1l-hcm';
const values=z.object({buy:z.number().int().positive().nullable(),sell:z.number().int().positive().nullable(),publishedAt:z.iso.datetime({offset:true})});
const identity=z.object({id:z.literal(product),currency:z.literal('VND'),unit:z.literal('luong'),source:z.literal('sjc'),branch:z.literal('ho-chi-minh')});
const feed=(records:Observation[]):Feed=>({key:product,variant:'sjc-1l',region:'ho-chi-minh',scope:'REGION',publisher:'SJC',market:'retail',unit:'VND_TAEL',quoteKind:'BID_ASK',records});
function record(v:z.infer<typeof values>,date:string,kind:Observation['kind']):Observation {
  return {...blanks,buyPrice:v.buy,sellPrice:v.sell,key:kind==='DAILY'?date:v.publishedAt,date,kind,observedAt:v.publishedAt,quality:'REPORTED',sourceUrl:'https://igoldvn.com/gia-vang-sjc'};
}
export function readGoldLatest(raw:unknown):Feed[]{
  const {data}=z.object({success:z.literal(true),data:z.object({prices:z.array(identity.and(values)),unavailable:z.array(z.string())})}).parse(raw);
  if(data.unavailable.includes(product)||!data.prices.length) throw new Error('NO_CURRENT_QUOTE');
  return [feed(data.prices.map(v=>record(v,marketDate(new Date(v.publishedAt)),'OBSERVATION')))];
}
export function readGoldHistory(raw:unknown,today=marketDate()):Feed[]{
  const {data}=z.object({success:z.literal(true),data:z.object({product:identity,interval:z.literal('1d'),points:z.array(values.extend({date:day}))})}).parse(raw);
  return [feed(data.points.filter(v=>v.date<today).map(v=>record(v,v.date,'DAILY')))];
}
export class GoldPriceProvider implements PriceProvider {
  slug='igold'; commodity='gold' as const; enabled=true; detail='Vàng miếng SJC 1 lượng · TP.HCM';
  async fetchLatest(){return readGoldLatest(await getJson(root+'/prices/latest',{products:product}));}
  async fetchHistory(initial:boolean){return readGoldHistory(await getJson(root+'/prices/history',{product,range:initial?'365d':'7d'}));}
}
