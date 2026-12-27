'use client';
import Link from 'next/link';
import { useState, useEffect, useRef, type FormEvent } from 'react';
import { getPackages, money, venuePackageFee, type CoachingSettings } from '@/lib/coaching';
const wa = (message = '') => 'https://wa.me/94784162429' + (message ? '?text=' + encodeURIComponent(message) : '');
const waPath = "M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93a7.898 7.898 0 0 0-2.327-5.607M7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.25a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.1-1.17-.578-1.353-.646-.182-.067-.315-.1-.445.1-.133.197-.513.646-.627.775-.116.133-.232.148-.43.05-1.17-.578-1.94-1.033-2.717-2.328-.205-.353.205-.329.59-1.096.067-.133.033-.247-.017-.346-.05-.1-.445-1.076-.61-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.197-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.1.133 1.398 2.137 3.39 2.997.473.205.842.327 1.129.418.474.151.905.129 1.246.078.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.047-.084-.18-.133-.38-.232";
export function WhatsAppLink({ compact = false, message = '', label = 'WhatsApp' }: { compact?: boolean; message?: string; label?: string }) {
  return <a href={wa(message)} target="_blank" rel="noopener noreferrer" aria-label="Contact Tuwin on WhatsApp" className={'inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] font-bold text-[#071c0e] transition hover:bg-[#42e67d] ' + (compact ? 'px-3 py-2 text-xs' : 'px-5 py-3 text-sm')}>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" width="18" height="18" aria-hidden="true"><path d={waPath}/></svg>{label}
  </a>;
}
type ChatSource={title:string;url:string};
type ChatMessage={role:'assistant'|'visitor';text:string;officialSources?:ChatSource[]};
const buttonClass = 'mt-5 inline-flex w-full items-center justify-center rounded-full border border-cyan-accent px-4 py-3 text-sm font-bold text-cyan-accent hover:bg-cyan-accent hover:text-black';
export default function CoachingServices({ settings }: { settings: CoachingSettings }) {
  const strength = [{name:'Single session',price:settings.StrengthSingleFee},{name:'4 sessions / month',price:settings.StrengthFourFee},{name:'8 sessions / month',price:settings.StrengthEightFee}];
  const credentials = [settings.StrengthISSACredential, settings.StrengthSports3DCredential, settings.StrengthAntiDopingCredential, settings.StrengthProfessionalExperience];
  const online = [{weeks:4,price:settings.OnlineFourFee},{weeks:8,price:settings.OnlineEightFee},{weeks:12,price:settings.OnlineTwelveFee}];
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [messages,setMessages] = useState<ChatMessage[]>([{role:'assistant',text:'Hi! Ask about Tuwin’s squash career, coaching experience, packages or booking. I use information published on this site.'}]);
  const [busy,setBusy]=useState(false);
  const messagesEnd=useRef<HTMLDivElement>(null);
  const inFlight=useRef(false);
  useEffect(()=>{if(open)messagesEnd.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[messages,busy,open]);
  async function reply(input:string){
    const q=input.toLowerCase();
    const link=(text:string,title:string,url:string)=>({text,officialSources:[{title,url}]});
    if (/\b(racquets?|rackets?|grips?|shoes?|equipment|gear|pro shop|strings?)\b/.test(q) && !/grip technique|how to hold/.test(q)) return link('Browse rackets, grips, indoor shoes and accessories. Choose an item to ask Tuwin about stock and the current price on WhatsApp.','Squash Pro Shop','#pro-shop');
    const profile=(text:string)=>link(text,'Explore Tuwin’s profile','/');
    const about='Tuwin Herath is a Sri Lankan national team squash player, PSA professional and WSF Level 1 coach. ';
    const more='For more details, use Talk to Tuwin below.';
    if(/login|log in|portal|my (payment|balance|sessions|workouts)|password|sign.in/.test(q))return link('Once Tuwin activates your account, use your registered email to receive a sign-in code. Your sessions, payments and workouts are private.','Client login','/coaching/portal');
    if(/rank/.test(q)){
      const data=await fetch('/api/rankings').then(r=>r.json());
      const rows=(data.rankings||[]).filter((r:{date:string;ranking:number})=>Number.isFinite(Date.parse(r.date))&&r.ranking>0);
      const last=rows.at(-1);
      return link(last&&!/best|highest|peak|high\b/.test(q)?'Latest ranking listed on this website: #'+last.ranking+' on '+last.date+'. Check PSA for the latest official ranking.':'Check the PSA rankings for verified ranking information.','PSA rankings','https://www.psasquashtour.com/rankings/');
    }
    if (/\b(away|on tour|travel|remote support|training plan|reschedul\w*|absen\w*|foc)\b/.test(q) && /junior|child|kid|parent|guardian|coaching|session|training|away|on tour|foc/.test(q)) return link(settings.JuniorTravelPolicy+'\n\n'+settings.JuniorRemoteSupportPolicy, 'Junior coaching travel policy','#junior-travel-policy');
    if(/tournament|result|match history|competition|podium/.test(q)){
      const d=await fetch('/api/tournaments').then(r=>r.json());
      const upcoming=/next|upcoming|future/.test(q);
      type EventRow={name:string;startDate:string;finishedPosition:string;status:string};
      const events:EventRow[]=(d.tournaments||[]).filter((e:EventRow)=>Number.isFinite(Date.parse(e.startDate))&&!/withdraw|cancel/.test(e.status)&&(upcoming?Date.parse(e.startDate)>Date.now():Date.parse(e.startDate)<=Date.now()&&e.finishedPosition&&!/^(?:-|tbd|n\/a)$/i.test(e.finishedPosition)));
      const lines=events.sort((a,b)=>(Date.parse(a.startDate)-Date.parse(b.startDate))*(upcoming?1:-1)).slice(0,3).map(e=>e.name+' ('+e.startDate+')'+(upcoming?'':' — '+e.finishedPosition));
      return link(lines.length?lines.join('\n'):'Check the tournament page for published dates and results.','View tournaments','/tournaments');
    }
    if(/career|achievement|highlights|milestone/.test(q)){
      const d=await fetch('/api/career-highlights').then(r=>r.json());
      const lines=(d.highlights||[]).filter((r:{year:string})=>Number(r.year)<=Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Asia/Colombo'}).format(new Date()))).sort((a:{year:string},b:{year:string})=>Number(b.year)-Number(a.year)).slice(0,4).map((r:{year:string;title:string})=>r.year+' — '+r.title);
      return profile(about+'\n\n'+(lines.join('\n')||settings.EliteExperience));
    }
    if(/qualif|certif|credential|\bissa\b|sports\s*3d|\bwada\b|anti.doping|crossfit ceylon|kaizen fitness/.test(q)||(/strength|conditioning|fitness/.test(q)&&/experience|background|coach(ed)? (at|before)/.test(q)))return link('Squash: WSF Level 1 coach.\n\nStrength & conditioning:\n'+credentials.join('\n'),'Coaching credentials','#strength-conditioning');
    if(/experience|champion|mentor|shanghai|gaultier|\bcoll\b|trained with|who coached|coaches|coached by/.test(q))return profile(settings.EliteExperience+'\n\n'+settings.JuniorExperience);
    if(/book|schedule|availab|cancel|reschedule|court|travel|payment|when can|how long/.test(q))return link('Request a preferred time for a 60-minute squash session. Tuwin confirms availability before payment. Maximum 2 hours daily, 6 hours weekly across 3 days. Package prices depend on the selected court location; court rental is paid separately. Cancel at least 24 hours ahead to avoid a late charge. For online or fitness coaching, use WhatsApp.','Request a time','#booking');
    if(/online|remote|workout|nutrition|meal|progress call/.test(q))return link(online.map(p=>p.weeks+' weeks — '+money(Number(p.price))).join('\n')+'\nIncludes three workouts per week, nutrition guidance and a weekly one-to-one progress call.','Online coaching','#online-coaching');
    if(/strength|conditioning|fitness|gym|s&c/.test(q))return link(strength.map(p=>p.name+' — '+money(Number(p.price))).join('\n')+'\nIncludes nutrition support and meal guidelines. Arrange times on WhatsApp.','Strength & conditioning','#strength-conditioning');
    if(/junior|child|kid|buddy|sibling|trio|group|sparring|adult|beginner|recreational|squash|price|fee|rate|cost|package|lesson|coaching/.test(q)&&!/(who is|about tuwin|qualifica|biography)/.test(q)){
      const junior=/junior|child|kid|buddy|sibling|trio|group|sparring/.test(q);
      const packs=getPackages(settings).filter(p=>junior?p.program!=='adult'&&(!q.includes('sparring')||p.program==='junior-sparring')&&(!/buddy|sibling/.test(q)||p.program==='junior-buddy'):p.program==='adult');
      return link((junior?'Junior squash':'Adult recreational squash')+' · 60 minutes each\n'+packs.map(p=>p.name+(junior?'':' ('+p.sessions+')')+' — '+money(venuePackageFee(settings,p,'havelocks'))+' at Havelocks / '+money(venuePackageFee(settings,p,'cr'))+' at CR & FC / '+money(venuePackageFee(settings,p,'other'))+' at other courts'+(p.savingPercent!==undefined?' · Save '+p.savingPercent+'% on coaching vs. two individual packages':'')).join('\n')+'\nEstimated package totals, one session per day. Court rental separate.'+(junior?' A parent or guardian should request the session.':''), 'View packages',junior?'#junior-programme':'#rates');
    }
    if(/contact|whatsapp|phone|email|talk|reach/.test(q))return link('Message Tuwin directly for personal enquiries or to discuss training.','Talk to Tuwin',wa());
    if(/tuwin|herath|about|who is|bio|qualif|certif|background|nationality|tell me more|training|where is/.test(q))return profile(about+settings.EliteExperience+'\n\n'+settings.JuniorExperience);
    return profile('Ask about Tuwin’s background, career highlights, results, coaching packages or bookings. '+more);
  }
  async function submit(text:string){
    const value=text.trim().slice(0,500);if(!value||inFlight.current)return;
    inFlight.current=true;setBusy(true);setQuery('');
    setMessages(prev=>[...prev.slice(-18),{role:'visitor',text:value}]);
    try{const result=await reply(value);setMessages(prev=>[...prev,{role:'assistant',...result}]);}
    catch{setMessages(prev=>[...prev,{role:'assistant',text:'I couldn’t load that record. You can view Tuwin’s profile or contact him on WhatsApp.',officialSources:[{title:'Profile',url:'/'}]}]);}
    finally{setBusy(false);inFlight.current=false;}
  }
  function send(e:FormEvent<HTMLFormElement>){e.preventDefault();submit(query);}
  return <>
    <section id="strength-conditioning" className="mt-12 scroll-mt-8 border-t border-white/10 pt-10">
      <h2 className="text-2xl font-black uppercase tracking-wide sm:text-3xl">Strength & conditioning</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-slate-300">Individual coaching to develop strength, mobility, conditioning and sport-specific performance, with training tailored to your goals and experience, plus meal guidelines and nutrition support.</p>
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-accent">Coaching qualifications & experience</h3>
        <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {credentials.map((credential, index)=><li key={index} className="flex items-start gap-3 text-sm leading-relaxed text-slate-200 sm:text-base"><span aria-hidden="true" className="mt-1 shrink-0 font-black text-cyan-accent">✓</span><span className="min-w-0">{credential}</span></li>)}
        </ul>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">{strength.map(p=><article key={p.name} className="flex flex-col rounded-2xl border border-white/15 bg-white/5 p-6"><h3 className="text-xl font-bold">{p.name}</h3><p className="mt-4 text-3xl font-black text-cyan-accent">{money(Number(p.price))}</p><p className="mt-2 text-sm text-slate-400">Strength & conditioning coaching</p><a className={buttonClass} href={wa('Hi Tuwin, I would like to enquire about strength & conditioning: '+p.name+' ('+money(Number(p.price))+').')} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a></article>)}</div>
      <p className="mt-4 text-sm text-slate-300">Session times and training location are arranged directly with Tuwin, subject to his coaching availability.</p>
    </section>
    <section id="online-coaching" className="mt-12 scroll-mt-8 border-t border-white/10 pt-10">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-black uppercase tracking-wide sm:text-3xl">Online coaching</h2><p className="mt-3 max-w-3xl leading-relaxed text-slate-300">A structured training programme wherever you are, with regular feedback and accountability.</p></div><Link href="/coaching/portal" className="inline-flex rounded-full bg-cyan-accent px-5 py-3 text-sm font-bold text-black hover:bg-white">Client Login</Link></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{['3 personalised workouts per week','Meal guidelines and nutrition support','Weekly one-to-one progress call','Private workout and progress tracking'].map(x=><div key={x} className="rounded-xl border border-white/10 bg-[#111c2b] p-4 text-sm font-semibold text-white"><span aria-hidden="true" className="mr-2 text-cyan-accent">✓</span>{x}</div>)}</div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">{online.map(p=><article key={p.weeks} className="flex flex-col rounded-2xl border border-white/15 bg-white/5 p-6"><h3 className="text-xl font-bold">{p.weeks}-week programme</h3><p className="mt-4 text-3xl font-black text-cyan-accent">{money(Number(p.price))}</p><p className="mt-2 text-sm text-slate-400">{p.weeks*3} planned workouts · {p.weeks} weekly progress calls</p><a className={buttonClass} href={wa('Hi Tuwin, I would like to join the '+p.weeks+'-week online coaching programme ('+money(Number(p.price))+').')} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a></article>)}</div>
    </section>
    <div className="fixed bottom-20 right-5 z-[60] flex flex-col items-end gap-2">
      {open&&<aside aria-label="Coaching chatbot" className="mb-1 flex max-h-[calc(100dvh-10rem)] w-[min(360px,calc(100vw-40px))] flex-col overflow-hidden rounded-2xl border border-cyan-accent/30 bg-[#111c2b] shadow-2xl"><header className="flex items-center justify-between border-b border-white/10 p-4"><div><h2 className="font-bold">Coaching assistant</h2><p className="text-xs text-slate-400">Coaching & player profile</p></div><button type="button" aria-label="Close coaching assistant" className="rounded p-2 text-xl" onClick={()=>setOpen(false)}>×</button></header><div aria-live="polite" className="max-h-80 min-h-0 flex-1 space-y-3 overflow-auto p-4">{messages.map((m,i)=><div key={i} className={'rounded-xl px-3 py-2 text-sm leading-relaxed '+(m.role==='visitor'?'ml-8 bg-cyan-accent/15 text-white':'mr-5 bg-white/10 text-slate-200')}><p className="whitespace-pre-wrap break-words">{m.text}</p>{!!m.officialSources?.length&&<div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-white/10 pt-2">{m.officialSources.map(s=><a key={s.url} className="text-xs text-cyan-accent underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>)}</div>}</div>)}{busy&&<p role="status" className="mr-5 rounded-xl bg-white/10 px-3 py-2 text-sm text-slate-300">Checking published details…</p>}<div ref={messagesEnd}/></div><div className="flex flex-wrap gap-2 px-4 pb-3">{['About Tuwin','Career highlights','Coaching rates','Junior coaching','Online coaching'].map(q=><button type="button" disabled={busy} onClick={()=>submit(q)} key={q} className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:border-cyan-accent disabled:opacity-50">{q}</button>)}</div><form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3"><input aria-label="Ask about coaching" maxLength={500} disabled={busy} className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#080d14] p-2 text-sm" placeholder="Ask a question…" value={query} onChange={e=>setQuery(e.target.value)}/><button className="rounded-lg bg-cyan-accent px-3 font-bold text-black disabled:opacity-50" type="submit" disabled={busy||!query.trim()}>{busy?'…':'Send'}</button></form><div className="border-t border-white/10 p-3"><p className="mb-2 text-[11px] leading-snug text-slate-400">Please keep personal and payment details out of chat.</p><WhatsAppLink compact label="Talk to Tuwin"/></div></aside>}
      <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="rounded-full bg-cyan-accent px-4 py-3 text-sm font-bold text-black shadow-lg hover:bg-white">{open?'Close chat':'Chat with coaching assistant'}</button>
      <WhatsAppLink compact/>
    </div>
  </>;
}
