import {getJson} from './providers/common';
function shape(v:unknown,depth=0):unknown{
  if(v===null)return 'null';
  if(depth>6)return typeof v;
  if(Array.isArray(v))return {length:v.length,item:v.length?shape(v[0],depth+1):null};
  if(typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([key])=>!/key|token|secret/i.test(key)).map(([k,x])=>[k,shape(x,depth+1)]));
  return typeof v;
}
async function qualify(){
 const key=process.env.NONGSAN360_API_KEY;
 if(!key)throw new Error('Đặt NONGSAN360_API_KEY ở backend trước khi chạy.');
 const raw=await getJson('https://nongsan360.com/api/v1/prices',{product:'ca-phe-arabica'},key);
 console.log(JSON.stringify(shape(raw),null,2));
}
qualify().catch(e=>{console.error(e instanceof Error?e.message:'Yêu cầu thất bại');process.exitCode=1;});
