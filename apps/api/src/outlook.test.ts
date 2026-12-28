import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateOutlook} from './outlook';

const date = (i:number) => new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10);
const history = (n:number, slope=1) => Array.from({length:n},(_,i)=>({date:date(i),value:1000+slope*i}));

test('eligible windows are seven calendar days apart, using only data as of the evaluation day',()=>{
  const points=history(211);
  points[210].value=90000;
  const o=evaluateOutlook(1,'sellPrice',points,date(200),true);
  assert.equal(o.status,'up');
  assert.equal(o.baseDate,date(200));
  assert.equal(o.targetDate,date(207));
  assert.equal(o.observedDays,201);
  assert.equal(o.testPeriods,25);
  assert.deepEqual(o.interval,{low:1207,high:1207});
  assert.equal(o.modelMae,0);
  assert.equal(o.baselineMae,7);
  const down=evaluateOutlook(1,'sellPrice',history(201,-1),date(200),true);
  assert.equal(down.status,'down');
});

test('stale, sparse, untested and baseline-equivalent series do not publish an interval',()=>{
  const points=history(201);
  for(const [result,status] of [
    [evaluateOutlook(1,'price',[],date(200),false),'insufficient'],
    [evaluateOutlook(1,'price',points,date(202),true),'stale'],
    [evaluateOutlook(1,'price',points.filter((_,i)=>i%2===0),date(200),true),'insufficient'],
    [evaluateOutlook(1,'price',history(100),date(99),true),'insufficient'],
    [evaluateOutlook(1,'price',points,date(200),false),'not_evaluated'],
    [evaluateOutlook(1,'sellPrice',history(201,0),date(200),true),'unvalidated'],
  ] as const){
    assert.equal(result.status,status);
    assert.equal(result.interval,null);
  }
});

test('a tested model can outperform persistence while its interval spans the last quote',()=>{
  const points=history(250);
  for(const [i,p] of points.entries()) p.value+=i%2===0?5:-5;
  const result=evaluateOutlook(1,'sellPrice',points,date(248),true);
  assert.equal(result.status,'unclear');
  assert.ok(result.interval && result.interval.low<=points[248].value && result.interval.high>=points[248].value);
});
