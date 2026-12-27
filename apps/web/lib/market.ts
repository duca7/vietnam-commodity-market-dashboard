import type {CommoditySlug,Envelope,Listing,PriceFields,Quote,Series,Unit} from '@pulse/contracts';
export const names:Record<CommoditySlug,string>={coffee:'Cà phê',pepper:'Hồ tiêu',durian:'Sầu riêng',gold:'Vàng'};
export const slugs=Object.keys(names) as CommoditySlug[];
export const labels={current:'Giá hôm nay',last_available:'Giá gần nhất',historical:'Giá lịch sử',unavailable:'Chưa có dữ liệu'};
export const fieldName:Record<keyof PriceFields,string>={price:'Giá công bố',priceMin:'Giá thấp',priceMax:'Giá cao',buyPrice:'Mua vào',sellPrice:'Bán ra'};
export const fields=(s:Series):(keyof PriceFields)[]=>s.quoteKind==='BID_ASK'?['sellPrice','buyPrice']:s.quoteKind==='RANGE'?['priceMin','priceMax']:['price'];
export const unitName=(u:Unit)=>u==='VND_TAEL'?'đ/lượng':'đ/kg';
export const number=(n:number|null|undefined)=>n==null?'—':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n);
export const percent=(n:number|null|undefined)=>n==null?'—':(n>0?'+':'')+number(n)+'%';
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const shift=(date:string,n:number)=>new Date(new Date(date).getTime()+86400000*n).toISOString().slice(0,10);
export const dateLabel=(date:string)=>date.slice(0,10).split('-').reverse().join('/');
export const timeLabel=(time:string|null)=>time?new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(time)):'—';
export const quality=(q:Quote)=>q.quality==='ESTIMATED'?'Ước tính':q.quality==='REFERENCE'?'Tham chiếu vùng':null;
export function priceText(s:Listing){if(!s.quote)return '—';return s.quoteKind==='RANGE'?number(s.quote.priceMin)+' – '+number(s.quote.priceMax):number(s.quote[fields(s)[0]]);}
export async function api<T>(path:string,signal?:AbortSignal):Promise<T>{
  const base=typeof window==='undefined'?(process.env.API_INTERNAL_URL??'http://127.0.0.1:4000'):'';
  const response=await fetch(base+'/api/'+path,{signal:signal??AbortSignal.timeout(8000),cache:'no-store'});
  if(!response.ok) throw new Error('Không thể tải dữ liệu thị trường.');
  return ((await response.json()) as Envelope<T>).data;
}
