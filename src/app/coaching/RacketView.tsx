'use client';

import {useRef,useState} from 'react';

export default function RacketView({name,photos}:{name:string,photos:string[][]}){
  const [index,select]=useState(0);
  const start=useRef<number|null>(null);
  const dragged=useRef(false);
  const [label,src]=photos[index] || photos[0];
  function step(delta:number){
    select(i=>(i+delta+photos.length)%photos.length);
  }
  return <div role="group" aria-label={name+' photos'} className="rounded-xl bg-white py-3 text-center text-slate-900"
    onKeyDown={e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
      }
    }}>
    <div className="relative">
      <a href={src} target="_blank" rel="noopener noreferrer" draggable={false}
        className="block cursor-zoom-in select-none" style={{touchAction:'pan-y pinch-zoom'}}
        onPointerDown={e=>{
          dragged.current=false;start.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={()=>{start.current=null}}
        onPointerUp={e=>{
          if(start.current===null)return;
          const dx=e.clientX-start.current;start.current=null;
          if(Math.abs(dx)>35){dragged.current=true;step(dx<0?1:-1)}
        }}
        onClick={e=>{if(dragged.current && e.detail)e.preventDefault();dragged.current=false}}>
        <img draggable={false} src={src} alt={name+' · '+label} loading="lazy" style={{width:'100%',height:350,objectFit:'contain'}}/>
        <span className="block py-2 text-xs font-bold">Open full-size photo ↗</span>
      </a>
      {[-1,1].map(d=><button key={d} type="button" aria-label={d<0?'Previous photo':'Next photo'}
        className="absolute top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-slate-100/90 text-2xl hover:bg-cyan-100"
        style={d<0?{left:6}:{right:6}} onClick={()=>step(d)}>{d<0?'‹':'›'}</button>)}
    </div>
    <div className="flex justify-center gap-1 px-1">
      {photos.map(([title,url],i)=><button key={title} type="button" aria-label={'Show '+title} aria-pressed={index===i}
        className="min-w-0 rounded-lg border-2 border-slate-200 p-1 aria-pressed:border-cyan-600" onClick={()=>select(i)}>
        <img alt="" loading="lazy" src={url} style={{width:42,height:52,objectFit:'contain'}}/>
      </button>)}
    </div>
    <p aria-live="polite" className="mt-2 text-xs font-bold">{label} · {index+1} / {photos.length}</p>
  </div>;
}
