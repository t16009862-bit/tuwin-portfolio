'use client';
import {useEffect,useState,useRef,type FormEvent} from 'react';
import {defaultCoaching,getPackages,parseCoachingSettings,courtVenues,venuePackageFee,type CourtVenue} from '@/lib/coaching';
import {ledgerMoney,portalDate,squashPackageStats,squashStats,type ClientData,type ClientProfile,type SquashPayment,type SquashPackage,type SquashSession} from '@/lib/portal-types';
import {receiptNumber,whatsAppReceiptUrl} from '@/lib/payment-receipt';
const field='mt-1.5 w-full rounded-lg border border-white/15 bg-[#0d1723] px-3 py-2.5 text-white outline-none focus:border-cyan-accent [color-scheme:dark]';
const panel='rounded-2xl border border-white/10 bg-[#101923] p-5 sm:p-6';
const primary='rounded-lg bg-cyan-accent px-4 py-2.5 text-sm font-bold text-black hover:bg-white disabled:opacity-50';
const secondary='rounded-lg border border-white/20 px-3 py-2 text-sm font-bold text-slate-200 hover:border-cyan-accent disabled:opacity-50';
const values=(e:FormEvent<HTMLFormElement>)=>Object.fromEntries(new FormData(e.currentTarget));
type Mutate=(action:string,body:Record<string,unknown>,notice?:string)=>Promise<void>;
function Label({children}:{children:React.ReactNode}){return <label className="block text-sm font-semibold text-slate-200">{children}</label>;}
function Metric({label,value}:{label:string;value:string|number}){return <div className="rounded-xl border border-white/10 bg-[#101923] p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-2 break-words text-xl font-black text-white sm:text-2xl">{value}</p></div>;}
function PackageForm({p,busy,mutate}:{p?:SquashPackage;busy:boolean;mutate:Mutate}){
 const [settings,setSettings]=useState(defaultCoaching),[name,setName]=useState(p?.name||''),[sessions,setSessions]=useState(String(p?.sessions||1)),[fee,setFee]=useState(p?String(p.feeMinor/100):'');
 const [preset,setPreset]=useState('custom'),[venue,setVenue]=useState<CourtVenue>('havelocks'),[days,setDays]=useState(1),[ratesReady,setRatesReady]=useState(false);
 useEffect(()=>{if(p)return;let active=true;fetch('/api/coaching',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(r=>{const s=parseCoachingSettings(r?.settings);if(active&&s){setSettings(s);setRatesReady(true);}}).catch(()=>{});return()=>{active=false;};},[p]);
 const packages=[...getPackages(settings).map(x=>({...x,courtBased:true})),...([1,4,8] as const).map((n,i)=>({key:'strength-'+n,name:'Strength & conditioning — '+n+' session'+(n===1?'':'s'),sessions:n,fee:Number([settings.StrengthSingleFee,settings.StrengthFourFee,settings.StrengthEightFee][i]),courtBased:false,program:'strength'})),...([4,8,12] as const).map((n,i)=>({key:'online-'+n,name:'Online coaching — '+n+' weeks',sessions:n*3,fee:Number([settings.OnlineFourFee,settings.OnlineEightFee,settings.OnlineTwelveFee][i]),courtBased:false,program:'online'}))];
 const selected=packages.find(x=>x.key===preset);
 function selectPreset(key:string){setPreset(key);const x=packages.find(v=>v.key===key);if(x){setName(x.program==='adult'?'Adult recreational · '+x.name:x.name);setSessions(String(x.sessions));setDays(x.sessions);setFee(String(x.courtBased?venuePackageFee(settings,x,venue):x.fee));}}
 function priceCourt(next:CourtVenue,nextDays:number){setVenue(next);setDays(nextDays);if(selected?.courtBased)setFee(String(venuePackageFee(settings,selected,next,nextDays)));}
 return <form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();mutate('squash-package',{...values(e),packageId:p?.id||''},p?'Package updated.':'Coaching package added.');}}>
 {!p&&<Label>Package preset (optional)<select className={field} value={preset} onChange={e=>selectPreset(e.target.value)}><option value="custom">Custom package</option>{ratesReady&&packages.map(x=><option key={x.key} value={x.key}>{x.program==='adult'?'Adult · ':''}{x.name} · {x.sessions} session{x.sessions===1?'':'s'}</option>)}</select></Label>}
 {!p&&!ratesReady&&<p className="text-xs text-slate-400">Fetching package rates. You can enter an agreed custom fee manually.</p>}
 {!p&&selected?.courtBased&&<div className="grid gap-3 sm:grid-cols-2"><Label>Court location<select className={field} value={venue} onChange={e=>priceCourt(e.target.value as CourtVenue,days)}>{courtVenues.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></Label><Label>Coaching days<input className={field} type="number" min={1} max={selected.sessions} value={days} onChange={e=>priceCourt(venue,Math.max(1,Math.min(selected.sessions,Number(e.target.value)||1)))}/></Label></div>}
 <Label>Package name<input className={field} name="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={120} placeholder="e.g. Junior coaching — 4 sessions"/></Label>
 <div className="grid gap-3 sm:grid-cols-3"><Label>Sessions<input className={field} name="sessions" type="number" min={1} max={100} value={sessions} onChange={e=>{setSessions(e.target.value);setPreset('custom');}} required/></Label><Label>Agreed total (LKR)<input className={field} name="fee" type="number" min="0" max="9999999" step=".01" value={fee} onChange={e=>setFee(e.target.value)} required/></Label><Label>Start date<input className={field} name="startDate" type="date" defaultValue={p?.startDate||portalDate()} required/></Label></div>
 <p className="text-xs text-slate-400">Confirm the agreed package total before saving. Court rental, where applicable, is separate.</p>
 <button className={primary} type="submit" disabled={busy}>{p?'Save package':'Add package'}</button>
 </form>;
}
function SessionForm({p,s,busy,mutate}:{p:SquashPackage;s?:SquashSession;busy:boolean;mutate:Mutate}){
 return <form className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();mutate('squash-session',{...values(e),packageId:p.id,sessionId:s?.id||''},s?'Session updated.':'Session recorded.');}}>
 <div className="grid gap-3 sm:grid-cols-3"><Label>Session date<input className={field} type="date" name="date" required defaultValue={s?.date||portalDate()}/></Label><Label>Time (optional)<input className={field} type="time" name="time" defaultValue={s?.time||''}/></Label><Label>Status<select className={field} name="status" defaultValue={s?.status||'scheduled'}><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></Label></div>
 <Label>Session notes (visible to client)<textarea className={field} name="notes" rows={2} maxLength={2000} defaultValue={s?.notes||''} placeholder="Focus, feedback or attendance notes"/></Label>
 <button className={primary} type="submit" disabled={busy}>{s?'Save session':'Record session'}</button>
 </form>;
}
function PaymentReceiptControls({payment,client,coach,busy,mutate}:{payment:SquashPayment;client:ClientProfile;coach:boolean;busy:boolean;mutate:Mutate}){
 const r=payment.receipt,wa=coach?whatsAppReceiptUrl(client.phone,payment):'';
 const [expiredAttempt,setExpiredAttempt]=useState<string|null>(null);
 useEffect(()=>{
  if(r?.delivery!=='sending'||!r.attemptId||!r.attemptAt)return;
  const timer=setTimeout(()=>setExpiredAttempt(r.attemptId!),Math.max(0,120000-(Date.now()-Date.parse(r.attemptAt))));
  return()=>clearTimeout(timer);
 },[r?.delivery,r?.attemptId,r?.attemptAt]);
 const stale=r?.delivery==='sending'&&expiredAttempt===r.attemptId;
 const status=!r?'Not issued':r.delivery==='sent'?'Email sent':r.delivery==='failed'?'Email failed':r.delivery==='unknown'||stale?'Delivery unconfirmed':r.delivery==='sending'?'Sending email':'Email pending';
 return <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
 {r&&<p className="break-all text-xs text-slate-400">Receipt: {receiptNumber(payment)}</p>}
 {coach&&!payment.voided&&<p className={'text-xs font-semibold '+(r?.delivery==='sent'?'text-emerald-300':r?.delivery==='failed'||r?.delivery==='unknown'||stale?'text-amber-200':'text-slate-300')}>{status}</p>}
 <div className="flex flex-wrap gap-2">
 {r&&<a href={'/api/coaching/portal/receipt?client='+encodeURIComponent(client.id)+'&payment='+encodeURIComponent(payment.id)} target="_blank" rel="noopener noreferrer" className={secondary}>View receipt</a>}
 {coach&&!payment.voided&&(!r||r.delivery==='pending'||r.delivery==='failed'||r.delivery==='unknown'||stale)&&<button type="button" className={secondary} disabled={busy} onClick={()=>{if(window.confirm((r?'Retry sending the existing payment receipt to ':'Email a receipt for this recorded payment to ')+client.email+'?'+(r?.delivery==='unknown'||stale?' The earlier email may already have arrived.':'')))mutate('squash-email-receipt',{paymentId:payment.id},'Receipt email requested.');}}>{r?'Retry email':'Email receipt'}</button>}
 {coach&&wa&&<a href={wa} target="_blank" rel="noopener noreferrer" className={secondary}>Share via WhatsApp</a>}
 </div>
 {coach&&r&&!payment.voided&&!wa&&<p className="text-xs text-slate-400">Add the client’s international WhatsApp number in their profile to enable sharing.</p>}
 </div>;
}
function PackageCard({p,data,client,coach,busy,mutate}:{p:SquashPackage;data:ClientData;client:ClientProfile;coach:boolean;busy:boolean;mutate:Mutate}){
 const s=squashPackageStats(data,p),sessions=data.squashSessions.filter(x=>x.packageId===p.id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)),payments=data.squashPayments.filter(x=>x.packageId===p.id).sort((a,b)=>(b.date+b.createdAt).localeCompare(a.date+a.createdAt));
 const [method,setMethod]=useState('Bank transfer');
 const request=useRef<{key:string;id:string}|null>(null);
 function confirmPayment(action:string,body:Record<string,unknown>){
  const payload={...body,packageId:p.id};
  const key=JSON.stringify([action,payload]);
  if(!request.current||request.current.key!==key||payments.some(x=>x.id===request.current?.id))request.current={key,id:crypto.randomUUID()};
  mutate(action,{...payload,requestId:request.current.id},'Payment recorded.');
 }
 function change(session:SquashSession,status:SquashSession['status']){mutate('squash-session',{packageId:p.id,sessionId:session.id,date:session.date,time:session.time,notes:session.notes,status},status==='completed'?'Session marked complete.':'Session status updated.');}
 return <article className={panel+' space-y-5'}>
 <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold text-cyan-accent">Started {p.startDate}</p><h3 className="mt-1 break-words text-xl font-black">{p.name}</h3><p className="mt-1 text-sm text-slate-400">{p.sessions} session{p.sessions===1?'':'s'} · {ledgerMoney(p.feeMinor)}</p></div><span className={'rounded-full px-3 py-1 text-xs font-bold '+(s.due?'bg-amber-400/15 text-amber-200':'bg-emerald-400/15 text-emerald-200')}>{s.status}</span></div>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Completed" value={s.completed+'/'+p.sessions}/><Metric label="Remaining" value={s.remaining}/><Metric label="Paid" value={ledgerMoney(s.paid)}/><Metric label="Outstanding" value={ledgerMoney(s.due)}/></div>
 <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Sessions completed" aria-valuenow={s.completed} aria-valuemin={0} aria-valuemax={p.sessions}><div className="h-full rounded-full bg-cyan-accent" style={{width:(s.completed/p.sessions*100)+'%'}}/></div>
 {coach&&<div className="space-y-3"><details><summary className="cursor-pointer text-sm font-bold text-cyan-accent">Edit package details</summary><PackageForm key={p.id+p.name+p.sessions+p.feeMinor+p.startDate} p={p} busy={busy} mutate={mutate}/></details>
 <div className="flex flex-wrap items-center gap-2"><button className="rounded-lg border border-red-400/40 px-3 py-2 text-sm font-bold text-red-300 hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-50" type="button" disabled={busy||sessions.length>0||payments.length>0} onClick={()=>{if(window.confirm('Delete this package: '+p.name+' ('+p.sessions+' sessions, '+ledgerMoney(p.feeMinor)+', started '+p.startDate+')? This removes the package and its outstanding balance for '+client.name+'. This cannot be undone.'))mutate('squash-delete-package',{packageId:p.id},'Package deleted.');}}>Delete package</button>{(sessions.length>0||payments.length>0)&&<p className="text-xs text-slate-400">Packages with session or payment history cannot be deleted.</p>}</div></div>}
 <section className="border-t border-white/10 pt-4"><h4 className="text-lg font-bold">Sessions</h4><p className="mt-1 text-sm text-slate-400">{s.scheduled} scheduled · {s.available} not yet scheduled</p>
 {sessions.length===0?<p className="mt-4 text-sm text-slate-400">No sessions recorded yet.</p>:<div className="mt-3 space-y-2">{sessions.map(x=><div key={x.id} className="rounded-xl border border-white/10 bg-[#0d1723] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="font-semibold">{x.date}{x.time?' · '+x.time:''}</div><span className={'text-xs font-bold uppercase '+(x.status==='completed'?'text-emerald-300':x.status==='cancelled'?'text-slate-400':'text-cyan-accent')}>{x.status}</span></div>{x.notes&&<p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">{x.notes}</p>}{coach&&<div className="mt-3 flex flex-wrap gap-2">{x.status==='scheduled'&&x.date<=portalDate()&&<button className={primary} disabled={busy} type="button" onClick={()=>change(x,'completed')}>Mark complete</button>}{x.status!=='scheduled'&&<button className={secondary} disabled={busy} type="button" onClick={()=>change(x,'scheduled')}>Reopen</button>}{x.status!=='cancelled'&&<button className={secondary} disabled={busy} type="button" onClick={()=>change(x,'cancelled')}>Cancel</button>}</div>}{coach&&<details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-slate-300">Edit details</summary><SessionForm key={x.id+x.updatedAt} p={p} s={x} busy={busy} mutate={mutate}/></details>}</div>)}</div>}
 {coach&&s.available>0&&<details className="mt-4"><summary className="cursor-pointer text-sm font-bold text-cyan-accent">Record a session</summary><SessionForm key={sessions.length} p={p} busy={busy} mutate={mutate}/><p className="mt-2 text-xs text-slate-400">This records attendance or an arranged session only. It does not reserve a calendar slot.</p></details>}
 </section>
 <section className="border-t border-white/10 pt-4"><h4 className="text-lg font-bold">Payment history</h4>
 {payments.length===0?<p className="mt-3 text-sm text-slate-400">No payments recorded yet.</p>:<div className="mt-3 space-y-2">{payments.map(x=><div key={x.id} className="rounded-xl border border-white/10 bg-[#0d1723] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className={'font-bold '+(x.voided?'line-through text-slate-400':'text-white')}>{ledgerMoney(x.amountMinor)}</p><p className="text-xs text-slate-400">{x.date} · {x.method}{x.voided?' · Voided':''}</p></div>{coach&&!x.voided&&<button className={secondary} type="button" disabled={busy} onClick={()=>{if(window.confirm('Void this payment record? The outstanding balance will be recalculated.'))mutate('squash-void-payment',{packageId:p.id,paymentId:x.id},'Payment record voided.');}}>Void record</button>}</div>{x.reference&&<p className="mt-2 break-words text-sm text-slate-300">Reference: {x.reference}</p>}<PaymentReceiptControls payment={x} client={client} coach={coach} busy={busy} mutate={mutate}/></div>)}</div>}
 {coach&&s.due>0&&<details className="mt-4"><summary className="cursor-pointer text-sm font-bold text-cyan-accent">Record payment / mark paid</summary><form key={payments.length+'-'+s.due} className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();const body=values(e);if(window.confirm('Confirm this payment has been received? A receipt will be emailed to '+client.email+'.'))confirmPayment('squash-payment',body);}}><div className="grid gap-3 sm:grid-cols-3"><Label>Amount received (LKR)<input className={field} name="amount" type="number" min=".01" step=".01" max={s.due/100} required defaultValue={s.due/100}/></Label><Label>Date received<input className={field} type="date" name="date" max={portalDate()} defaultValue={portalDate()} required/></Label><Label>Method<select className={field} name="method" value={method} onChange={e=>setMethod(e.target.value)}><option>Bank transfer</option><option>Cash</option><option>Other</option></select></Label></div><Label>Reference (optional)<input className={field} name="reference" maxLength={120} placeholder="Receipt or payment reference"/></Label><div className="flex flex-wrap gap-2"><button className={primary} type="submit" disabled={busy}>Record payment</button><button className={secondary} type="button" disabled={busy} onClick={()=>{if(window.confirm('Confirm receipt of '+ledgerMoney(s.due)+' today by '+method+'? A receipt will be emailed to '+client.email+'.'))confirmPayment('squash-mark-paid',{method});}}>Mark balance paid</button></div><p className="text-xs text-slate-400">Records money already received and automatically emails a receipt. This does not charge the client.</p></form></details>}
 </section></article>;
}
export default function SquashLedger({data,client,coach,busy,mutate}:{data:ClientData;client:ClientProfile;coach:boolean;busy:boolean;mutate:Mutate}){
 const s=squashStats(data);
 return <section className="space-y-4"><div><h3 className="text-xl font-black">Packages & payments</h3><p className="mt-1 text-sm text-slate-400">{coach?'Manage packages, attendance and funds received.':'Your assigned packages, sessions and payments recorded by your coach.'}</p></div>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Sessions completed" value={s.completed+'/'+s.total}/><Metric label="Sessions remaining" value={s.remaining}/><Metric label="Total paid" value={ledgerMoney(s.paid)}/><Metric label="Total outstanding" value={ledgerMoney(s.due)}/></div>
 {coach&&<details className={panel} open={data.squashPackages.length===0||undefined}><summary className="cursor-pointer text-lg font-bold">Add coaching package</summary><PackageForm key={data.squashPackages.length} busy={busy} mutate={mutate}/></details>}
 {data.squashPackages.length===0&&<p className="text-sm text-slate-400">{coach?'Assign a package to begin tracking this client.':'Your coach has not added any packages yet.'}</p>}
 {[...data.squashPackages].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(p=><PackageCard key={p.id} p={p} data={data} client={client} coach={coach} busy={busy} mutate={mutate}/>)}
 </section>;
}
