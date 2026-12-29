import type { ProviderStatus } from '@pulse/contracts';
import { api, timeLabel } from '@/lib/market';
import { ArrowUpRight, Database } from 'lucide-react';
import { Motion } from '@/components/motion';
import { PageHeading } from '@/components/page-heading';

export const metadata = { title: 'Nguồn dữ liệu' };

function SourceCard({ source }: { source: ProviderStatus }) {
  const state = !source.enabled ? 'unavailable' : source.status === 'SUCCESS' ? 'current' :
    source.status === 'FAILED' ? 'failed' : 'unavailable';
  const label = !source.enabled ? 'Chờ xác minh' : state === 'current' ? 'Đã đồng bộ' :
    state === 'failed' ? 'Đồng bộ gián đoạn' : 'Đang chờ đồng bộ';

  return <article className="panel source-card" data-enter>
    <div className="source-card-top"><span className="source-icon"><Database size={19} aria-hidden="true"/></span>
      <span className="status-line"><span className={'dot ' + state}/>{label}</span>
    </div>
    <h2>{source.name}</h2>
    <p>{source.detail}</p>
    <dl>
      <div><dt>Đồng bộ thành công gần nhất</dt><dd>{timeLabel(source.lastSuccess)}</dd></div>
      {source.schedule && <div><dt>Lịch đồng bộ (GMT+7)</dt><dd><code>{source.schedule}</code></dd></div>}
    </dl>
    <div className="links">
      <a href={source.docsUrl}>Tài liệu <ArrowUpRight size={14}/></a>
      <a href={source.termsUrl}>Điều khoản <ArrowUpRight size={14}/></a>
    </div>
  </article>;
}

export default async function Sources() {
  const items = await api<ProviderStatus[]>('providers/status');
  return <>
    <Motion mode="intro" className="market-section">
      <PageHeading title="Nguồn và phương pháp"/>
      <div className="source-cards">{items.map(source => <SourceCard key={source.slug} source={source}/>)}</div>
    </Motion>
    <Motion mode="reveal" className="market-section">
      <section className="panel methodology">
        <h2>Cách đọc dữ liệu</h2>
        <dl>
          <div><dt>Ngày giá</dt><dd>Ngày của báo giá, tính theo giờ Việt Nam. Một lần đồng bộ thành công có thể vẫn trả về giá của ngày trước.</dd></div>
          <div><dt>Giá hôm nay</dt><dd>Báo giá quan sát của ngày hiện tại sau lần đồng bộ thành công. Giá gần nhất, giá lịch sử, ước tính và tham chiếu có nhãn riêng.</dd></div>
          <div><dt>Biến động</dt><dd>So với ngày có giá trước đó của cùng chuỗi. Khoảng trống trên biểu đồ là ngày chưa có quan sát.</dd></div>
          <div><dt>Lịch thu thập</dt><dd>Giờ hệ thống kiểm tra nguồn. Nhà cung cấp có thể công bố giá theo lịch khác.</dd></div>
        </dl>
      </section>
    </Motion>
  </>;
}
