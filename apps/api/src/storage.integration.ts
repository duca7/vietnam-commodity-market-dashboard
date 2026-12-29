import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {Db} from './db';
import {Sync} from './sync';
import {Market} from './market';
import {blanks,delay,type Feed,type PriceProvider} from './providers/common';

// Run all writes, including test fixtures, in a fresh PostgreSQL schema.
test('migration, seed, concurrent sync, corrections, isolated providers and rollback',async()=>{
  assert.ok(process.env.DATABASE_URL,'Set DATABASE_URL for a local PostgreSQL instance.');
  const original=process.env.DATABASE_URL;
  const url=new URL(original);
  const schema='pulse_test_'+randomUUID().replaceAll('-','');
  url.searchParams.set('schema',schema);
  const admin=new Db({datasourceUrl:original});
  const db=new Db({datasourceUrl:url.href});
  const dbDir=resolve(__dirname,'../../../packages/db');
  await admin.$executeRawUnsafe('CREATE SCHEMA "'+schema+'"');
  try{
    for(const args of [['./node_modules/prisma/build/index.js','migrate','deploy'],['seed.cjs'],['seed.cjs']]){
      const result=spawnSync(process.execPath,args,{cwd:dbDir,env:{...process.env,DATABASE_URL:url.href},encoding:'utf8'});
      assert.equal(result.status,0,result.stderr);
    }
    const sync=new Sync(db),market=new Market(db,sync);
    assert.equal((await market.overview({})).filter(i=>i.listing===null).length,4);
    const feed:Feed={key:'test-series',variant:'sjc-1l',region:'ho-chi-minh',scope:'REGION',publisher:'TEST',market:'retail',unit:'VND_TAEL',quoteKind:'BID_ASK',records:[{...blanks,sellPrice:120,kind:'OBSERVATION',key:'test-observation',date:'2026-12-24',observedAt:null,quality:'REPORTED',sourceUrl:'https://example.test'}]};
    const adapter:PriceProvider={slug:'igold',commodity:'gold',detail:'test',enabled:true,fetchLatest:async()=>{await delay(120);return [feed];}};
    sync.providers.splice(0,sync.providers.length,adapter);
    const parallel=(await Promise.all([sync.run(),sync.run()])).flat();
    assert.deepEqual(parallel.map(r=>r.status).sort(),['SKIPPED','SUCCESS']);
    assert.equal(await db.priceQuote.count(),1);
    await sync.run();
    assert.equal(await db.priceQuote.count(),1);
    const saved=await db.priceQuote.findFirstOrThrow();
    feed.records[0].sellPrice=121;
    await sync.run();
    const corrected=await db.priceQuote.findFirstOrThrow();
    assert.equal(corrected.id,saved.id);
    assert.equal(corrected.sellPrice?.toNumber(),121);
    await db.dataProvider.update({where:{slug:'dlpl'},data:{isActive:true}});
    sync.providers.splice(0,1,{...adapter,slug:'dlpl'});
    await sync.run();
    assert.equal(await db.priceSeries.count(),2);
    assert.equal(await db.priceQuote.count(),2);
    feed.records=[{...feed.records[0],key:'new'},{...feed.records[0],key:'invalid',sellPrice:-1}];
    assert.equal((await sync.run())[0].status,'FAILED');
    assert.equal(await db.priceQuote.count(),2);
    assert.equal((await db.dataSyncLog.findFirstOrThrow({orderBy:{id:'desc'}})).rejected,1);
    await assert.rejects(db.priceQuote.update({where:{id:corrected.id},data:{price:-1}}));
    assert.equal((await market.history({commodity:'gold',startDate:'2026-12-20',endDate:'2026-12-27'})).data[0].points.length,1);
    // Compare series with identical prices on different dates, then with equal dates and different coverage.
    const observation={...feed.records[0],key:'later',date:'2026-12-25',quality:'REPORTED' as const};
    feed.records=[observation];
    assert.equal((await sync.run())[0].status,'SUCCESS');
    const latestProvider=async()=> (await market.overview({commodity:'gold',endDate:'2026-12-28'}))[0].listing?.provider;
    assert.equal(await latestProvider(),'dlpl');
    sync.providers.splice(0,1,adapter);
    await sync.run();
    assert.equal(await latestProvider(),'igold');
    feed.records=[{...observation,key:'estimated',date:'2026-12-26',quality:'ESTIMATED'}];
    await sync.run();
    const overview=(await market.overview({commodity:'gold',endDate:'2026-12-28'}))[0].listing!;
    assert.equal(overview.quote?.date,'2026-12-25');
    const outlook=await market.outlook(overview.id);
    assert.equal(outlook.observedDays,2);
    assert.equal(outlook.baseDate,'2026-12-25');
    assert.equal(outlook.interval,null);
    sync.providers.splice(0,1,{...adapter,slug:'dlpl'});
    feed.records=[{...observation,key:'earlier',date:'2026-12-23'}];
    await sync.run();
    assert.equal(await latestProvider(),'dlpl');
  }finally{
    await db.$disconnect();
    await admin.$executeRawUnsafe('DROP SCHEMA "'+schema+'" CASCADE');
    await admin.$disconnect();
  }
});
