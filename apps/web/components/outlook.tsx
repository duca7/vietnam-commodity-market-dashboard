import { ArrowDownRight, ArrowUpRight, ChevronDown, Minus } from 'lucide-react';
import type { Outlook, Unit } from '@pulse/contracts';
import { dateLabel, fieldName, number, unitName } from '@/lib/market';

const labels: Record<Outlook['status'], string> = {
  up: 'Nghiêng về tăng', down: 'Nghiêng về giảm', unclear: 'Chưa rõ hướng',
  insufficient: 'Chưa đủ lịch sử', stale: 'Báo giá đã cũ',
  unvalidated: 'Chưa đạt kiểm định', not_evaluated: 'Chưa kiểm định',
};

export function OutlookSummary({ outlook }: { outlook: Outlook | null }) {
  const direction = outlook?.status;
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;
  return <div className="outlook-summary">
    <small>Triển vọng 7 ngày</small>
    <strong className={direction === 'up' || direction === 'down' ? direction : undefined}>
      <Icon size={16} aria-hidden="true"/>{outlook ? labels[outlook.status] : 'Chưa tải được triển vọng'}
    </strong>
    {outlook && <p>{outlook.reason}</p>}
  </div>;
}

export function OutlookDetails({ outlook: o, unit }: { outlook: Outlook; unit: Unit }) {
  const u = unitName(unit);
  return <div className="outlook-analysis">
    {o.interval && o.targetDate && <p><strong>{number(o.interval.low)} – {number(o.interval.high)} {u}</strong>
      {' · Khoảng dự kiến ngày ' + dateLabel(o.targetDate) + ' · ' + fieldName[o.field]}</p>}
    <details><summary>Vì sao có nhận định này?<ChevronDown size={16} aria-hidden="true"/></summary><div className="outlook-explanation">
      <p>{o.reason} {o.baseDate && 'Ngày giá gần nhất dùng để đánh giá là ' + dateLabel(o.baseDate) + '.'}</p>
      <p>{o.observedDays} ngày có giá trực tiếp · {o.recentDays}/28 ngày trong cửa sổ tính xu hướng.</p>
      {o.testPeriods > 0 && <p>Đã kiểm tra {o.testPeriods} kỳ 7 ngày riêng biệt trên lịch sử đã lưu.</p>}
      {o.modelMae !== null && o.baselineMae !== null && <p>Sai số tuyệt đối trung bình của mô hình là <b>{number(o.modelMae)} {u}</b>.
        {' '}Nếu giữ nguyên giá gần nhất, sai số là <b>{number(o.baselineMae)} {u}</b>.</p>}
      {o.interval && <p>Khoảng dự kiến dùng phân vị 10% và 90% của sai số kiểm định cho {fieldName[o.field].toLowerCase()} sau 7 ngày.</p>}
    </div></details>
  </div>;
}
