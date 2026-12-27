'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import {Activity,Sun,Moon,Menu,X} from 'lucide-react';
import {Button} from './ui/button';
const nav=[['/','Tổng quan'],['/commodities','Hàng hóa'],['/analytics','Phân tích'],['/data-sources','Nguồn dữ liệu']];
export function Header({lastSync}:{lastSync:string|null}){
 const path=usePathname(),[light,setLight]=useState(false),[menu,setMenu]=useState(false);
 useEffect(()=>{const v=localStorage.getItem('pulse-theme')==='light';document.documentElement.dataset.theme=v?'light':'dark';setLight(v);},[]);
 function toggle(){document.documentElement.dataset.theme=light?'dark':'light';localStorage.setItem('pulse-theme',light?'dark':'light');setLight(!light);}
 return <header className="mast"><div className="mast-inner"><Link className="wordmark" href="/"><span className="brand-icon"><Activity size={22} strokeWidth={2.7}/></span>Market<span className="brand-light">Pulse</span></Link><nav className={menu?'open':''} aria-label="Điều hướng chính">{nav.map(([href,label])=>{const active=href==='/'?path===href:path.startsWith(href);return <Link key={href} aria-current={active?'page':undefined} className={active?'selected':''} onClick={()=>setMenu(false)} href={href}>{label}</Link>})}</nav><div className="mast-tools"><Link className="timezone" href="/data-sources">{lastSync?'Đồng bộ '+new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(new Date(lastSync)):'Chờ đồng bộ'} · GMT+7</Link><Button variant="icon" onClick={toggle} aria-label="Đổi giao diện sáng tối">{light?<Moon size={17}/>:<Sun size={17}/>}</Button><Button variant="icon" className="menu" aria-expanded={menu} aria-label="Mở điều hướng" onClick={()=>setMenu(!menu)}>{menu?<X size={20}/>:<Menu size={20}/>}</Button></div></div></header>;
}
