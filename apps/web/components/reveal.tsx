'use client';
import {useEffect} from 'react';
export function Reveal(){useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;let off=false;let revert:(()=>void)|undefined;void import('gsap').then(({gsap})=>{if(!off){const context=gsap.context(()=>gsap.fromTo('.quote-card',{y:8},{y:0,stagger:.055,duration:.35,clearProps:'transform'}));revert=()=>context.revert();}});return ()=>{off=true;revert?.();};},[]);return null;}
