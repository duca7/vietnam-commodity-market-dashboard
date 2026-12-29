'use client';
import {useState} from 'react';
import {Search} from 'lucide-react';
import type {Overview,Outlook} from '@pulse/contracts';
import {fields} from '@/lib/market';
import {Cards} from './cards';
const simplify=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
export function Catalog({items,outlooks}:{items:Overview[];outlooks:Record<number,Outlook|null>}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('all'),[sort,setSort]=useState('catalog');
 const filtered=items.filter(i=>(category==='all'||i.commodity.category===category)&&simplify(i.commodity.name).includes(simplify(query)));
 if(sort!=='catalog')filtered.sort((a,b)=>{const unit=a.commodity.defaultUnit.localeCompare(b.commodity.defaultUnit);if(unit)return unit;const x=a.listing?.quote?.[fields(a.listing)[0]],y=b.listing?.quote?.[fields(b.listing)[0]];if(x==null)return y==null?0:1;if(y==null)return -1;return sort==='high'?y-x:x-y;});
 return <><div className="toolbar catalog-toolbar" data-enter><div className="search"><Search size={16}/><input aria-label="Tìm mặt hàng" placeholder="Tìm mặt hàng…" value={query} onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Nhóm hàng" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">Tất cả nhóm hàng</option><option value="agriculture">Nông sản</option><option value="metal">Kim loại quý</option></select><select aria-label="Sắp xếp" value={sort} onChange={e=>setSort(e.target.value)}><option value="catalog">Thứ tự danh mục</option><option value="high">Giá giảm dần theo đơn vị</option><option value="low">Giá tăng dần theo đơn vị</option></select></div>{filtered.length?<Cards items={filtered} outlooks={outlooks}/>:<p className="panel message">Không tìm thấy mặt hàng phù hợp.</p>}</>;
}
