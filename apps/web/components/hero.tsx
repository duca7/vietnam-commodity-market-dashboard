import { ArrowDownRight, CalendarDays } from 'lucide-react';
import { dateLabel } from '@/lib/market';

export function Hero({ date, count }: { date: string; count: number }) {
  return <section className="hero market-hero">
    <div className="hero-copy">
      <div className="hero-facts" data-enter>
        <CalendarDays size={15} aria-hidden="true"/>
        <time dateTime={date}>{dateLabel(date)}</time>
        <span className="hero-divider" aria-hidden="true"/>
        <span>{count} mặt hàng có báo giá</span>
      </div>
      <h1 data-enter>Thị trường <span className="hero-phrase">hàng hóa</span> <em>Việt Nam</em></h1>
      <p data-enter>Giá nông sản và vàng theo từng địa bàn, cùng lịch sử và triển vọng 7 ngày.</p>
      <a className="btn hero-action" href="#bang-gia" data-enter>Xem bảng giá <ArrowDownRight size={17} aria-hidden="true"/></a>
    </div>
    <div className="hero-photo" data-enter>
      <picture>
        <source media="(min-width: 701px)" srcSet="/coffee-harvest.webp" type="image/webp"/>
        {/* The fallback is a transparent pixel so phones skip the desktop photograph. */}
        <img alt="" width={1120} height={747} fetchPriority="high" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"/>
      </picture>
    </div>
  </section>;
}
