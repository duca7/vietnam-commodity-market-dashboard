import {z} from 'zod';
import {blanks,day,getJson,marketDate,type Feed,type PriceProvider} from './common';

const dlplRoot='https://api.dulieuphapluat.vn/v1/commodity-prices';
const selection=z.object({commodity:z.enum(['coffee','pepper']),product:z.string().min(1),region:z.string().min(1),regionSlug:z.string().min(1),regionName:z.string().min(1),sourceUrl:z.url({protocol:/^https$/})});
export const selectedSeries=z.array(selection).max(6);
type Selection=z.infer<typeof selection>;
const row=z.object({id:z.union([z.string(),z.number()]),commodity:z.string(),region_name:z.string(),price:z.number().positive(),unit:z.string(),price_date:day});
const list=z.object({success:z.literal(true),data:z.array(row)});
const detail=row.extend({region:z.string(),source:z.string().min(1),quoted_at:z.iso.datetime({offset:true}).nullish()});
export function normalizeDlpl(value:z.infer<typeof detail>,scope:Selection):Feed {
  if(value.commodity!==scope.product||value.region!==scope.region||value.region_name!==scope.regionName||!['vnd/kg','vnđ/kg','đ/kg','đồng/kg'].includes(value.unit.trim().toLowerCase())) throw new Error('UNMAPPED_SERIES');
  return {key:JSON.stringify([scope.product,scope.region,value.source,value.unit]),variant:'unspecified',region:scope.regionSlug,regionName:scope.regionName,scope:'REGION',publisher:value.source,market:'unspecified',unit:'VND_KG',quoteKind:'POINT',records:[{...blanks,price:value.price,kind:'OBSERVATION',key:String(value.id),date:value.price_date,observedAt:value.quoted_at??null,quality:'REPORTED',sourceUrl:scope.sourceUrl}]};
}
abstract class DlplProvider implements PriceProvider {
  slug='dlpl';
  abstract commodity:'coffee'|'pepper';
  private scopes:Selection[];
  constructor(){this.scopes=selectedSeries.parse(JSON.parse(process.env.DLPL_SERIES_JSON||'[]'));}
  get enabled(){return !!process.env.DLPL_API_KEY && process.env.DLPL_USAGE_APPROVED==='true' && this.scopes.some(s=>s.commodity===this.commodity);}
  get detail(){return this.enabled?'Theo phạm vi dữ liệu đã cấu hình':'Chờ key, xác minh chuỗi và quyền lưu / hiển thị';}
  async fetchLatest(){
    const result:Feed[]=[];
    for(const scope of this.scopes.filter(s=>s.commodity===this.commodity)){
      const key=process.env.DLPL_API_KEY;
      const response=list.parse(await getJson(dlplRoot,{commodity:scope.product,region:scope.region,date:marketDate(),per_page:2},key,6100));
      for(const item of response.data){
        const data=z.object({success:z.literal(true),data:detail}).parse(await getJson(dlplRoot+'/'+encodeURIComponent(String(item.id)),{},key,6100));
        result.push(normalizeDlpl(data.data,scope));
      }
    }
    return result;
  }
}
export class CoffeePriceProvider extends DlplProvider {commodity='coffee' as const;}
export class PepperPriceProvider extends DlplProvider {commodity='pepper' as const;}

// A credentialed sample is required before mapping the undocumented response fields.
export class NongsanProvider implements PriceProvider {
  slug='nongsan360'; enabled=false; detail='Chờ xác minh phản hồi và quyền lưu lịch sử';
  constructor(public commodity:'coffee'|'pepper'|'durian'){}
  async fetchLatest():Promise<Feed[]>{throw new Error('PROVIDER_PENDING_VERIFICATION');}
}
export class DurianPriceProvider extends NongsanProvider {constructor(){super('durian');}}
