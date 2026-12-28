import type { Outlook, PriceFields } from '@pulse/contracts';

const dayMs = 86400000;
const dayNumber = (date: string) => Date.parse(date) / dayMs;
const isoDay = (day: number) => new Date(day * dayMs).toISOString().slice(0, 10);

function project(values: Map<number, number>, origin: number) {
  const samples: { x: number; y: number }[] = [];
  for (let x = -27; x <= 0; x++) {
    const y = values.get(origin + x);
    if (y !== undefined) samples.push({ x, y });
  }
  if (samples.length < 24) return { count: samples.length, price: null };
  const meanX = samples.reduce((sum, p) => sum + p.x, 0) / samples.length;
  const meanY = samples.reduce((sum, p) => sum + p.y, 0) / samples.length;
  const covariance = samples.reduce((sum, p) => sum + (p.x - meanX) * (p.y - meanY), 0);
  const variance = samples.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0);
  return { count: samples.length, price: meanY + (7 - meanX) * covariance / variance };
}

// points contains one reported price per market day for the same series and side.
export function evaluateOutlook(seriesId: number, field: keyof PriceFields, points: {date: string; value: number}[],
  asOf: string, pilot: boolean): Outlook {
  const observed = new Map(points.filter(p => p.date <= asOf).map(p => [dayNumber(p.date), p.value]));
  const days = [...observed.keys()].sort((a, b) => b - a);
  const origin = days[0];
  const result: Outlook = {
    seriesId, field, asOf, baseDate: days.length ? isoDay(origin) : null,
    targetDate: days.length ? isoDay(origin + 7) : null, observedDays: days.length, recentDays: 0,
    testPeriods: 0, modelMae: null, baselineMae: null, interval: null, status: 'insufficient',
    reason: 'Chưa có ngày báo giá quan sát trực tiếp cho loại giá này.',
  };
  if (!days.length) return result;
  const forecast = project(observed, origin);
  result.recentDays = forecast.count;
  if (dayNumber(asOf) - origin > 1)
    return { ...result, status: 'stale', reason: 'Báo giá quan sát gần nhất đã quá một ngày.' };
  if (forecast.price === null)
    return { ...result, reason: `Có ${forecast.count}/28 ngày báo giá gần nhất, cần ít nhất 24 ngày.` };
  if (!pilot) return { ...result, status: 'not_evaluated', reason: 'Chuỗi này chưa được mở kiểm định dự báo.' };

  const errors: number[] = [];
  let baselineError = 0;
  let nextEnd = origin;
  for (const end of days) {
    if (end > nextEnd) continue;
    const start = end - 7;
    const previous = observed.get(start);
    if (previous === undefined) continue;
    const prediction = project(observed, start).price;
    if (prediction === null) continue;
    const actual = observed.get(end)!;
    errors.push(actual - prediction);
    baselineError += Math.abs(actual - previous);
    nextEnd = start;
  }
  result.testPeriods = errors.length;
  if (errors.length < 20) return { ...result, reason: `Có ${errors.length}/20 kỳ kiểm định 7 ngày cần thiết.` };
  result.modelMae = errors.reduce((sum, e) => sum + Math.abs(e), 0) / errors.length;
  result.baselineMae = baselineError / errors.length;
  if (result.modelMae >= result.baselineMae)
    return { ...result, status: 'unvalidated', reason: 'Sai số mô hình chưa thấp hơn cách lấy giá gần nhất.' };

  // Empirical central 80% of signed, out-of-sample errors. No future daily path is inferred.
  errors.sort((a, b) => a - b);
  const low = Math.max(0, Math.floor(forecast.price + errors[Math.floor(0.1 * (errors.length - 1))]));
  const high = Math.max(low, Math.ceil(forecast.price + errors[Math.ceil(0.9 * (errors.length - 1))]));
  const latest = observed.get(origin)!;
  const status = low > latest ? 'up' : high < latest ? 'down' : 'unclear';
  const reason = status === 'up' ? 'Cả khoảng dự kiến cao hơn giá gần nhất.' :
    status === 'down' ? 'Cả khoảng dự kiến thấp hơn giá gần nhất.' : 'Khoảng dự kiến bao gồm mức giá gần nhất.';
  return { ...result, status, reason, interval: { low, high } };
}
