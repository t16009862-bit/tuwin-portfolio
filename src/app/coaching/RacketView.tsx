'use client';

import {useEffect, useRef, useState} from 'react';

type Point = [number,number,number];
type Part = {a:Point,b:Point,width:number,color:string};
const white='#eceef2', ink='#172034';

// Dimensions in mm. Sample the teardrop contour and clip each string to it.
function frame(v2:boolean) {
  const parts:Part[]=[];
  function add(a:Point,b:Point,width:number,color:string) {parts.push({a,b,width,color});}
  const rim:Point[]=[];
  for(let i=0;i<=100;i++){
    const t=i/100;
    const y=8+360*t;
    const x=92*Math.sqrt(1-(2*t-1)**2)*(1.31-.99*t);
    rim.push([x,y,0]);
  }
  for(const side of [-1,1]){
    rim.slice(1).forEach(([x,y],i)=>{
      const color=!v2&&y<107?(i%4?'#202323':'#988a39'):side>0&&y>226&&y<334?(y<250?'#e72638':i%4?'#153786':white):white;
      add([side*rim[i][0],rim[i][1],0],[side*x,y,0],14,color);
    });
    for(let i=0;i<7;i++){
      const x=6.5+i*13, hits=rim.filter(p=>p[0]>=x);
      add([side*x,hits[0][1],0],[side*x,hits[hits.length-1][1],0],1.55,ink);
    }
  }
  for(let i=0;i<18;i++){
    const [x,y]=rim[5+4*i];
    add([-x,y,0],[x,y,0],1.55,ink);
  }
  for(let i=0;i<32;i++)add([0,364+i*4,0],[0,368+i*4,0],14+Math.abs(i-13)*.45,i%8<3?ink:white);
  for(let i=0;i<20;i++){
    const d=28+Math.min(4,i)+Math.max(0,i-17)*3;
    add([0,492+i*9,0],[0,501+i*9,0],d,i%2?'#fafafa':'#e3e5e9');
  }
  add([0,667,0],[0,668,0],36,'#d5d9df');
  return parts;
}

function draw(c:HTMLCanvasElement,parts:Part[],yaw:number,pitch:number,zoom:number){
  const ctx=c.getContext('2d');
  if(!ctx)return;
  const scale=Math.min(c.width/305,c.height/745)*zoom;
  const sin=Math.sin(yaw),cos=Math.cos(yaw),s=Math.sin(pitch),q=Math.cos(pitch);
  function project([x,y,z]:Point):Point{
    const depth=z*cos-x*sin;
    return [x*cos+z*sin,(y-343)*q-depth*s,depth*q+(y-343)*s];
  }
  ctx.setTransform(scale,0,0,scale,c.width/2,c.height/2);
  ctx.clearRect(-c.width/scale/2,-c.height/scale/2,c.width/scale,c.height/scale);
  ctx.lineCap='round';
  const lines=parts.map(({a,b,width,color})=>{
    const start=project(a),end=project(b);
    return {start,end,width,color,depth:(start[2]+end[2])/2+width/2};
  }).sort((a,b)=>a.depth-b.depth);
  // Draw continuous outer edges before the enamel to avoid seams between segments.
  for(const {start,end,width} of lines){
    if(width<3)continue;
    ctx.beginPath();ctx.moveTo(start[0],start[1]);ctx.lineTo(end[0],end[1]);
    ctx.lineWidth=width+1;ctx.strokeStyle='#8793a5';ctx.stroke();
  }
  for(const {start:[x,y],end:[u,v],width,color} of lines){
    function stroke(w:number,fill:string,dx=0){
      if(!ctx)return;
      ctx.beginPath();ctx.moveTo(x+dx,y);ctx.lineTo(u+dx,v);
      ctx.lineWidth=w;ctx.strokeStyle=fill;ctx.stroke();
    }

    stroke(width*.94,color,-width*.04);
    if(width>3)stroke(width*.24,'#ffffff35',-width*.22);
  }
}

function Model({v2}:{v2:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const camera=useRef({yaw:.48,pitch:0,zoom:1});
  const redraw=useRef<()=>void>(()=>{});
  useEffect(()=>{
    const c=canvas.current!;
    const parts=frame(v2);
    function paint(){
      const {yaw,pitch,zoom}=camera.current;
      draw(c,parts,yaw,pitch,zoom);
    }
    redraw.current=paint;
    const observer=new ResizeObserver(()=>{
      const ratio=Math.min(3,window.devicePixelRatio||1);
      c.width=c.clientWidth*ratio;c.height=c.clientHeight*ratio;paint();
    });
    observer.observe(c);
    return ()=>observer.disconnect();
  },[v2]);
  function move(x:number,y=0,z=0){
    const cam=camera.current;
    cam.yaw+=x;cam.pitch=Math.max(-1.45,Math.min(1.45,cam.pitch+y));
    cam.zoom=Math.max(.8,Math.min(1.6,cam.zoom+z));redraw.current();
  }
  const last=useRef([0,0]);
  return <>
    <canvas ref={canvas} tabIndex={0} aria-label="Illustrative 3D racket. Drag or use arrow keys to rotate."
      style={{width:'100%',height:330,touchAction:'none',cursor:'grab',display:'block'}}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);last.current=[e.clientX,e.clientY]}}
      onPointerMove={e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
        move((e.clientX-last.current[0])*.018,(e.clientY-last.current[1])*.012);
        last.current=[e.clientX,e.clientY];
      }}
      onKeyDown={e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
        e.preventDefault();move(e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0,e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0);
      }}/>
    <div className="flex justify-center gap-1">
      {(['Left','Right','−','+','Reset'] as const).map((label,i)=><button type="button" key={label}
        className="min-h-11 min-w-11 rounded-lg bg-slate-100 px-2 text-sm font-bold hover:bg-cyan-100"
        aria-label={['Rotate left','Rotate right','Zoom out','Zoom in','Reset view'][i]}
        onClick={()=>{if(i===4)camera.current={yaw:0,pitch:0,zoom:1};move(i===0?-.4:i===1?.4:0,0,i===2?-.2:i===3?.2:0)}}>{label}</button>)}
    </div>
    <p className="py-2 text-xs">Illustrative 3D model · Drag to rotate</p>
  </>;
}

export default function RacketView({name,src,v2}:{name:string,src:string,v2:boolean}){
  const [model,setModel]=useState(false);
  return <div className="rounded-xl bg-white pt-3 text-center text-slate-900">
    <div className="inline-flex rounded-full bg-slate-100 p-1">
      {['Photo','Rotate 3D'].map((label,i)=><button type="button" key={label} aria-pressed={model===!!i}
        onClick={()=>setModel(!!i)} className="rounded-full px-5 py-3 text-sm font-bold aria-pressed:bg-slate-900 aria-pressed:text-white">{label}</button>)}
    </div>
    {model?<Model v2={v2}/>:<a href={src} target="_blank" rel="noopener noreferrer" className="block cursor-zoom-in">
      <img src={src} alt={name+' squash racket, front view'} loading="lazy" style={{width:'100%',height:374,objectFit:'contain'}}/>
      <span className="block py-2 text-xs font-bold">Open full-size photo ↗</span>
    </a>}
  </div>;
}
