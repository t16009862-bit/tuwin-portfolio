'use client';
import {useState,type FormEvent} from 'react';
import type {defaults} from '@/lib/junior-camp';

export default function Camp({c,open}:{c:typeof defaults;open:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState(''),[notice,setNotice]=useState('');
 async function register(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy)return;
  const fields=Object.fromEntries(new FormData(e.currentTarget));
  setBusy(true);setError('');
  try{
    const response=await fetch('/api/coaching/camp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,terms:JSON.stringify(c)})});
    const data=await response.json();
    if(!response.ok||!data.receipt){setError(data.error||'Please try again.');return;}
    setReceipt(data.receipt);
    if(data.notifyFailed||data.duplicate)setNotice(data.duplicate?'We already have a registration under this reference. Contact Tuwin with the reference if you need to update it.':'Your registration is saved but the email alert failed. Please send Tuwin your reference on WhatsApp.');
  }catch{setError('Unable to verify your submission. Retry using the same email and player name.');}
  finally{setBusy(false);}
 }
 const input="mt-2 block w-full rounded-lg border border-white/25 bg-black px-3 py-3 text-base font-normal text-white focus:border-white";
 return <section id="camp" className="mb-14 grid scroll-mt-40 gap-8 border-y border-white/20 py-10 md:scroll-mt-28 lg:grid-cols-2 lg:gap-14">
   <div>
    <p className="text-xs font-bold uppercase tracking-widest">{c.Dates}</p>
    <h2 className="mt-4 text-3xl font-black uppercase leading-tight tracking-tight sm:text-5xl">{c.Title}</h2>
    <p className="mt-4 leading-7 text-slate-300">{c.Coach}</p>
    <p className="mt-5 font-bold">{c.Schedule}</p>
    {[[c.Mornings,c.Technique],[c.Evenings,c.Matchplay]].map(([title,body])=><div key={title} className="mt-5 border-l-2 border-white pl-4"><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-300">{body}</p></div>)}
    <p className="mt-5 leading-6 text-slate-300">{c.Details}</p>
    <p className="mt-6 text-2xl font-black">{c.Fee} <span className="text-sm font-medium">per player</span></p>
    <p className="mt-2 text-sm leading-6 text-slate-300">{c.CourtFees}</p>
    <p className="mt-4 border-l-2 border-white pl-4 text-sm font-semibold leading-6">{c.Terms}</p>
   </div>
   <div className="self-start rounded-2xl border border-white/15 bg-black p-5 sm:p-8">
    <h3 className="text-xl font-extrabold uppercase">Camp registration</h3>
    {!open?<p className="mt-4">Registration is closed.</p>:receipt?<div role="status" className="mt-5 space-y-4"><p>Registration received. Save your reference <strong>{receipt}</strong>.</p><p>Your place is pending confirmation from Tuwin.</p>{notice&&<p>{notice} <a className="underline" href="https://wa.me/94784162429">Contact Tuwin</a></p>}</div>:
    <form onSubmit={register} className="mt-4 grid gap-4 text-sm font-semibold">
     <p>{c.Capacity}</p>
     <p className="font-normal leading-6 text-slate-300">One form per child. Tuwin will contact you to confirm availability. No payment is taken here.</p>
     <input hidden name="website" autoComplete="off"/>
     <label>Parent or guardian name<input name="guardian" required maxLength={90} autoComplete="name" className={input}/></label>
     <label>Parent email<input type="email" name="email" required maxLength={200} autoComplete="email" className={input}/></label>
     <label>Parent WhatsApp number<input type="tel" name="phone" required maxLength={26} autoComplete="tel" className={input}/></label>
     <div className="grid gap-4 sm:grid-cols-2"><label>Player’s first name<input name="player" required maxLength={60} autoComplete="off" className={input}/></label>
     <label>Playing level<select required name="level" defaultValue="" className={input}><option value="" disabled>Select level</option><option>Beginner</option><option>Intermediate</option><option>Competitive</option></select></label></div>
     <label className="flex gap-3 font-normal leading-5"><input type="checkbox" required value="yes" name="consent" className="mt-1 size-4 shrink-0"/>I’m the player’s parent or guardian. I understand that at least 2 players must register for the camp to run. I agree to the coaching fee and separate court charges, and consent to TH Coaching using these details to manage registration and contact me.</label>
     {error&&<p role="alert" className="text-red-300">{error}</p>}
     <button disabled={busy} className="min-h-12 rounded-full bg-white px-4 font-black uppercase tracking-wider text-black disabled:opacity-60">{busy?'Submitting…':'Submit registration'}</button>
    </form>}
   </div>
 </section>;
}