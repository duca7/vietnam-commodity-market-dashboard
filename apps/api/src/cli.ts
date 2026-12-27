import 'reflect-metadata';
import {Db} from './db';
import {Sync} from './sync';
const db=new Db();
new Sync(db).run().then(results=>{if(results.some(r=>r.status==='FAILED'))process.exitCode=1;}).catch(()=>{console.error('Không thể đồng bộ. Kiểm tra cấu hình database và migration.');process.exitCode=1;}).finally(()=>db.$disconnect());
