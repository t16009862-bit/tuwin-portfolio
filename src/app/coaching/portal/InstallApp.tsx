'use client';

import {useEffect,useRef,useState} from 'react';

type InstallEvent = Event & {prompt:()=>Promise<unknown>};

export default function InstallApp({coach}:{coach:boolean}){
  const [installed,setInstalled]=useState(false);
  const [help,setHelp]=useState(false);
  const [copied,setCopied]=useState(false);
  const prompt=useRef<InstallEvent|null>(null);
  useEffect(()=>{
    const mode=window.matchMedia('(display-mode: standalone)');
    const sync=()=>setInstalled(mode.matches || !!(navigator as Navigator & {standalone?:boolean}).standalone);
    const ready=(event:Event)=>{event.preventDefault();prompt.current=event as InstallEvent};
    const done=()=>{setInstalled(true);setHelp(false);prompt.current=null};
    sync();
    mode.addEventListener('change',sync);
    window.addEventListener('beforeinstallprompt',ready);
    window.addEventListener('appinstalled',done);
    return ()=>{
      mode.removeEventListener('change',sync);
      window.removeEventListener('beforeinstallprompt',ready);
      window.removeEventListener('appinstalled',done);
    };
  },[]);
  async function install(){
    const event=prompt.current;
    if(!event){setHelp(!help);return;}
    prompt.current=null;
    try{await event.prompt()}catch{setHelp(true)}
  }
  async function copy(){
    try{
      await navigator.clipboard.writeText('https://tuwinh.com/coaching/portal');
      setCopied(true);
      window.setTimeout(()=>setCopied(false),2500);
    }catch{setHelp(true)}
  }
  if(installed&&!coach)return null;
  return <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
    {!installed&&<button type="button" onClick={install} aria-expanded={help}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-4 text-sm font-bold text-cyan-accent">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>
      Add to Home Screen
    </button>}
    {coach&&<button type="button" onClick={copy} className="min-h-11 rounded-full border border-white/20 px-4 text-sm font-bold" aria-live="polite">{copied?'Link copied':'Copy client app link'}</button>}
    {help&&<div className="basis-full"><div className="mx-auto max-w-md space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-slate-300">
      <h2 className="font-bold text-white">TH Coaching</h2>
      <p><strong>iPhone or iPad</strong> · Open in Safari, tap Share, then Add to Home Screen. Keep Open as Web App on if shown and tap Add.</p>
      <p><strong>Android</strong> · Open in Chrome, tap ⋮, then Add to Home screen or Install app. Confirm when prompted.</p>
      <p>Open TH Coaching and sign in with the email your coach approved. You’ll need an internet connection to save workouts.</p>
      <a className="break-all text-cyan-accent underline" href="https://tuwinh.com/coaching/portal">https://tuwinh.com/coaching/portal</a>
    </div></div>}
  </div>;
}
