'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Activity, Sun, Moon, Menu, X } from 'lucide-react';
import { Button } from './ui/button';

const nav = [['/', 'Tổng quan'], ['/commodities', 'Hàng hóa'], ['/analytics', 'Phân tích'], ['/data-sources', 'Nguồn dữ liệu']];

export function Header({ lastSync }: { lastSync: string | null }) {
  const path = usePathname();
  const [light, setLight] = useState(false);
  const [menu, setMenu] = useState(false);
  const navigation = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const saved = localStorage.getItem('pulse-theme') === 'light';
    document.documentElement.dataset.theme = saved ? 'light' : 'dark';
    setLight(saved);
  }, []);
  useEffect(() => {
    if (!menu) return;
    navigation.current?.querySelector<HTMLAnchorElement>('a[aria-current], a')?.focus();
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenu(false);
      trigger.current?.focus();
    }
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !navigation.current?.contains(event.target) && !trigger.current?.contains(event.target)) setMenu(false);
    }
    const mobile = matchMedia('(max-width: 620px)');
    const resize = () => { if (!mobile.matches) setMenu(false); };
    mobile.addEventListener('change', resize);
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    return () => {
      mobile.removeEventListener('change', resize);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
    };
  }, [menu]);
  function toggleTheme() {
    document.documentElement.dataset.theme = light ? 'dark' : 'light';
    localStorage.setItem('pulse-theme', light ? 'dark' : 'light');
    setLight(!light);
  }
  return <header className="mast"><div className="mast-inner">
    <Link className="wordmark" href="/" onClick={()=>setMenu(false)}><span className="brand-icon"><Activity size={22} strokeWidth={2.7}/></span>Market<span className="brand-light">Pulse</span></Link>
    <nav ref={navigation} id="main-navigation" className={menu?'open':''} aria-label="Điều hướng chính">
      {nav.map(([href,label])=>{
        const active = href==='/'?path===href:path.startsWith(href);
        return <Link key={href} aria-current={active?'page':undefined} className={active?'selected':''} onClick={()=>setMenu(false)} href={href}>{label}</Link>;
      })}
    </nav>
    <div className="mast-tools">
      <Link className="timezone" href="/data-sources">{lastSync?'Đồng bộ '+new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(new Date(lastSync)):'Chờ đồng bộ'} · GMT+7</Link>
      <Button variant="icon" onClick={toggleTheme} aria-label={light?'Chuyển sang giao diện tối':'Chuyển sang giao diện sáng'}>{light?<Moon size={17}/>:<Sun size={17}/>}</Button>
      <Button variant="icon" ref={trigger} className="menu" aria-controls="main-navigation" aria-expanded={menu} aria-label={menu?'Đóng điều hướng':'Mở điều hướng'} onClick={()=>setMenu(!menu)}>{menu?<X size={20}/>:<Menu size={20}/>}</Button>
    </div>
  </div></header>;
}
