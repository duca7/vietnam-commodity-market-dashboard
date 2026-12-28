import { z } from 'zod';
import { blanks, day, getJson, marketDate, type Feed, type PriceProvider } from './common';

const sourceUrl = 'https://thitruongnongsan.gov.vn/vn/nguonwmy.aspx';
const columns = ['Tên_mặt_hàng', 'Thị_trường', 'Loại_giá', 'Đơn_vị_tính', 'Loại_tiền', 'Nguồn', 'Ngày', 'Giá'];
const response = z.object({
  ok: z.literal(true), columns: z.array(z.string()), rows: z.array(z.array(z.string())),
  page: z.number().int().positive(), pageCount: z.number().int().nonnegative(),
});

export function readDurianPage(raw: unknown, page: number) {
  const result = response.parse(raw);
  const indices = columns.map(name => result.columns.indexOf(name));
  if (indices.includes(-1) || result.page !== page) throw new Error('UNMAPPED_SERIES');
  const feeds: Feed[] = [];
  for (const row of result.rows) {
    const [name, area, market, unit, currency, publisher, dateText, priceText] = indices.map(i => row[i]?.trim());
    if (name !== 'Sầu riêng Ri6' || area?.replace(/\s+/g, ' ') !== 'Đồng Tháp' || market !== 'Thương lái thu mua') continue;
    if (unit?.toLowerCase() !== 'vnđ/kg' || currency !== 'VNĐ' || !publisher) throw new Error('UNMAPPED_SERIES');
    if (!/^\d{2}-\d{2}-\d{4}$/.test(dateText) || !/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(priceText)) throw new Error('INVALID_PRICE');
    const date = day.parse(dateText.split('-').reverse().join('-'));
    feeds.push({
      key: JSON.stringify(['ri6', 'dong-thap', market, publisher]), variant: 'ri6', region: 'dong-thap',
      scope: 'REGION', publisher, market: 'thu_mua', unit: 'VND_KG', quoteKind: 'POINT',
      records: [{ ...blanks, kind: 'OBSERVATION', key: date, date, observedAt: null, quality: 'REPORTED',
        price: Number(priceText.replace(/\./g, '')), sourceUrl }],
    });
  }
  return { feeds, pageCount: result.pageCount };
}

export class AgroMarketProvider implements PriceProvider {
  slug = 'agromarket';
  commodity = 'durian' as const;
  enabled = true;
  detail = 'Giá thương lái thu mua sầu riêng Ri6 tại Đồng Tháp';
  async fetchLatest() {
    const today = marketDate();
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - 364);
    const formatDate = (date: string) => date.split('-').reverse().join('/');
    const params = {
      action: 'query', nganh: 'Rau, quả', nhom: 'Trái cây', sanpham: 'Sầu riêng',
      mathang: JSON.stringify(['Sầu riêng Ri6']), groups: 'Loại_giá,Đơn_vị_tính,Loại_tiền,Nguồn',
      thoigian: 'ngay', tu: formatDate(start.toISOString().slice(0, 10)), den: formatDate(today), pageSize: 100,
    };
    const feeds: Feed[] = [];
    let page = 1;
    let pageCount: number;
    do {
      const raw = await getJson('https://thitruongnongsan.gov.vn/vn/api_gia.ashx', { ...params, page });
      const result = readDurianPage(raw, page);
      feeds.push(...result.feeds);
      pageCount = result.pageCount;
      page++;
    } while (page <= pageCount);
    return feeds;
  }
}
