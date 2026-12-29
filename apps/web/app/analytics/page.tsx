import {Motion} from '@/components/motion';
import {PageHeading} from '@/components/page-heading';
import type {History,Insights,Listing} from '@pulse/contracts';import {api,shift,today} from '@/lib/market';import {HistoryPanel} from '@/components/history';import {Regional} from '@/components/regional';import {Movers,Trends} from '@/components/trends';
export const metadata={title:'Phân tích thị trường'};
export default async function Analytics({searchParams}:{searchParams:Promise<{start?:string;end?:string}>}){const params=await searchParams;const date=today(),end=params.end??date,start=params.start??shift(date,-29);
 const valid=/^\d{4}-\d\d-\d\d$/.test(start)&&/^\d{4}-\d\d-\d\d$/.test(end)&&Number.isFinite(Date.parse(start))&&Number.isFinite(Date.parse(end))&&new Date(start).toISOString().slice(0,10)===start&&new Date(end).toISOString().slice(0,10)===end&&start<=end&&end<=date&&shift(start,730)>=end;
 const [insights,history,regional]=await Promise.all([valid?api<Insights>('market/insights?'+new URLSearchParams({startDate:start,endDate:end})):null,api<History[]>('prices/history'),api<Listing[]>('prices/regional')]);
 return <>
   <Motion mode="intro" className="market-section">
     <PageHeading title="Phân tích thị trường"/>
     <form className="custom-range analytics-filter" data-enter>
       <label>Từ ngày <input type="date" name="start" defaultValue={start} max={date} required/></label>
       <label>Đến ngày <input type="date" name="end" defaultValue={end} max={date} required/></label>
       <button className="btn">Xem thống kê</button>
     </form>
     {insights ? <Movers data={insights} date={end}/> : <p role="alert" className="panel message">Khoảng ngày không hợp lệ. Chọn tối đa 731 ngày.</p>}
   </Motion>
   <Motion mode="reveal" className="market-section"><HistoryPanel initial={history} date={date}/></Motion>
   {insights && <Motion mode="reveal" className="market-section"><Trends data={insights}/></Motion>}
   <Motion mode="reveal" className="market-section"><Regional all={regional}/></Motion>
 </>;
}
