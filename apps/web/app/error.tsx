'use client';
import {CircleAlert} from 'lucide-react';
export default function ErrorPage({reset}:{reset:()=>void}){return <section className="panel error-box"><CircleAlert/><h1>Chưa tải được dữ liệu</h1><p>Kết nối tới dịch vụ giá đang gián đoạn.</p><button className="btn" onClick={reset}>Thử lại</button></section>;}
