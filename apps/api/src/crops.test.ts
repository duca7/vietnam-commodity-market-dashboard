import test from 'node:test';
import assert from 'node:assert/strict';
import { readBop } from './providers/bop';
import { readDurianPage } from './providers/agromarket';

const coffee = {
  name: 'Cà phê Robusta nhân xô', metric: 'Giá thu mua', market: 'Nội địa', geography: 'Đắk Lắk',
  currency: 'VND', unit: 'đồng/kg', value: 74000, observation_date: '2026-11-10',
  source_url: 'https://example.test/prices', source_timestamp: '2026-11-10 08:00',
};
const snapshot = (records: unknown[], crop = 'ca-phe') => ({
  spec: 'bop.dataset/1', canonicalId: 'vn.gia.nong-san-thuc-pham.gia-' + crop + '-viet-nam', data: { records },
});

test('BOP keeps the published date and original source for domestic purchase prices', () => {
  const [feed] = readBop(snapshot([coffee, { ...coffee, unit: 'USD/tấn' }, { ...coffee, metric: 'Giá bán lẻ' }]), 'coffee');
  assert.equal(feed.region, 'dak-lak');
  assert.equal(feed.variant, 'robusta');
  assert.equal(feed.records[0].observedAt, '2026-11-10T08:00:00+07:00');
  assert.equal(feed.records[0].sourceUrl, coffee.source_url);
  assert.equal(readBop(snapshot([{ ...coffee, unit: 'USD/tấn' }]), 'coffee').length, 0);
  assert.throws(() => readBop(snapshot([coffee]), 'pepper'));
});

test('BOP maps ungraded regional pepper without assigning a variety', () => {
  const pepper = { ...coffee, name: 'Hồ tiêu Đắk Lắk', metric: 'Giá thu mua tiêu xô', source_timestamp: null };
  const [feed] = readBop(snapshot([pepper], 'ho-tieu'), 'pepper');
  assert.equal(feed.variant, 'unspecified');
  assert.equal(feed.records[0].observedAt, null);
});

test('Ri6 uses the source column names, Vietnamese thousands separator and observation day', () => {
  const columns = ['Giá', 'Ngày', 'Nguồn', 'Thị_trường', 'Loại_tiền', 'Loại_giá', 'Đơn_vị_tính', 'Tên_mặt_hàng'];
  const row = ['67.000', '11-11-2026', 'CTV địa phương', 'Đồng  Tháp', 'VNĐ', 'Thương lái thu mua', 'VNĐ/kg', 'Sầu riêng Ri6'];
  const sample = { ok: true, columns, page: 1, pageCount: 2, rows: [row] };
  const { feeds: [feed], pageCount } = readDurianPage(sample, 1);
  assert.equal(pageCount, 2);
  assert.equal(feed.variant, 'ri6');
  assert.equal(feed.records[0].price, 67000);
  assert.equal(feed.records[0].date, '2026-11-11');
  assert.equal(feed.records[0].observedAt, null);
  assert.throws(() => readDurianPage(sample, 2));
  assert.throws(() => readDurianPage({ ...sample, rows: [['67,5', ...row.slice(1)]] }, 1));
  assert.equal(readDurianPage({ ...sample, rows: [[...row.slice(0, 7), 'Sầu riêng KQX']] }, 1).feeds.length, 0);
});

test('Nông Sản 360 preserves local date, product scope and estimate labels', async () => {
  const { readNongsan } = await import('./providers/nongsan');
  const scope = { product: 'ca-phe-arabica', region: 'lam-dong', variant: 'arabica' };
  const row = { product: { slug: scope.product }, province: { slug: scope.region },
    priceType: 'thu_mua', currency: 'VND', unit: 'đ/kg', value: 10000,
    recordedAt: '2026-12-25T17:30:00Z', confidence: 'flagged', source: { name: 'Giá sàn', type: 'computed' } };
  const [feed] = readNongsan({ data: [row] }, scope);
  assert.equal(feed.records[0].date, '2026-12-26');
  assert.equal(feed.records[0].quality, 'ESTIMATED');
  assert.equal(feed.variant, 'arabica');
  assert.throws(() => readNongsan({ data: [row] }, { ...scope, region: 'dak-lak' }));
  assert.throws(() => readNongsan({ data: [{ ...row, currency: 'USD' }] }, scope));
  const [reference] = readNongsan({ data: [{ ...row, source: { name: 'Giá tham chiếu khu vực', type: 'computed' } }] }, scope);
  assert.equal(reference.records[0].quality, 'REFERENCE');
});

test('DLPL accepts its API unit and checks the configured publisher', async () => {
  const { normalizeDlpl } = await import('./providers/agriculture');
  const scope = { commodity: 'coffee' as const, product: 'ca-phe', region: 'dak-lak', regionSlug: 'dak-lak',
    regionName: 'Đắk Lắk', publisher: 'nhabeagri', sourceUrl: 'https://example.test/coffee' };
  const row = { id: 'test', source: 'nhabeagri', commodity: scope.product, region: scope.region,
    region_name: scope.regionName, price: 10000, unit: 'vnd_kg', price_date: '2026-12-25' };
  assert.equal(normalizeDlpl(row, scope).records[0].sourceUrl, scope.sourceUrl);
  assert.throws(() => normalizeDlpl({ ...row, source: 'different' }, scope));
});
