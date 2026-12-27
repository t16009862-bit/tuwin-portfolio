'use client';
import { useEffect,useState,type FormEvent } from 'react';
import { meetingDay,meetingInterval,meetingLocation,meetingTimes,meetingTopics } from '@/lib/meeting';
const field='mt-2 w-full rounded-lg border border-white/20 bg-[#111c2b] px-3 py-3 text-white outline-none focus:border-cyan-accent [color-scheme:dark]';
export default function MeetingBooking({title,description}:{title:string;description:string}){
  const [now,setNow]=useState(0),[date,setDate]=useState(''),[time,setTime]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[success,setSuccess]=useState(false);
  useEffect(()=>{setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),60000);return ()=>clearInterval(timer);},[]);
  const minDate=now?meetingDay(new Date(now+86400000)):'';
  const slots=now&&date?meetingTimes.filter(t=>meetingInterval(date,t,now)):[];
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy||!meetingInterval(date,time))return;
    setBusy(true);setStatus('Sending your request…');setSuccess(false);
    const f=e.currentTarget,d=new FormData(f);
    try{
      const response=await fetch('/api/coaching/meeting',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(d),date,time,terms:d.get('terms')==='on'})});
      const result=await response.json();
      if(!response.ok||!result.success)throw Error(result.error||'Could not submit. Please try again.');
      setSuccess(true);setStatus('Request sent. Tuwin will confirm the meeting after checking his calendar. Please do not attend until confirmed. Reference: '+result.receipt.slice(0,8));f.reset();setDate('');setTime('');
    }catch(e){setStatus(e instanceof Error?e.message:'Could not submit. Please try again.');}
    finally{setBusy(false);}
  }
  return <section id="meeting" aria-labelledby="meeting-title" className="mt-12 scroll-mt-40 rounded-2xl border border-cyan-accent/30 bg-white/5 p-5 sm:p-8 md:scroll-mt-24 lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
    <div className="mb-6 lg:mb-0"><h2 id="meeting-title" className="text-2xl font-black uppercase tracking-wide sm:text-3xl">{title}</h2><p className="mt-3 leading-relaxed text-slate-300">{description}</p>
      <dl className="mt-5 space-y-3 text-sm text-slate-200"><div><dt className="font-bold text-cyan-accent">Location</dt><dd>{meetingLocation}</dd></div><div><dt className="font-bold text-cyan-accent">Duration &amp; availability</dt><dd>30 minutes · Monday–Saturday, 10:00 am–6:00 pm (Sri Lanka time)</dd></div><div><dt className="font-bold text-cyan-accent">Advance notice</dt><dd>At least 24 hours. Same-day requests are not accepted.</dd></div></dl>
      <p className="mt-4 text-sm text-slate-300">Meeting requests are subject to Tuwin’s calendar and confirmation. Please wait for confirmation before visiting the hotel.</p>
    </div>
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-semibold">Parent / adult contact name<input className={field} name="name" autoComplete="name" maxLength={120} required/></label>
      <label className="block text-sm font-semibold">Email<input className={field} name="email" type="email" autoComplete="email" maxLength={254} required/></label>
      <label className="block text-sm font-semibold">Phone / WhatsApp (optional)<input className={field} name="phone" type="tel" autoComplete="tel" maxLength={40}/></label>
      <label className="block text-sm font-semibold">Meeting topic<select className={field} name="topic" required>{meetingTopics.map(t=><option key={t}>{t}</option>)}</select></label>
      <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold">Date<input className={field} type="date" min={minDate||undefined} value={date} onChange={e=>{setDate(e.target.value);setTime('');}} required disabled={!now}/></label>
      <label className="block text-sm font-semibold">Preferred time<select className={field} value={time} onChange={e=>setTime(e.target.value)} required disabled={!slots.length}><option value="">Choose time</option>{slots.map(t=><option key={t}>{t}</option>)}</select></label></div>
      {date&&!slots.length&&<p className="text-sm text-orange-300">No eligible times on this date. Choose a Monday–Saturday date at least 24 hours ahead.</p>}
      <label className="sr-only" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
      <label className="flex items-start gap-3 text-sm text-slate-300"><input type="checkbox" name="terms" required className="mt-1 size-4 accent-cyan-400"/>I understand this is a request subject to calendar availability and confirmation, and consent to sharing my adult contact details with Tuwin for scheduling.</label>
      <button className="w-full rounded-full bg-cyan-accent py-3 font-black text-black hover:bg-white disabled:opacity-50" type="submit" disabled={busy||!slots.includes(time)}>{busy?'Submitting…':'Request meeting'}</button>
      {status&&<p role="status" className={success?'text-sm text-emerald-300':'text-sm text-orange-300'}>{status}</p>}
    </form>
  </section>;
}
