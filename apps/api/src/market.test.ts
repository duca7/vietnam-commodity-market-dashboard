import test from 'node:test';
import assert from 'node:assert/strict';
import {availability,changes,daily} from './market';
import {marketDate,blanks,validateRecord} from './providers/common';
import {readGoldLatest,readGoldHistory} from './providers/gold';
import {normalizeDlpl} from './providers/agriculture';
import type {Quote} from '@pulse/contracts';
const quote:Quote={...blanks,sellPrice:99,date:'2026-12-24',kind:'OBSERVATION',observedAt:'2026-12-24T06:00:00Z',fetchedAt:'2026-12-27T00:00:00Z',sourceUrl:'https://example.test',quality:'REPORTED'};
const product={id:'sjc-gold-bar-1l-hcm',currency:'VND',unit:'luong',source:'sjc',branch:'ho-chi-minh'};
const sample={...product,buy:null,sell:99,publishedAt:quote.observedAt};
test('market day changes at midnight in Vietnam',()=>assert.equal(marketDate(new Date('2026-12-26T17:01:00Z')),'2026-12-27'));
test('fetch time, estimates, history and failed sync cannot confirm a live quote',()=>{
  assert.equal(availability(quote,true,'2026-12-27'),'last_available');
  assert.equal(availability(quote,false,quote.date),'last_available');
  assert.equal(availability({...quote,quality:'ESTIMATED'},true,quote.date),'last_available');
  assert.equal(availability({...quote,kind:'DAILY'},true,quote.date),'historical');
});
test('keep missing buy side and reject other products and empty quote',()=>{
  const [s]=readGoldLatest({success:true,data:{prices:[sample],unavailable:[]}});
  assert.equal(s.records[0].buyPrice,null);validateRecord('BID_ASK',s.records[0]);
  assert.throws(()=>validateRecord('BID_ASK',{...s.records[0],sellPrice:null}));
  assert.throws(()=>readGoldLatest({success:true,data:{prices:[{...sample,unit:'chi'}],unavailable:[]}}));
});
test('daily backfill excludes open day and retains holes',()=>{
  const points=['2026-12-21','2026-12-24','2026-12-27'].map(date=>({...sample,date}));
  const [feed]=readGoldHistory({success:true,data:{product,points,interval:'1d'}},'2026-12-27');
  assert.deepEqual(feed.records.map(r=>r.key),['2026-12-21','2026-12-24']);
  const close={...quote,kind:'DAILY' as const,sellPrice:101};
  assert.deepEqual(daily([close,quote]),[close]);
});
test('compare same side with previous available day; insufficient data stays empty',()=>{
  assert.deepEqual(changes(quote,null),{});
  assert.deepEqual(changes(quote,{...quote,date:'2026-12-20',sellPrice:90}),{sellPrice:{amount:9,percent:10,previousDate:'2026-12-20'}});
});
test('DLPL mapping rejects unexpected regions and units, retains unspecified variety',()=>{
  const scope={commodity:'coffee' as const,product:'test-product',region:'test-region',regionSlug:'dak-lak',regionName:'Đắk Lắk',sourceUrl:'https://example.test'};
  const row={id:1,commodity:scope.product,region:scope.region,region_name:scope.regionName,source:'test',price:10,unit:'VNĐ/kg',price_date:'2026-12-24'};
  assert.equal(normalizeDlpl(row,scope).variant,'unspecified');
  assert.throws(()=>normalizeDlpl({...row,unit:'USD/kg'},scope));
});
