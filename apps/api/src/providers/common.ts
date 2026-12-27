import axios from 'axios';
import {z} from 'zod';
import type {CommoditySlug,PriceFields,PriceKind,Quality,Unit} from '@pulse/contracts';
export const day = z.iso.date();
export function marketDate(date=new Date()) { return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(date); }
export const blanks:PriceFields={price:null,priceMin:null,priceMax:null,buyPrice:null,sellPrice:null};
export interface Observation extends PriceFields {kind:'OBSERVATION'|'DAILY';key:string;date:string;observedAt:string|null;quality:Quality;sourceUrl:string;}
export interface Feed {
  key:string;variant:string;region:string|null;regionName?:string;scope:string;publisher:string;market:string;unit:Unit;quoteKind:PriceKind;records:Observation[];
}
export interface PriceProvider {
  slug:string; commodity:CommoditySlug; enabled:boolean; detail:string; fetchLatest():Promise<Feed[]>; fetchHistory?(initial:boolean):Promise<Feed[]>;
}
const validPrice=z.number().positive().max(Number.MAX_SAFE_INTEGER / 100).multipleOf(0.01).nullable();
export function validateRecord(kind:PriceKind, row:Observation) {
  day.parse(row.date);
  if(row.observedAt) z.iso.datetime({offset:true}).parse(row.observedAt);
  if (!row.key || row.date>marketDate()) throw new Error('INVALID_OBSERVATION');
  const {price,priceMin,priceMax,buyPrice,sellPrice}=row;
  Object.keys(blanks).forEach(k=>validPrice.parse(row[k as keyof PriceFields]));
  const valid=kind==='POINT' ? price!==null && [priceMin,priceMax,buyPrice,sellPrice].every(v=>v===null)
    : kind==='RANGE' ? priceMin!==null && priceMax!==null && priceMin<=priceMax && [price,buyPrice,sellPrice].every(v=>v===null)
    : (buyPrice!==null || sellPrice!==null) && [price,priceMin,priceMax].every(v=>v===null);
  if(!valid) throw new Error('INVALID_PRICE');
}
export const delay=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
const nextRequest=new Map<string,number>();
export async function getJson(url:string, params:Record<string,string|number>, key?:string, spacing=2100):Promise<unknown>{
  const host=new URL(url).host;
  for(let attempt=0;;attempt++){
    const slot=Math.max(Date.now(),nextRequest.get(host)??0);
    nextRequest.set(host,slot+spacing);
    if(slot>Date.now()) await delay(slot-Date.now());
    try {
      const res=await axios.get<unknown>(url,{params,headers:key?{Authorization:'Bearer '+key}:undefined,timeout:10000,maxRedirects:0,maxContentLength:4_000_000});
      return res.data;
    } catch(error){
      const status=axios.isAxiosError(error)?error.response?.status:undefined;
      const header=axios.isAxiosError(error)?error.response?.headers['retry-after']:undefined;
      const retryAfter=header?(Number.isFinite(Number(header))?Number(header)*1000:Date.parse(header)-Date.now()):0;
      const wait=Math.max(1000*2**attempt,retryAfter||0);
      if(status===429) nextRequest.set(host,Math.max(nextRequest.get(host)??0,Date.now()+wait));
      if(attempt>=2 || (status && status!==429 && status<500) || wait>15000) throw new Error(status?'PROVIDER_HTTP_'+status:'PROVIDER_NETWORK');
      await delay(wait);
    }
  }
}
