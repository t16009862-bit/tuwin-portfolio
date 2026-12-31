'use client';
import InstallApp from './InstallApp';
import {whatsappLink} from '@/lib/workout-message';
import Link from 'next/link';
import Image from 'next/image';
import SquashLedger from './SquashLedger';
import { Fragment,useState,useEffect,useRef,type FormEvent } from 'react';
import { emptyClientData,normalizeClientData,portalDate,progressStats,clientService,clientLabel,type ClientService,type ClientProfile,type ClientData,type Workout,type WorkoutLog,type WorkoutMove,type WorkoutPlan,type WorkoutSetResult,blankWorkoutMove,decodeWorkoutPlan,plannedSetCount,exerciseResultFor,exerciseProgress,MAX_LOGGED_SETS } from '@/lib/portal-types';
type User={role:'coach';name:string;email:string}|{role:'client';profile:ClientProfile};
type Reply={user?:User;clients?:ClientProfile[];client?:ClientProfile;data?:ClientData;ok?:boolean;message?:string;error?:string};
const API='/api/coaching/portal';
const field='mt-1.5 w-full rounded-lg border border-white/15 bg-[#0d1723] px-3 py-2.5 text-white outline-none focus:border-cyan-accent [color-scheme:dark]';
const panel='rounded-2xl border border-white/10 bg-[#101923] p-5 sm:p-6';
const primary='rounded-lg bg-cyan-accent px-4 py-2.5 text-sm font-bold text-black hover:bg-white disabled:opacity-50';
const secondary='rounded-lg border border-white/20 px-4 py-2.5 text-sm font-bold text-slate-200 hover:border-cyan-accent disabled:opacity-50';
const values=(e:FormEvent<HTMLFormElement>)=>Object.fromEntries(new FormData(e.currentTarget));
async function call(url:string,init?:RequestInit):Promise<Reply>{
  const response=await fetch(url,{cache:'no-store',credentials:'same-origin',...init});
  let data:Reply;try{data=await response.json();}catch{throw Error('Could not reach the portal. Try again.');}
  if(!response.ok)throw Error(data.error||'Request could not be completed.');return data;
}
const post=(body:Record<string,unknown>)=>call(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
function Label({children}:{children:React.ReactNode}){return <label className="block text-sm font-semibold text-slate-200">{children}</label>;}
function Metric({label,value}:{label:string;value:string|number}){return <div className="rounded-xl border border-white/10 bg-[#101923] p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-2 text-3xl font-black text-white">{value}</p></div>;}
function ProgrammeFields({client}:{client?:ClientProfile}){const [service,setService]=useState<ClientService>(client?clientService(client):'squash');return <><Label>Coaching service<select name="service" className={field} value={service} onChange={e=>setService(e.target.value as ClientService)}><option value="squash">Squash coaching</option><option value="online">Online coaching</option><option value="both">Squash + online coaching</option></select></Label>{service!=='squash'&&<Label>Online programme<select name="weeks" defaultValue={client?.weeks||4} className={field}><option value="4">4 weeks</option><option value="8">8 weeks</option><option value="12">12 weeks</option></select></Label>}</>;}
export default function Portal(){
  const [user,setUser]=useState<User|null>(null),[clients,setClients]=useState<ClientProfile[]>([]),[client,setClient]=useState<ClientProfile|null>(null),[data,setData]=useState<ClientData>(emptyClientData);
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [email,setEmail]=useState(''),[otp,setOtp]=useState(''),[sent,setSent]=useState(false),[editing,setEditing]=useState<Workout|null>(null),[filter,setFilter]=useState('');
  const [tab,setTab]=useState<'workouts'|'financial'>('workouts');
  const coach=user?.role==='coach';
  const visibleClients=clients.filter(c=>!c.deletedAt),deletedClients=clients.filter(c=>c.deletedAt);
  const today=portalDate();
  const stats=progressStats(data);
  const showError=(err:unknown)=>setError(err instanceof Error?err.message:'Unable to complete this action.');
  async function refresh(){const r=await call(API);setUser(r.user||null);setClients(r.clients||[]);if(r.client){setClient(r.client);setTab('workouts');}if(r.data)setData(normalizeClientData(r.data));}
  useEffect(()=>{refresh().catch(()=>{}).finally(()=>setLoading(false));},[]);
  async function perform(fn:()=>Promise<void>){if(busy)return;setBusy(true);setError('');setNotice('');try{await fn();}catch(err){showError(err);}finally{setBusy(false);}}
  async function login(e:FormEvent<HTMLFormElement>){e.preventDefault();await perform(async()=>{if(!sent){const r=await post({action:'send-code',email});setSent(true);setNotice(r.message||'Check your email.');}else{await post({action:'verify-code',email,code:otp});await refresh();setOtp('');setNotice('Signed in.');}});}
  async function choose(id:string){await perform(async()=>{const r=await call(API+'?client='+encodeURIComponent(id));setClient(r.client||null);setData(normalizeClientData(r.data||emptyClientData()));setEditing(null);setTab('financial');});}
  async function create(e:FormEvent<HTMLFormElement>){e.preventDefault();const body=values(e),form=e.currentTarget;await perform(async()=>{const r=await post({action:'create-client',...body});const list=await call(API);setClients(list.clients||[]);if(r.client){const detail=await call(API+'?client='+encodeURIComponent(r.client.id));setClient(detail.client||null);setData(normalizeClientData(detail.data||emptyClientData()));setEditing(null);setTab('financial');}form.reset();setNotice('Client activated. They can now request a sign-in code using their registered email.');});}
  async function updateProfile(e:FormEvent<HTMLFormElement>){e.preventDefault();const body=values(e);await perform(async()=>{const r=await post({action:'update-client',...body,active:body.active==='on',whatsappOptIn:body.whatsappOptIn==='on',clientId:client?.id});if(r.client){setClient(r.client);}const list=await call(API);setClients(list.clients||[]);setNotice('Client profile updated.');});}
  async function deleteClient(target:ClientProfile){if(!window.confirm('Delete '+target.name+' ('+target.email+')? This removes the client from your list and disables their login. Their coaching records and receipts are retained in Deleted clients, where you can restore them.'))return;await perform(async()=>{const r=await post({action:'delete-client',clientId:target.id});setClients(r.clients||[]);if(client?.id===target.id){setClient(null);setData(emptyClientData());setEditing(null);setTab('workouts');}setNotice('Client deleted from your list. Login disabled; history retained.');});}
  async function restoreClient(target:ClientProfile){if(!window.confirm('Restore '+target.name+' to your client list? Their login stays disabled until you enable it in Manage client profile.'))return;await perform(async()=>{const r=await post({action:'restore-client',clientId:target.id});setClients(r.clients||[]);const detail=await call(API+'?client='+encodeURIComponent(target.id));setClient(detail.client||null);setData(normalizeClientData(detail.data||emptyClientData()));setEditing(null);setTab('financial');setNotice('Client restored. Login remains disabled until you enable it.');});}
  async function mutate(action:string,body:Record<string,unknown>,note='Saved.') {let ok=false;await perform(async()=>{const r=await post({action,clientId:client?.id,...body});if(r.data)setData(normalizeClientData(r.data));if(action==='save-workout'||(action==='delete-workout'&&editing?.id===body.workoutId))setEditing(null);setNotice(r.message||note);ok=true;});return ok;}
  async function upload(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,body=new FormData(form);body.set('clientId',client?.id||'');await perform(async()=>{const r=await call(API+'/upload',{method:'POST',body});if(r.data)setData(normalizeClientData(r.data));form.reset();setNotice('File uploaded privately.');});}
  async function signOut(){await perform(async()=>{await post({action:'logout'});setUser(null);setClient(null);setClients([]);setData(emptyClientData());setSent(false);setOtp('');setNotice('Signed out.');});}
  const noticeBlock=<>{error&&<p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}{notice&&<p role="status" className="rounded-xl border border-cyan-accent/30 bg-cyan-accent/10 p-3 text-sm text-cyan-200">{notice}</p>}</>;
  return <main className="min-h-screen bg-[#080d14] text-white">
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5"><div><Link href="/coaching" aria-label="Tuwin Herath coaching home" className="inline-flex min-h-11 items-center"><Image src="/th-monogram.svg" alt="" width={183} height={139} className="h-auto w-11 sm:w-12" /></Link><h1 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">{coach?'Coach dashboard':'Client portal'}</h1></div><div className="flex items-center gap-3"><Link href="/coaching" className="text-sm text-slate-300 hover:text-cyan-accent [@media(display-mode:standalone)]:hidden">Back to coaching</Link>{user&&<button type="button" disabled={busy} className={secondary} onClick={signOut}>Sign out</button>}</div></header>
      <InstallApp coach={!!coach}/>
      {loading?<p className="mt-8 text-slate-400">Loading your portal…</p>:!user?
        <div className="mx-auto mt-6 max-w-md"><div className={panel}><h2 className="text-2xl font-black">Sign in to your training</h2><p className="mt-2 text-sm leading-relaxed text-slate-300">Use your registered email. Your one-time code gives you access to your private sessions, payments, workouts and progress.</p><form onSubmit={login} className="mt-6 space-y-4"><Label>Email address<input className={field} type="email" required maxLength={254} autoComplete="email" value={email} readOnly={sent} onChange={e=>setEmail(e.target.value)}/></Label>{sent&&<Label>8-digit sign-in code<input className={field} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} required value={otp} onChange={e=>setOtp(e.target.value)}/></Label>}<button className={primary+' w-full'} type="submit" disabled={busy}>{busy?'Please wait…':sent?'Sign in':'Email me a sign-in code'}</button>{sent&&<div className="flex justify-between gap-2 text-sm"><button type="button" className="text-cyan-accent" disabled={busy} onClick={()=>{setSent(false);setOtp('');}}>Change email</button><button className="text-cyan-accent" type="button" disabled={busy} onClick={()=>perform(async()=>{const r=await post({action:'send-code',email});setNotice(r.message||'Check your email.');})}>Resend code</button></div>}</form><div className="mt-4 space-y-2">{noticeBlock}</div></div><p className="mt-4 text-center text-sm text-slate-400">New client? <a href="https://wa.me/94784162429" target="_blank" rel="noopener noreferrer" className="text-cyan-accent underline">Contact Tuwin to activate your account.</a></p></div>
      :<div className="mt-7 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-cyan-accent">{coach?'Coaching management':'Your training programme'}</p><h2 className="mt-2 text-3xl font-black">Welcome, {user.role==='coach'?'Tuwin':user.profile.name.split(' ')[0]}</h2><p className="mt-1 text-sm text-slate-400">{coach?'Manage squash sessions, payments, online training and client progress.':'View your sessions, payments and training plan.'}</p></div>{coach&&<Metric label="Active clients" value={visibleClients.filter(c=>c.active).length}/>}</div>
        <div className="space-y-2">{noticeBlock}</div>
        <div className={coach?'grid items-start gap-6 lg:grid-cols-[280px_1fr]':'space-y-6'}>
          {coach&&<aside className="space-y-4"><div className={panel}><h3 className="font-bold text-lg">Clients</h3><input aria-label="Find client" placeholder="Search clients" className={field} value={filter} onChange={e=>setFilter(e.target.value)}/><div className="mt-4 space-y-2 max-h-[420px] overflow-y-auto">{visibleClients.filter(c=>(c.name+' '+c.email).toLowerCase().includes(filter.toLowerCase())).map(c=><button key={c.id} type="button" disabled={busy} onClick={()=>choose(c.id)} className={'w-full rounded-xl border p-3 text-left transition '+(client?.id===c.id?'border-cyan-accent bg-cyan-accent/10':'border-white/10 hover:border-white/30')}><span className="block font-bold">{c.name}</span><span className="block text-xs text-slate-400">{clientLabel(c)} · {c.active?'Active':'Inactive'}</span></button>)}{visibleClients.length===0&&<p className="text-sm text-slate-400">No clients yet. Add your first client below.</p>}</div></div>
          <details className={panel} open={visibleClients.length===0||undefined}><summary className="cursor-pointer font-bold">Add client</summary><form onSubmit={create} className="mt-4 space-y-3"><Label>Full name<input name="name" maxLength={100} required className={field}/></Label><Label>Client email<input name="email" type="email" maxLength={254} required className={field}/></Label><Label>Phone / WhatsApp (optional)<input name="phone" type="tel" maxLength={40} className={field}/></Label><ProgrammeFields/><Label>Start date<input name="startDate" type="date" defaultValue={today} required className={field}/></Label><button disabled={busy} className={primary+' w-full'} type="submit">Create client & enable login</button></form></details>
          {deletedClients.length>0&&<details className={panel}><summary className="cursor-pointer font-bold">Deleted clients ({deletedClients.length})</summary><p className="mt-2 text-xs text-slate-400">Login disabled; coaching records and receipts retained.</p><div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">{deletedClients.filter(c=>(c.name+' '+c.email).toLowerCase().includes(filter.toLowerCase())).map(c=><div key={c.id} className="rounded-xl border border-white/10 p-3"><p className="break-words font-bold">{c.name}</p><p className="break-all text-xs text-slate-400">{c.email}</p><button type="button" disabled={busy} className={secondary+' mt-2'} onClick={()=>restoreClient(c)}>Restore client</button></div>)}</div></details>}</aside>}
          {!client?<div className={panel}><h3 className="font-bold text-lg">Select a client</h3><p className="mt-2 text-slate-300">Create or select a client to track squash sessions and payments or manage online training.</p></div>:<div className="min-w-0 space-y-6">
            <section className={panel}><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-black">{client.name}</h3><p className="mt-1 text-sm text-slate-400">{clientLabel(client)} · Started {client.startDate}{coach?' · '+client.email+(client.phone?' · '+client.phone:''):''}</p></div><span className={'rounded-full px-3 py-1 text-xs font-bold '+(client.active?'bg-cyan-accent/15 text-cyan-accent':'bg-white/10 text-slate-400')}>{client.deletedAt?'Deleted':client.active?'Active programme':'Inactive'}</span></div>{coach&&!client.deletedAt&&<details className="mt-4"><summary className="cursor-pointer text-sm font-bold text-cyan-accent">Manage client profile</summary><form key={client.id+client.version+client.name+client.weeks+client.startDate+clientService(client)+client.phone} onSubmit={updateProfile} className="mt-4 grid gap-3 sm:grid-cols-2"><Label>Name<input className={field} name="name" defaultValue={client.name} required maxLength={100}/></Label><Label>Phone / WhatsApp (optional)<input className={field} name="phone" type="tel" maxLength={40} defaultValue={client.phone||''}/></Label><ProgrammeFields client={client}/><Label>Start date<input className={field} name="startDate" type="date" defaultValue={client.startDate} required/></Label><label className="flex items-center gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={client.active}/> Client login enabled</label><label className="flex items-center gap-2 text-sm"><input name="whatsappOptIn" type="checkbox" defaultChecked={client.whatsappOptIn}/> Client agreed to WhatsApp workout follow-ups</label><button disabled={busy} className={primary} type="submit">Save profile</button></form></details>}{coach&&!client.deletedAt&&<button type="button" disabled={busy} className="mt-4 rounded-lg border border-red-400/40 px-3 py-2 text-sm font-bold text-red-300 hover:bg-red-400/10 disabled:opacity-50" onClick={()=>deleteClient(client)}>Delete client</button>}{coach&&client.deletedAt&&<div className="mt-4 space-y-3"><p className="text-sm text-slate-400">Restore this client to manage their coaching records. Login stays disabled until you enable it.</p><button type="button" disabled={busy} className={secondary} onClick={()=>restoreClient(client)}>Restore client</button></div>}</section>
            {!client.deletedAt&&<>
            {!coach&&<div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#101923] p-3"><a className="rounded-lg bg-[#25D366] px-4 py-2.5 text-sm font-bold text-black" href="https://wa.me/94784162429" target="_blank" rel="noopener noreferrer">WhatsApp coach</a><a className={secondary} href="mailto:tuwinosanda@gmail.com">Email coach</a></div>}
            <div className="grid grid-cols-2 gap-2 border-b border-white/10 pb-3" aria-label="Client dashboard">{([{id:'financial',label:'Financial'},{id:'workouts',label:'Workouts'}] as const).map(t=><button type="button" onClick={()=>setTab(t.id)} key={t.id} aria-pressed={tab===t.id} className={tab===t.id?primary:secondary}>{t.label}</button>)}</div>
            {tab==='financial'&&<SquashLedger key={client.id} data={data} client={client} coach={coach} busy={busy} mutate={async(a,b,n)=>{await mutate(a,b,n)}}/>}
            {tab==='workouts'&&<>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Metric label="Assigned" value={stats.assigned}/><Metric label="Completed" value={stats.completed}/><Metric label="Completion" value={stats.percent+'%'}/><Metric label="Training minutes" value={stats.minutes}/></div>
<Programme key={client.id} {...{client,data,coach,busy,mutate,editing,setEditing,upload}}/>
<section>
              {coach&&data.workouts.some(w=>w.archived)&&<details className={panel}><summary className="cursor-pointer font-bold">Deleted workouts ({data.workouts.filter(w=>w.archived).length})</summary><div className="mt-3 space-y-3">{data.workouts.filter(w=>w.archived).map(w=>{const log=data.logs.find(l=>l.workoutId===w.id);return <div key={w.id} className="border-t border-white/10 pt-3"><p className="font-bold">{w.title} · {w.date}</p>{log&&<p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-300">{log.results}{log.notes?' · '+log.notes:''}</p>}{data.attachments.filter(a=>a.workoutId===w.id).map(a=><a key={a.id} className="mt-1 block break-all text-sm text-cyan-accent underline" href={API+'/file?client='+client.id+'&file='+a.id}>{a.name}</a>)}<button className={secondary+' mt-2'} disabled={busy} type="button" onClick={()=>mutate('archive-workout',{workoutId:w.id,archived:false},'Workout restored.')}>Restore workout</button></div>;})}</div></details>}
              </section>
            <details className={panel}><summary className="cursor-pointer font-bold">Weekly progress & check-ins</summary><section className="mt-3 space-y-4"><div className={panel}><h3 className="text-lg font-bold">Weekly check-in & progress call</h3><p className="mt-2 text-sm text-slate-300">Review training, milestones and next steps ahead of the weekly one-to-one call.</p>{!coach&&<form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();mutate('check-in',values(e),'Check-in submitted.');}}><Label>Check-in date<input className={field} type="date" name="date" defaultValue={today} required/></Label><Label>Progress, results and challenges<textarea className={field} name="progress" rows={5} required maxLength={6000}/></Label><Label>Goals for next week<textarea className={field} name="goals" rows={3} maxLength={4000}/></Label><button type="submit" className={primary} disabled={busy}>Submit weekly check-in</button></form>}</div>
            {data.checkIns.length===0&&<p className="text-sm text-slate-400">No check-ins submitted yet.</p>}
            {[...data.checkIns].sort((a,b)=>b.date.localeCompare(a.date)).map(c=><article className={panel} key={c.id}><p className="font-bold text-cyan-accent">{c.date}</p><h4 className="mt-3 text-sm font-bold">Progress</h4><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-300">{c.progress}</p><h4 className="mt-3 text-sm font-bold">Next goals</h4><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-300">{c.goals||'Not provided'}</p>{coach?<form key={c.id+c.feedback} className="mt-4 space-y-2" onSubmit={e=>{e.preventDefault();mutate('feedback',{...values(e),checkInId:c.id},'Feedback saved.');}}><Label>Coach feedback<textarea className={field} name="feedback" maxLength={6000} defaultValue={c.feedback} rows={3}/></Label><button type="submit" disabled={busy} className={secondary}>Save feedback</button></form>:c.feedback&&<div className="mt-4 rounded-xl border border-cyan-accent/20 bg-cyan-accent/5 p-4"><h4 className="font-bold text-cyan-accent">Coach feedback</h4><p className="mt-2 whitespace-pre-wrap break-words text-sm">{c.feedback}</p></div>}</article>)}</section></details>
            <details className={panel}><summary className="cursor-pointer font-bold">Guidance & shared files</summary><section className="mt-3 space-y-4"><div className={panel}><h3 className="text-lg font-bold">Training & nutrition guidance</h3>{coach?<form className="mt-3 space-y-3" key={client.id+data.coachNotes} onSubmit={e=>{e.preventDefault();mutate('coach-notes',values(e),'Guidance saved.');}}><Label>Personalised coach guidance<textarea className={field} name="notes" maxLength={10000} rows={7} defaultValue={data.coachNotes}/></Label><button type="submit" disabled={busy} className={primary}>Save guidance</button></form>:<p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">{data.coachNotes||'Your coach will share guidance here.'}</p>}</div><div className={panel}><h3 className="text-lg font-bold">{coach?'Share training files':'Upload workout or progress files'}</h3><p className="mt-1 text-sm text-slate-400">PDF, JPEG or PNG up to 3 MB. Only the client and coach can access these files.</p><form className="mt-4 space-y-3" onSubmit={upload}><Label>Associated workout (optional)<select className={field} name="workoutId"><option value="">General training / progress</option>{data.workouts.filter(w=>!w.archived).map(w=><option key={w.id} value={w.id}>{w.date} · {w.title}</option>)}</select></Label><Label>Choose file<input className={field} name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required/></Label><button type="submit" disabled={busy} className={primary}>Upload privately</button></form></div><div className={panel}><h3 className="text-lg font-bold">Shared files</h3>{data.attachments.length===0?<p className="mt-3 text-sm text-slate-400">No shared files yet.</p>:<ul className="mt-3 divide-y divide-white/10">{[...data.attachments].reverse().map(a=><li className="flex flex-wrap items-center justify-between gap-3 py-3" key={a.id}><div className="min-w-0"><p className="break-all text-sm font-semibold">{a.name}</p><p className="text-xs text-slate-400">{a.uploadedBy==='coach'?'Coach':'Client'} · {Math.ceil(a.size/1024)} KB</p></div><a className={secondary} href={API+'/file?client='+client.id+'&file='+a.id}>Download</a></li>)}</ul>}</div></section></details>
            </>}
            </>}
          </div>}
        </div>
      </div>}
      <footer className="mt-12 border-t border-white/10 py-5 text-xs text-slate-500">Private coaching portal · TUWIN HERATH</footer>
    </div>
  </main>;
}

const blankMove=blankWorkoutMove
type Move=WorkoutMove
type Plan=WorkoutPlan
const letter=(n:number)=>String.fromCharCode(65+n)
const ALL_PROGRAMMES='__all_assigned_workouts__'
const decode=decodeWorkoutPlan
const statusLabel=(log?:WorkoutLog)=>log?.status==='completed'?'✓ Completed':log?.status==='in_progress'?'In progress':log?.status==='skipped'?'Skipped':'Assigned'
type WorkoutMutation=(action:string,body:Record<string,unknown>,note:string)=>Promise<boolean>
function tags(rows:Move[]){
 let group=-1,index=0
 return rows.map((m,i)=>{
 if(!i||!m.paired){group++;index=1}else index++
 return letter(group)+(index>1||rows[i+1]?.paired?index:'')
 })
}
function Programme({client,data,coach,busy,mutate,editing,setEditing,upload}:{
 client:ClientProfile;data:ClientData;coach:boolean;busy:boolean;mutate:(a:string,b:Record<string,unknown>,n:string)=>Promise<boolean>;editing:Workout|null;setEditing:(w:Workout|null)=>void;upload:(e:FormEvent<HTMLFormElement>)=>void
}){
 const active=data.workouts.filter(w=>!w.archived).map(w=>({w,p:decode(w)}))
 const saved=[...new Set(active.flatMap(x=>x.p?[x.p.name]:[]))].sort((a,b)=>{
  const latest=(n:string)=>active.filter(x=>x.p?.name===n).map(x=>x.w.date).sort().at(-1)||''
  return latest(b).localeCompare(latest(a))||a.localeCompare(b)
 })
 const fitness=['Strength & Conditioning','Online Coaching']
 const options=clientService(client)==='online'?[...fitness,'Squash Coaching']:['Squash Coaching',...fitness]
 const plans=Array.from(new Set([...saved,...(coach?[...data.squashPackages.map(pkg=>pkg.name),...options]:[])]))
 const [name,select]=useState(ALL_PROGRAMMES)
 const [week,choose]=useState(0)
 const [creating,start]=useState(false)
 const [draft,setDraft]=useState('')
 const [weeks,length]=useState<number>(client.weeks||4)
 const [count,frequency]=useState(2)
 const [slot,pick]=useState(0)
 const [rows,update]=useState<Move[]>([])
 const [issue,warn]=useState('')
 const disclosures=useRef<Record<string,HTMLDetailsElement|null>>({})
 const [unsaved,setUnsaved]=useState<Record<string,boolean>>({})
 const [draftReset,bumpDraftReset]=useState(0)
 const reportDraft=(id:string,dirty:boolean)=>setUnsaved(old=>old[id]===dirty?old:{...old,[id]:dirty})
 const [jump,setJump]=useState<{from:string;to:string}|null>(null)
 useEffect(()=>{
  if(!jump)return;
  const next=disclosures.current[jump.to]
  if(next){const previous=disclosures.current[jump.from];if(previous)previous.open=false;next.open=true;next.querySelector('summary')?.focus({preventScroll:true});next.scrollIntoView({behavior:'smooth',block:'start'});}
  setJump(null);
 },[jump])
 function nextFor(workout:Workout,plan:Plan|null){
  const items=active.filter(x=>plan?x.p?.name===plan.name:!x.p).sort((a,b)=>(a.p?.week??0)-(b.p?.week??0)||(a.p?.slot??0)-(b.p?.slot??0)||a.w.date.localeCompare(b.w.date));
  const ix=items.findIndex(x=>x.w.id===workout.id);
  return items.slice(ix+1).find(x=>!data.logs.some(l=>l.workoutId===x.w.id&&(l.status==='completed'||l.status==='skipped')));
 }
 function goNext(from:Workout,next:ReturnType<typeof nextFor>){
  if(!next)return;
  if(name!==ALL_PROGRAMMES&&next.p){select(next.p.name);if(week!==0&&week!==next.p.week){choose(Object.entries(unsaved).some(([id,v])=>id!==from.id&&v)?0:next.p.week);}}
  setJump({from:from.id,to:next.w.id})
 }
 const all=name===ALL_PROGRAMMES
 const group=active.filter(x=>x.p?.name===name)
 const total=Math.max(weeks,...group.map(x=>x.p!.week))
 const size=Math.max(count,...group.map(x=>x.p!.slot+1))
 const visible=active.filter(x=>all||(x.p?.name===name&&(week===0||x.p.week===week))).sort((a,b)=>{
  const sortName=(x:typeof a)=>x.p?saved.indexOf(x.p.name):saved.length
  return sortName(a)-sortName(b)||(a.p?.week??0)-(b.p?.week??0)||(a.p?.slot??0)-(b.p?.slot??0)||a.w.date.localeCompare(b.w.date)
 })
 function dimensions(n:string){
  const existing=active.flatMap(x=>x.p?.name===n?[x.p]:[])
  length(Math.max(existing.length?1:client.weeks||4,...existing.map(p=>Math.max(p.weeks,p.week))))
  frequency(Math.max(existing.length?1:2,...existing.map(p=>Math.max(p.count,p.slot+1))))
 }
 function discardDrafts(message:string){
  if(!Object.values(unsaved).some(Boolean))return true;
  if(!window.confirm(message))return false;
  setUnsaved({});bumpDraftReset(old=>old+1);return true;
 }
 function change(n:string){
  if(!discardDrafts('You have unsaved exercise results. Switch programmes and discard them?'))return;
  select(n);choose(n===ALL_PROGRAMMES||!coach?0:1);dimensions(n);warn('')
 }
 function changeWeek(n:number){if(week===n)return;if(!discardDrafts('You have unsaved exercise results. Switch weeks and discard them?'))return;choose(n)}
 const close=()=>{start(false);setEditing(null);warn('')}
 function edit(i:number,w?:Workout){
  if(!discardDrafts('You have unsaved exercise results. Open the workout editor and discard them?'))return;
  const p=w&&decode(w)
  if(p){select(p.name);choose(p.week);dimensions(p.name)}
  else if(w){select('');setDraft('Previous workouts '+w.date+' '+w.id.slice(0,4));choose(1);dimensions('')}
  pick(i);setEditing(w||null);start(true);update(p?.moves||[blankMove()]);warn('')
 }
 const startDate=data.squashPackages.find(pkg=>pkg.name===name)?.startDate||client.startDate||portalDate()
 const date=new Date(startDate+'T00:00:00Z')
 date.setUTCDate(date.getUTCDate()+7*(week-1)+Math.floor(slot*7/size))
 const labels=tags(rows)
 return <section className="space-y-4">
 {!creating&&<div className={panel+' space-y-4'}>
 <div className="flex flex-wrap items-center justify-between gap-3">
  <h3 className="text-lg font-bold">Assigned workouts</h3>
  <p className="text-sm text-slate-300" aria-live="polite">Showing {visible.length} of {active.length} workouts</p>
 </div>
 <Label>Programme<select className={field} value={name} onChange={e=>change(e.target.value)}>
 <option value={ALL_PROGRAMMES}>All programmes ({active.length})</option>
 {plans.map(n=><option key={n} value={n}>{n} ({active.filter(x=>x.p?.name===n).length})</option>)}{coach&&<option value="">New programme</option>}</select></Label>
 {coach&&all&&<button type="button" disabled={busy} className={primary} onClick={()=>change(saved[0]||options[0])}>Plan workouts</button>}
 {coach&&!all&&!name&&<Label>Programme name<input className={field} value={draft} placeholder="Squash foundations or full-body strength" maxLength={80} onChange={e=>setDraft(e.target.value)}/></Label>}
 {coach&&!all&&<div className="grid grid-cols-2 gap-3">{[['Weeks',weeks,length,52],['Workouts per week',count,frequency,14]].map(([label,value,set,max])=><Label key={String(label)}>{String(label)}<select className={field} value={Number(value)} onChange={e=>{(set as (v:number)=>void)(+e.target.value);if(label==='Weeks'&&week>+e.target.value)changeWeek(+e.target.value)}}>{Array.from({length:Number(max)},(_,i)=><option key={i}>{i+1}</option>)}</select></Label>)}</div>}
 {!all&&(name||coach)&&<div className="flex flex-wrap gap-2">
 <button type="button" aria-pressed={week===0} className={week===0?primary:secondary} onClick={()=>changeWeek(0)}>All weeks</button>
 {Array.from({length:total},(_,i)=><button type="button" key={i} aria-pressed={week===i+1} className={week===i+1?primary:secondary} onClick={()=>changeWeek(i+1)}>Week {i+1} ({group.filter(x=>x.p?.week===i+1).length})</button>)}
 </div>}
 {coach&&!all&&week===0&&<p className="text-sm text-slate-300">Select a week to add workouts.</p>}
 {coach&&!all&&week>0&&Array.from({length:size},(_,i)=>group.some(x=>x.p?.week===week&&x.p.slot===i)?null:<button type="button" key={i} className={secondary+' mr-2'} disabled={busy} onClick={()=>{length(total);frequency(size);edit(i)}}>+ Workout {letter(i)}</button>)}
 {!visible.length&&<p className="text-sm text-slate-300">{all?'No workouts assigned yet.':week===0?'No workouts assigned to this programme yet.':'No workouts assigned for this week.'}</p>}
 </div>}
 {coach&&creating&&<form className={panel+' space-y-4'} onSubmit={async e=>{
 e.preventDefault();const f=values(e)
 if(!name&&!draft.trim())return warn('Enter a programme name.')
 if(!name&&(draft.trim()===ALL_PROGRAMMES||plans.some(n=>n.toLowerCase()===draft.trim().toLowerCase())))return warn('That programme already exists. Cancel and select it in the programme list.')
 const moves=rows.filter(m=>m.exercise.trim())
 const p:Plan={version:1,name:name||draft.trim(),weeks,count,week,slot,notes:String(f.notes),moves}
 const details=JSON.stringify(p).replace(/[^\x00-\x7F]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
 if(!moves.length&&!p.notes.trim())return warn('Add an exercise or instructions.')
 if(details.length>10000)return warn('Shorten the workout instructions before saving.')
 if(await mutate('save-workout',{workoutId:editing?.id,date:f.date,title:f.title,details},'Workout saved.')){select(p.name);setDraft('');close()}else warn('Workout could not be saved. Your changes are still here. Check the message at the top of the page.')
 }}>
 <h3 className="font-bold">{name||draft||'New programme'} · Week {week} · Workout {letter(slot)}</h3>
 {!name&&<Label>Programme name<input className={field} required maxLength={80} value={draft} onChange={e=>setDraft(e.target.value)}/></Label>}
 <Label>Workout title<input className={field} name="title" required maxLength={120} defaultValue={editing?.title||'Workout '+letter(slot)}/></Label>
 <Label>Scheduled date<input className={field} name="date" type="date" required defaultValue={editing?.date||date.toISOString().slice(0,10)}/></Label>
 {rows.map((m,i)=><fieldset key={i} className="space-y-3 rounded-xl border border-white/15 p-3">
 <legend className="px-2 font-bold text-cyan-accent">{labels[i]}</legend>
 {i>0&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={m.paired} onChange={e=>update(rows.map((x,j)=>i===j?{...x,paired:e.target.checked}:x))}/>Superset with previous</label>}
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(['exercise','sets','reps','tempo','weight','rest'] as const).map(k=><label className={(k==='exercise'?'col-span-full ':'')+'text-sm capitalize'} key={k}>{k==='exercise'?'Exercise or drill':k==='reps'?'Reps / time':k}<input className={field} value={m[k]} required={k==='exercise'&&(rows.length>1||!!(m.reps||m.weight||m.tempo||m.sets||m.rest))} placeholder={({exercise:'',sets:'3',reps:'8 or 30 sec',tempo:'3-1-1-0',weight:'kg or bodyweight',rest:'60 sec'})[k]} onChange={e=>update(rows.map((x,j)=>i===j?{...x,[k]:e.target.value}:x))}/></label>)}</div>
 <button type="button" className="text-sm text-red-300" onClick={()=>update(rows.filter((_,j)=>j!==i).map((x,j)=>j===i?{...x,paired:false}:x))}>Remove exercise</button></fieldset>)}
 <button className={secondary} type="button" disabled={rows.length>=26} onClick={()=>update([...rows,blankMove()])}>+ Exercise</button>
 <Label>Coaching instructions<textarea className={field} name="notes" rows={3} defaultValue={editing?(decode(editing)?.notes??editing.details):''}/></Label>
 {issue&&<p role="alert">{issue}</p>}
 <button disabled={busy} className={primary}>Save workout</button> <button type="button" disabled={busy} className={secondary} onClick={close}>Cancel</button>
 </form>}
 {!creating&&visible.map(({w,p},index)=>{
 const log=data.logs.find(l=>l.workoutId===w.id),files=data.attachments.filter(a=>a.workoutId===w.id)
 const next=nextFor(w,p)
 const progress=p?exerciseProgress(p,log):null
 const before=visible[index-1]?.p
 const firstProgramme=index===0||before?.name!==p?.name
 const firstWeek=firstProgramme||before?.week!==p?.week
 return <Fragment key={w.id}>
 {(all&&firstProgramme)&&<h3 className="pt-3 text-lg font-bold break-words">{p?.name||'Other assigned workouts'}</h3>}
 {p&&firstWeek&&(all||week===0)&&<h4 className="pt-2 text-sm font-bold text-slate-300">Week {p.week}</h4>}
 <details ref={el=>{disclosures.current[w.id]=el}} className="min-w-0 rounded-2xl border border-white/10 bg-[#101923] p-3 sm:p-6 scroll-mt-6">
 <summary className="cursor-pointer min-h-11 font-bold leading-relaxed">
 <span className="break-words">{p?'Workout '+letter(p.slot)+' · ':''}{w.title==='Workout '+letter(p?.slot??-1)?w.date:w.title+' · '+w.date}</span>
 <span className={'ml-2 inline-block rounded-full px-2 py-1 text-xs font-bold '+(log?.status==='completed'?'bg-emerald-400/15 text-emerald-200':'bg-white/10 text-cyan-accent')}>{statusLabel(log)}</span>
 {!!progress?.total&&<span className="ml-2 inline-block text-xs font-medium text-slate-300">{progress.completed}/{progress.total} exercises done</span>}
 </summary>
 {coach&&log?.status==='completed'&&whatsappLink(client.phone,client.name)&&<a className="inline-block py-3 font-bold text-cyan-accent" target="_blank" rel="noopener noreferrer" href={whatsappLink(client.phone,client.name)}>Open WhatsApp check-in ↗</a>}
 {p&&p.moves.length>0&&<WorkoutExercises key={w.details+draftReset} workout={w} plan={p} log={log} busy={busy} mutate={mutate} onDirty={dirty=>reportDraft(w.id,dirty)}/>}
 <p className="mt-3 whitespace-pre-wrap break-words">{p?.notes??w.details}</p>
              {coach&&<div className="mt-3 flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy} onClick={()=>{edit(p?.slot??0,w);}}>Edit workout</button><button type="button" disabled={busy} className="rounded-lg border border-red-400/40 px-3 py-2 text-sm font-bold text-red-300 disabled:opacity-50" onClick={()=>{if(window.confirm('Delete '+w.title+'? It will be removed from the active plan. Existing results and files are retained and you can restore it.'))mutate('delete-workout',{workoutId:w.id},'Workout deleted from the active plan.');}}>Delete workout</button></div>}
              <WorkoutFinish workout={w} plan={p} log={log} busy={busy} mutate={mutate} hasNext={!!next} unsaved={!!unsaved[w.id]} goNext={()=>goNext(w,next)}/>
              <details className="mt-4"><summary className="cursor-pointer min-h-11 py-2 font-bold text-sm text-cyan-accent">Session notes & details (optional)</summary><form key={w.id+'-'+JSON.stringify([log?.status,log?.duration,log?.effort,log?.results,log?.notes])} onSubmit={e=>{e.preventDefault();mutate('log-workout',{...values(e),workoutId:w.id},'Session details saved.');}} className="mt-3 space-y-3">
              <Label>Session status<select className={field} name="status" defaultValue={log?.status||'in_progress'}><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="skipped">Skipped</option></select></Label>
              <div className="grid grid-cols-2 gap-3"><Label>Duration (minutes)<input name="duration" className={field+' min-h-11 text-base'} type="number" inputMode="numeric" min="0" max="240" defaultValue={log?.duration||''} placeholder="Optional"/></Label><Label>Effort (0–10)<input name="effort" className={field+' min-h-11 text-base'} type="number" inputMode="numeric" min="0" max="10" defaultValue={log?.effort||''} placeholder="Optional"/></Label></div>
              <Label>Overall results<textarea className={field+' text-base'} name="results" rows={3} maxLength={8000} defaultValue={log?.results||''} placeholder="Additional workout results"/></Label>
              <Label>Session notes<textarea className={field+' text-base'} name="notes" rows={2} maxLength={4000} defaultValue={log?.notes||''} placeholder="Feedback, difficulties or questions"/></Label>
              <button type="submit" className={primary+' min-h-11 w-full sm:w-auto'} disabled={busy||!!unsaved[w.id]}>Save session details</button>
              {!!log?.updatedAt&&<p className="text-xs text-slate-400">Last updated by {log.loggedBy==='coach'?'coach':'client'} on {log.updatedAt.slice(0,10)}</p>}
              </form></details>
              {files.length>0&&<div className="mt-4 border-t border-white/10 pt-3"><p className="text-sm font-bold">Workout files</p>{files.map(a=><a key={a.id} className="mt-2 block break-all text-sm text-cyan-accent underline" href={API+'/file?client='+client.id+'&file='+a.id}>{a.name} · {a.uploadedBy==='coach'?'Coach':'Client'}</a>)}</div>}
              <details className="mt-4"><summary className="cursor-pointer min-h-11 py-2 text-sm font-bold text-cyan-accent">{coach?'Attach workout file':'Upload workout result'}</summary><form className="mt-3 space-y-3" onSubmit={upload}><input type="hidden" name="workoutId" value={w.id}/><Label>PDF, JPEG or PNG (up to 3 MB)<input className={field} name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required/></Label><button type="submit" className={secondary} disabled={busy}>Upload file</button></form></details></details></Fragment>;})}
</section>}

type ExerciseDraft={sets:WorkoutSetResult[];notes:string}
const blankSet=():WorkoutSetResult=>({weight:'',reps:''})
const exerciseInput='w-full min-w-0 min-h-12 rounded-lg border border-white/20 bg-[#0d1723] px-2 py-3 text-base text-white outline-none focus:border-cyan-accent'
function WorkoutExercises({workout,plan,log,busy,mutate,onDirty}:{workout:Workout;plan:Plan;log?:WorkoutLog;busy:boolean;mutate:WorkoutMutation;onDirty:(dirty:boolean)=>void}){
 const progress=exerciseProgress(plan,log)
 const [selected,setSelected]=useState(()=>plan.moves.findIndex((m,i)=>!exerciseResultFor(log,m,i)?.completed))
 const [drafts,setDrafts]=useState<Record<number,ExerciseDraft>>({})
 const [issue,setIssue]=useState('')
 const headers=useRef<(HTMLButtonElement|null)[]>([])
 const scrollNext=useRef(false)
 useEffect(()=>{
  if(!scrollNext.current)return;
  scrollNext.current=false;
  const next=selected>=0?headers.current[selected]:document.getElementById('finish-workout-'+workout.id);
  next?.focus({preventScroll:true});next?.scrollIntoView({behavior:'smooth',block:'nearest'});
 },[selected,workout.id])
 const codes=tags(plan.moves)
 const defaultDraft=(m:Move,i:number):ExerciseDraft=>{
  const saved=exerciseResultFor(log,m,i)
  return {sets:Array.from({length:Math.max(plannedSetCount(m.sets),saved?.sets.length||0)},(_,n)=>saved?.sets[n]??blankSet()),notes:saved?.notes||''}
 }
 const writeDraft=(i:number,draft:ExerciseDraft)=>{setDrafts(old=>({...old,[i]:draft}));onDirty(true)}
 async function save(i:number,draft:ExerciseDraft,completed:boolean,advance:boolean){
  setIssue('')
  const m=plan.moves[i]
  const success=await mutate('log-exercise',{workoutId:workout.id,exerciseIndex:i,exercise:m.exercise,sets:draft.sets,notes:draft.notes,completed},completed?'Exercise completed.':'Exercise results saved.')
  if(!success){setIssue('Could not save this exercise. Your entries are still here. Please retry.');return}
  const remaining={...drafts};delete remaining[i];setDrafts(remaining);onDirty(Object.keys(remaining).length>0)
  if(advance){
   const after=plan.moves.findIndex((m,j)=>j>i&&!exerciseResultFor(log,m,j)?.completed)
   const earlier=plan.moves.findIndex((m,j)=>j<i&&!exerciseResultFor(log,m,j)?.completed)
   scrollNext.current=true;setSelected(after>=0?after:earlier)
  }
 }
 return <div className="mt-4 space-y-3">
 <div className="flex items-center justify-between gap-2 text-sm">
 <h4 className="font-bold">Exercises</h4><p className="text-slate-300" aria-live="polite">{progress.completed} of {progress.total} done</p></div>
 <div role="progressbar" aria-label="Exercises completed" aria-valuemin={0} aria-valuemax={Math.max(progress.total,1)} aria-valuenow={progress.completed} className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400" style={{width:(progress.total?100*progress.completed/progress.total:0)+'%'}}/></div>
 {plan.moves.map((move,i)=>{
  const saved=exerciseResultFor(log,move,i),done=!!saved?.completed,open=selected===i
  const draft=drafts[i]??defaultDraft(move,i)
  const recorded=saved?.sets.some(s=>s.weight||s.reps)
  const prescription=[move.sets&&move.sets+' sets',move.reps&&move.reps+' reps/time',move.tempo&&'Tempo '+move.tempo,move.weight&&'Load '+move.weight,move.rest&&'Rest '+move.rest].filter(Boolean).join(' · ')
  return <div key={i} className={'min-w-0 rounded-xl border '+(done?'border-emerald-400/40 bg-emerald-400/5':open?'border-cyan-accent/50 bg-[#101923]':'border-white/10 bg-[#0d1723]')}>
   <button ref={el=>{headers.current[i]=el}} type="button" disabled={busy} aria-expanded={open} onClick={()=>{setIssue('');setSelected(open?-1:i)}} className="flex min-h-14 w-full items-start gap-3 px-3 py-3 text-left sm:px-4">
    <span className={'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold '+(done?'border-emerald-400 bg-emerald-400 text-[#080d14]':'border-white/25 text-slate-200')}>{done?'✓':codes[i]}</span>
    <span className="min-w-0 flex-1"><span className="block break-words font-bold">{done?codes[i]+' · ':''}{move.exercise}</span>
     <span className="mt-1 block break-words text-xs leading-relaxed text-slate-300 sm:text-sm">{prescription}</span>
     {done&&<span className="mt-1 block text-xs font-bold text-emerald-200">Completed</span>}
     {!done&&saved&&<span className="mt-1 block text-xs text-cyan-accent">Results saved</span>}
     {drafts[i]&&<span className="mt-1 block text-xs text-amber-200">Unsaved changes</span>}
    </span><span aria-hidden="true" className="shrink-0 text-xl text-slate-400">{open?'−':'+'}</span>
   </button>
   {!open&&recorded&&<div className="space-y-1 px-3 pb-3 text-sm text-slate-200 sm:px-4">
    {saved?.sets.map((s,n)=>(s.weight||s.reps)&&<p key={n} className="break-words"><span className="text-slate-400">Set {n+1}:</span> {[s.weight,s.reps&&s.reps+' reps/time'].filter(Boolean).join(' · ')}</p>)}
    {saved?.notes&&<p className="break-words text-xs text-slate-300">{saved.notes}</p>}
   </div>}
   {open&&<div className="space-y-3 border-t border-white/10 p-3 sm:p-4">
    <h5 className="text-sm font-semibold text-slate-200">Actual results</h5>
    <div className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-xs font-semibold text-slate-300 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)]">
      <span>Set</span><span>Weight (kg / BW)</span><span>Reps / time</span>
      {draft.sets.map((row,n)=><Fragment key={n}>
       <span className="text-sm font-semibold text-slate-300">{n+1}</span>
       <input className={exerciseInput} aria-label={'Set '+(n+1)+' weight'} inputMode={/bodyweight|band/i.test(move.weight)?'text':'decimal'} placeholder="kg or BW" maxLength={80} value={row.weight} disabled={busy} onChange={e=>writeDraft(i,{...draft,sets:draft.sets.map((s,j)=>j===n?{...s,weight:e.target.value}:s)})}/>
       <input className={exerciseInput} aria-label={'Set '+(n+1)+' reps or time'} inputMode={/sec|min|time|hold/i.test(move.reps)?'text':'numeric'} placeholder="Reps / time" maxLength={80} value={row.reps} disabled={busy} onChange={e=>writeDraft(i,{...draft,sets:draft.sets.map((s,j)=>j===n?{...s,reps:e.target.value}:s)})}/>
      </Fragment>)}
    </div>
    <div className="flex flex-wrap gap-2"><button type="button" disabled={busy||draft.sets.length>=MAX_LOGGED_SETS} className={secondary+' min-h-11'} onClick={()=>writeDraft(i,{...draft,sets:[...draft.sets,blankSet()]})}>+ Add set</button>
     {draft.sets.length>plannedSetCount(move.sets)&&<button type="button" disabled={busy} className={secondary+' min-h-11'} onClick={()=>writeDraft(i,{...draft,sets:draft.sets.slice(0,-1)})}>Remove extra set</button>}</div>
    <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-cyan-accent">Exercise notes (optional)</summary><textarea className={field+' text-base'} aria-label="Exercise notes" maxLength={1500} rows={2} value={draft.notes} disabled={busy} onChange={e=>writeDraft(i,{...draft,notes:e.target.value})}/></details>
    <div className="grid gap-2 sm:grid-cols-2">
     <button type="button" className={primary+' min-h-12 text-base'} disabled={busy} onClick={()=>save(i,draft,true,true)}>{busy?'Saving…':done?'✓ Save & next':'✓ Complete exercise & next'}</button>
     <button type="button" className={secondary+' min-h-12'} disabled={busy} onClick={()=>save(i,draft,done,false)}>Save progress</button>
    </div>
    {done&&<button type="button" disabled={busy} className="min-h-11 text-sm font-semibold text-slate-300 underline" onClick={()=>save(i,draft,false,false)}>Mark exercise incomplete</button>}
    {issue&&<p className="text-sm text-red-200" role="alert">{issue}</p>}
   </div>}
  </div>
 })}
 {log?.exerciseResults?.some(r=>plan.moves[r.exerciseIndex]?.exercise!==r.exercise)&&<details className="rounded-xl border border-white/15 p-3"><summary className="cursor-pointer py-2 text-sm font-bold">Previous exercise results</summary>{log.exerciseResults.filter(r=>plan.moves[r.exerciseIndex]?.exercise!==r.exercise).map(r=><div className="mt-3 border-t border-white/10 pt-2" key={r.exerciseIndex+'-'+r.exercise}><p className="font-bold break-words">{r.exercise}</p>{r.sets.map((s,i)=><p key={i} className="text-sm break-words text-slate-300">Set {i+1}: {s.weight||'—'} · {s.reps||'—'}</p>)}{r.notes&&<p className="text-sm break-words">{r.notes}</p>}</div>)}</details>}
 </div>
}

function WorkoutFinish({workout,plan,log,busy,mutate,hasNext,goNext,unsaved}:{workout:Workout;plan:Plan|null;log?:WorkoutLog;busy:boolean;mutate:WorkoutMutation;hasNext:boolean;goNext:()=>void;unsaved:boolean}){
 const [confirm,ask]=useState(false),[issue,setIssue]=useState('')
 const progress=plan?exerciseProgress(plan,log):null
 const done=log?.status==='completed'
 const finish=async()=>{setIssue('');if(await mutate('complete-workout',{workoutId:workout.id},'Workout completed.')){ask(false);if(hasNext)goNext()}else setIssue('Could not mark the workout complete. Please retry.')}
 const reopen=async()=>{setIssue('');if(await mutate('reopen-workout',{workoutId:workout.id},'Workout reopened.'))ask(false);else setIssue('Could not reopen the workout. Please retry.')}
 return <div className={'mt-4 rounded-xl border p-3 sm:p-4 '+(done?'border-emerald-400/40 bg-emerald-400/5':'border-white/10 bg-[#0d1723]')}>
  {unsaved&&<p className="mb-3 text-sm text-amber-200">Save your exercise results before moving to the next workout.</p>}
  {done?<><p className="mb-3 font-bold text-emerald-200">✓ Workout completed</p>{hasNext&&<button type="button" disabled={busy||unsaved} className={primary+' mb-2 min-h-12 w-full sm:w-auto'} onClick={goNext}>Next workout →</button>}<button type="button" disabled={busy} className={secondary+' min-h-11 w-full sm:ml-2 sm:w-auto'} onClick={reopen}>Reopen workout</button></>:
  <>{progress&&progress.total>0&&<p className="mb-3 text-sm text-slate-300">{progress.completed} of {progress.total} exercises marked complete</p>}
   {confirm?<div className="space-y-2"><p className="text-sm font-medium text-amber-200">Some exercises are not marked complete. Finish this session anyway? Saved results will be kept.</p><div className="grid gap-2 sm:grid-cols-2"><button type="button" disabled={busy||unsaved} className={primary+' min-h-12'} onClick={finish}>Finish anyway{hasNext?' & next':''}</button><button type="button" disabled={busy} className={secondary+' min-h-12'} onClick={()=>ask(false)}>Continue workout</button></div></div>:
    <button id={'finish-workout-'+workout.id} type="button" className={primary+' min-h-12 w-full text-base sm:w-auto'} disabled={busy||unsaved} onClick={()=>progress&&progress.completed<progress.total?ask(true):finish()}>✓ Complete workout{hasNext?' & next':''}</button>}
  </>}
  {issue&&<p role="alert" className="mt-2 text-sm text-red-200">{issue}</p>}
 </div>
}
