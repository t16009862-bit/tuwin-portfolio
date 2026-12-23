import { after } from 'next/server';
import { checkInMessage, whatsappLink } from './workout-message';
import 'server-only';
import { get, put, del } from '@vercel/blob';
import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { emptyClientData, normalizeClientData, normalizeEmail, validDate, portalDate, clientService, squashPackageStats, type ClientService, type SessionStatus, type SquashPackage, type SquashSession, type SquashPayment, type ClientProfile, type ClientData, type Workout, type WorkoutLog, type WorkoutExerciseResult, decodeWorkoutPlan, MAX_LOGGED_SETS, type Attachment } from './portal-types';
import {receiptSnapshot, receiptNumber, receiptText, receiptHtml} from './payment-receipt';
const OWNER='tuwinosanda@gmail.com';
const root='coaching-portal-private/v1/';
const options={access:'private' as const,useCache:false};
export const COOKIE='__Host-th_portal';
const SESSION_AGE=24*60*60;
export class PortalError extends Error { constructor(message:string,public status=400){super(message);} }
export type Identity = {role:'coach';email:string;name:string} | {role:'client';profile:ClientProfile};
type SessionRecord={role:'coach'|'client';clientId:string;version:number;expires:number};
type CodeRecord={digest:string;expires:number;attempts:number;sentAt:number;hourStart:number;sent:number};
const secret=()=>{const k=process.env.BLOB_READ_WRITE_TOKEN;if(!k)throw new PortalError('The portal is temporarily unavailable.',503);return k;};
const digest=(s:string)=>createHmac('sha256',secret()).update('th-portal-v1:'+s).digest('hex');
const equal=(a:string,b:string)=>/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const registryPath=root+'clients.json';
const dataPath=(id:string)=>root+'clients/'+id+'/data.json';
const filePath=(id:string,file:string)=>root+'clients/'+id+'/files/'+file;
const idValid=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
async function read<T>(path:string,fallback:T){const r=await get(path,options);if(!r)return {value:fallback,etag:null as string|null};if(r.statusCode!==200)throw new PortalError('Could not load portal data.',503);return {value:await new Response(r.stream).json() as T,etag:r.blob.etag};}
async function write<T>(path:string,value:T,etag:string|null) {return put(path,JSON.stringify(value),{access:'private',addRandomSuffix:false,contentType:'application/json',...(etag?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})});}
async function update<T,R>(path:string,fallback:T,fn:(value:T)=>{value:T;result:R;changed?:boolean}):Promise<R>{
  for(let i=0;i<5;i++){const prev=await read(path,fallback);const next=fn(prev.value);if(next.changed===false)return next.result;try{await write(path,next.value,prev.etag);return next.result;}catch{await new Promise(r=>setTimeout(r,30*(i+1)));}}
  throw new PortalError('Could not save changes. Please retry.',503);
}
export const listClients=async()=> (await read<ClientProfile[]>(registryPath,[])).value;
type Training=Pick<ClientData,'workouts'|'logs'|'attachments'>;
const trainingPath=(id:string)=>root+'training/'+id+'.json';
function trainingFields({workouts,logs,attachments}:Training):Training{return {workouts,logs,attachments};}
// Immutable, consecutively numbered snapshots. A competing writer must rebase.
const revisionPath=(id:string,n:number)=>root+'training/'+id+'/revision-'+n+'.json';
async function latestTraining(id:string){
 const fetchRevision=async(n:number)=>(await read<Training|null>(revisionPath(id,n),null)).value;
 let low=0,high=1,record:Training|null=null;
 while(true){
  const candidate=await fetchRevision(high);
  if(!candidate)break;
  record=candidate;low=high;high*=2;
 }
 while(high-low>1){
  const mid=Math.floor((high+low)/2),candidate=await fetchRevision(mid);
  if(candidate){record=candidate;low=mid;}else high=mid;
 }
 return {number:low,value:record??(await read<Training|null>(trainingPath(id),null)).value};
}
async function withTraining(id:string,base:ClientData){
 const stored=await latestTraining(id);
 return stored.value?{...base,...trainingFields(stored.value)}:base;
}
export const getClientData=async(id:string)=>withTraining(id,normalizeClientData((await read(dataPath(id),emptyClientData())).value));
async function changeTraining(id:string,fn:(d:ClientData)=>{value:ClientData;result:ClientData}){
 const base=normalizeClientData((await read(dataPath(id),emptyClientData())).value);

 for(let attempt=0;attempt<5;attempt++){
  const prev=await latestTraining(id),path=revisionPath(id,prev.number+1);
  const next=fn({...base,...trainingFields(prev.value??base)}).value;
  const record=trainingFields(next);
  try{
   await write(path,record,null);
   return next;
  }catch(error){
   const seen=await read<Training|null>(path,null);
   if(JSON.stringify(seen.value)===JSON.stringify(record))return next;
   if(attempt===4){
    const kind=error instanceof Error?error.name:'Unknown';
    console.error('Training storage write failed',kind.replace(/[^a-zA-Z]/g,'').slice(0,60));
    throw new PortalError('Private training storage could not save this update. Keep the editor open and retry.',503);
   }
   await new Promise(resolve=>setTimeout(resolve,100*(attempt+1)));
  }
 }
 throw new PortalError('Training storage unavailable.',503);
}
function codePath(email:string){return root+'codes/'+digest('email:'+email)+'.json';}
function sessionPath(token:string){return root+'sessions/'+digest('session:'+token)+'.json';}
const clean=(v:unknown,max:number)=>typeof v==='string'?v.trim().slice(0,max):'';
const goodEmail=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const blankCode:CodeRecord={digest:'',expires:0,attempts:0,sentAt:0,hourStart:0,sent:0};
async function account(email:string){if(email===OWNER)return {role:'coach' as const,clientId:'',version:0};const c=(await listClients()).find(x=>x.email===email&&x.active&&!x.deletedAt);return c?{role:'client' as const,clientId:c.id,version:c.version}:null;}
export async function sendCode(emailInput:string){
  const email=normalizeEmail(emailInput);
  if(!goodEmail(email))throw new PortalError('Enter a valid email address.');
  const user=await account(email);if(!user)return;
  const pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');if(!pass)throw new PortalError('Email login is temporarily unavailable.',503);
  const now=Date.now(),code=String(randomInt(0,100000000)).padStart(8,'0');
  const result=await update(codePath(email),blankCode,old=>{
    const sameHour=now-old.hourStart<3600000;
    if(now-old.sentAt<60000 || (sameHour&&old.sent>=5))return {value:old,result:false,changed:false};
    return {value:{digest:digest('code:'+email+':'+code),expires:now+10*60000,attempts:0,sentAt:now,hourStart:sameHour?old.hourStart:now,sent:sameHour?old.sent+1:1},result:true};
  });
  if(!result)return;
  try {
    const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:OWNER,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:10000});
    await smtp.sendMail({from:{name:'Tuwin Herath Coaching',address:OWNER},to:email,subject:'Your private coaching portal sign-in code',text:'Your Tuwin Herath coaching portal sign-in code is: '+code+'\n\nIt expires in 10 minutes. Enter it only at https://tuwinh.com/coaching/portal. Never share this code. If you did not request it, ignore this email.'});
  } catch {throw new PortalError('Could not send the sign-in code. Try again in a minute.',503);}
}
export async function verifyCode(emailInput:string,code:string){
  const email=normalizeEmail(emailInput);if(!goodEmail(email)||!/^\d{8}$/.test(code))throw new PortalError('Invalid or expired sign-in code.',401);
  const user=await account(email);if(!user)throw new PortalError('Invalid or expired sign-in code.',401);
  const accepted=await update(codePath(email),blankCode,old=>{
    if(old.expires<=Date.now()||old.attempts>=5||!old.digest)return {value:old,result:false,changed:false};
    const ok=equal(old.digest,digest('code:'+email+':'+code));
    return {value:{...old,attempts:old.attempts+1,...(ok?{digest:'',expires:0}:{})},result:ok};
  });
  if(!accepted)throw new PortalError('Invalid or expired sign-in code.',401);
  const token=randomBytes(32).toString('hex');const record:SessionRecord={...user,expires:Date.now()+SESSION_AGE*1000};
  await write(sessionPath(token),record,null);return token;
}
export function sessionToken(request:Request){return (request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';}
export const sessionCookie=(token:string)=>COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+SESSION_AGE;
export const clearCookie=COOKIE+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';
export async function identity(request:Request):Promise<Identity|null>{
  const token=sessionToken(request);if(!/^[a-f0-9]{64}$/.test(token))return null;
  const record=(await read<SessionRecord|null>(sessionPath(token),null)).value;
  if(!record||record.expires<=Date.now())return null;
  if(record.role==='coach')return {role:'coach',name:'Tuwin Herath',email:OWNER};
  const c=(await listClients()).find(x=>x.id===record.clientId&&x.active&&!x.deletedAt&&x.version===record.version);
  return c?{role:'client',profile:c}:null;
}
export async function logout(request:Request){const token=sessionToken(request);if(/^[a-f0-9]{64}$/.test(token))await del(sessionPath(token)).catch(()=>{});}
export function requireOrigin(request:Request){
  const origin=request.headers.get('origin');
  if(origin!=='https://tuwinh.com'&&origin!=='https://www.tuwinh.com')throw new PortalError('Invalid request origin.',403);
}
export function requireCoach(user:Identity){if(user.role!=='coach')throw new PortalError('Access denied.',403);}
export async function authorizeClient(user:Identity,raw:unknown){
  const id=clean(raw,50);
  if(!idValid(id)|| (user.role==='client'&&user.profile.id!==id))throw new PortalError('Access denied.',403);
  const client=(await listClients()).find(c=>c.id===id);
  if(!client)throw new PortalError('Client not found.',404);
  if(user.role==='client'&&(!client.active||client.deletedAt||client.version!==user.profile.version))throw new PortalError('Access denied.',403);
  return client;
}
function weeks(v:unknown):4|8|12{const n=Number(v);if(n!==4&&n!==8&&n!==12)throw new PortalError('Select a 4, 8 or 12-week programme.');return n;}
function date(v:unknown){const s=clean(v,10);if(!validDate(s))throw new PortalError('Choose a valid date.');return s;}
function required(v:unknown,max:number,label:string){const s=clean(v,max);if(!s)throw new PortalError(label+' is required.');return s;}
function service(v:unknown,old:ClientService='online'):ClientService{if(v===undefined)return old;if(v==='online'||v==='squash'||v==='both')return v;throw new PortalError('Select a valid coaching service.');}
export async function createClient(user:Identity,b:Record<string,unknown>){
  requireCoach(user);const email=normalizeEmail(clean(b.email,254));if(!goodEmail(email)||email===OWNER)throw new PortalError('Enter a valid client email.');
  const kind=service(b.service);const profile:ClientProfile={id:randomUUID(),email,name:required(b.name,100,'Name'),phone:clean(b.phone,40),service:kind,active:true,weeks:kind==='squash'?null:weeks(b.weeks),startDate:date(b.startDate),version:1};
  return update<ClientProfile[],ClientProfile>(registryPath,[],rows=>{const duplicate=rows.find(c=>c.email===email);if(duplicate)throw new PortalError(duplicate.deletedAt?'This email belongs to a deleted client. Restore them from Deleted clients.':'A client with this email already exists.',409);if(rows.length>=300)throw new PortalError('Client capacity reached.',409);return {value:[...rows,profile],result:profile};});
}
export async function updateClient(user:Identity,b:Record<string,unknown>){
  requireCoach(user);const client=await authorizeClient(user,b.clientId);
  return update<ClientProfile[],ClientProfile>(registryPath,[],rows=>{const old=rows.find(c=>c.id===client.id);if(!old)throw new PortalError('Client not found.',404);if(old.deletedAt)throw new PortalError('Restore this deleted client before editing their profile.',409);const active=typeof b.active==='boolean'?b.active:old.active;const kind=service(b.service,clientService(old));const next={...old,name:required(b.name,100,'Name'),whatsappOptIn:b.whatsappOptIn===true,phone:typeof b.phone==='string'?clean(b.phone,40):old.phone,service:kind,weeks:kind==='squash'?old.weeks:weeks(b.weeks),startDate:date(b.startDate),active,version:active!==old.active?old.version+1:old.version};return {value:rows.map(c=>c.id===next.id?next:c),result:next};});
}
// Soft deletion removes the account from normal management and revokes login without losing receipts.
export async function setClientDeleted(user:Identity,b:Record<string,unknown>,deleted:boolean){
  requireCoach(user);
  const client=await authorizeClient(user,b.clientId);
  return update<ClientProfile[],ClientProfile[]>(registryPath,[],rows=>{
    const old=rows.find(c=>c.id===client.id);
    if(!old)throw new PortalError('Client not found.',404);
    if(Boolean(old.deletedAt)===deleted)return {value:rows,result:rows,changed:false};
    const next:ClientProfile={...old,active:false,version:old.version+1};
    if(deleted)next.deletedAt=new Date().toISOString();else delete next.deletedAt;
    const updated=rows.map(c=>c.id===next.id?next:c);
    return {value:updated,result:updated};
  });
}
function requireEditableClient(client:ClientProfile){if(client.deletedAt)throw new PortalError('Restore this deleted client before making changes.',409);}
export async function changeData(user:Identity,b:Record<string,unknown>){
  const client=await authorizeClient(user,b.clientId);requireEditableClient(client);const action=b.action;
  const completionId=randomUUID();
  const apply=(d:ClientData)=>{
    d=normalizeClientData(d);
    if(typeof action==='string'&&action.startsWith('squash-')){
      requireCoach(user);
      if(action==='squash-payment'||action==='squash-mark-paid'||action==='squash-email-receipt')throw new PortalError('Use the payment confirmation flow.');
      d=changeSquashData(d,b);
    } else if(action==='save-workout'){
      requireCoach(user);const workoutId=clean(b.workoutId,50),old=d.workouts.find(w=>w.id===workoutId);
      if(workoutId&&!old)throw new PortalError('Workout not found.',404);
      if(!old&&d.workouts.length>=500)throw new PortalError('Workout capacity reached.');
      const w:Workout={id:old?.id||randomUUID(),date:date(b.date),title:required(b.title,120,'Workout title'),details:required(b.details,10000,'Workout instructions'),archived:old?.archived||false};
      d={...d,workouts:old?d.workouts.map(x=>x.id===w.id?w:x):[...d.workouts,w]};
    } else if(action==='archive-workout'||action==='delete-workout'){
      requireCoach(user);const w=d.workouts.find(x=>x.id===b.workoutId);if(!w)throw new PortalError('Workout not found.',404);
      d={...d,workouts:d.workouts.map(x=>x.id===w.id?{...x,archived:action==='delete-workout'||b.archived===true}:x)};
    } else if(action==='coach-notes'){
      requireCoach(user);d={...d,coachNotes:clean(b.notes,10000)};
    } else if(action==='log-workout'||action==='log-exercise'||action==='complete-workout'||action==='reopen-workout'){
      const w=d.workouts.find(x=>x.id===b.workoutId&&!x.archived);if(!w)throw new PortalError('Workout not found.',404);
      const old=d.logs.find(l=>l.workoutId===w.id);
      const now=new Date().toISOString();
      let log:WorkoutLog={workoutId:w.id,status:'in_progress',duration:0,effort:0,results:'',...old,loggedBy:user.role,updatedAt:now};
      if(action==='log-exercise'){
        const plan=decodeWorkoutPlan(w),idx=b.exerciseIndex;
        if(typeof idx!=='number'||!Number.isInteger(idx)||idx<0||!plan||!plan.moves[idx]||plan.moves[idx].exercise!==b.exercise)throw new PortalError('The prescribed exercise has changed. Refresh the workout and try again.',409);
        if(typeof b.completed!=='boolean'||!Array.isArray(b.sets)||b.sets.length<1||b.sets.length>MAX_LOGGED_SETS)throw new PortalError('Enter a valid set result.');
        const sets=b.sets.map(value=>{
          if(!value||typeof value!=='object'||typeof value.weight!=='string'||typeof value.reps!=='string'||value.weight.length>80||value.reps.length>80)throw new PortalError('Use up to 80 characters for weight and repetitions or time.');
          return {weight:clean(value.weight,80),reps:clean(value.reps,80)};
        });
        const entry:WorkoutExerciseResult={exerciseIndex:idx,exercise:plan.moves[idx].exercise,sets,notes:clean(b.notes,1500),completed:b.completed,loggedBy:user.role,updatedAt:now};
        const others=(log.exerciseResults||[]).filter(r=>r.exerciseIndex!==idx||r.exercise!==entry.exercise);
        if(others.length>=120)throw new PortalError('Exercise results capacity reached. Contact your coach.');
        log={...log,status:log.status==='completed'&&entry.completed?'completed':'in_progress',exerciseResults:[...others,entry]};
      }else if(action==='complete-workout'||action==='reopen-workout'){
        log={...log,status:action==='complete-workout'?'completed':'in_progress'};
      }else{
        const status=b.status===undefined?log.status:b.status==='completed'||b.status==='skipped'||b.status==='in_progress'?b.status:null;
        const duration=b.duration===undefined?log.duration:Number(b.duration),effort=b.effort===undefined?log.effort:Number(b.effort);
        if(!status||!Number.isInteger(duration)||duration<0||duration>240||!Number.isInteger(effort)||effort<0||effort>10)throw new PortalError('Enter valid duration and effort (0–10).');
        log={...log,status,duration:status==='skipped'?0:duration,effort:status==='skipped'?0:effort,results:b.results===undefined?log.results:clean(b.results,8000),notes:b.notes===undefined?log.notes:clean(b.notes,4000)};
      }
      if(user.role==='client'&&log.status==='completed'&&old?.status!=='completed'&&!old?.completionId){
        log={...log,completionId};
      }
      d={...d,logs:[...d.logs.filter(l=>l.workoutId!==w.id),log]};
    } else if(action==='check-in'){
      if(user.role!=='client')throw new PortalError('Only the client can submit a check-in.',403);
      const day=date(b.date),old=d.checkIns.find(c=>c.date===day);if(!old&&d.checkIns.length>=150)throw new PortalError('Check-in capacity reached.');
      const entry={id:old?.id||randomUUID(),date:day,progress:required(b.progress,6000,'Progress notes'),goals:clean(b.goals,4000),feedback:old?.feedback||'',updatedAt:new Date().toISOString()};
      d={...d,checkIns:[...d.checkIns.filter(c=>c.date!==day),entry]};
    } else if(action==='feedback'){
      requireCoach(user);const item=d.checkIns.find(x=>x.id===b.checkInId);if(!item)throw new PortalError('Check-in not found.',404);
      d={...d,checkIns:d.checkIns.map(c=>c.id===item.id?{...c,feedback:clean(b.feedback,6000)}:c)};
    } else throw new PortalError('Unknown action.');
    return {value:d,result:d};
  };
  if(typeof action==='string'&&['save-workout','log-workout','log-exercise','complete-workout','reopen-workout','delete-workout','archive-workout'].includes(action)){
    const saved=await changeTraining(client.id,apply);
    const completed=saved.logs.find(l=>l.completionId===completionId);
    const workout=completed&&saved.workouts.find(w=>w.id===completed.workoutId);
    if(workout&&user.role==='client'&&client.active){
      after(async()=>{try{await followUp(client,workout)}catch{console.error('Workout follow-up failed')}});
    }
    return saved;
  }
  const saved=await update<ClientData,ClientData>(dataPath(client.id),emptyClientData(),apply);
  return withTraining(client.id,saved);
}
export async function saveAttachment(user:Identity,clientId:string,workoutId:string,file:File){
  const client=await authorizeClient(user,clientId);requireEditableClient(client);const data=await getClientData(client.id);
  if(workoutId&&!data.workouts.some(w=>w.id===workoutId&&!w.archived))throw new PortalError('Workout not found.',404);
  if(!file.size||file.size>3*1024*1024)throw new PortalError('Choose a file up to 3 MB.');
  if(data.attachments.length>=120)throw new PortalError('Upload capacity reached.');
  const buffer=Buffer.from(await file.arrayBuffer());
  const type=buffer.subarray(0,5).toString()==='%PDF-'?'application/pdf':buffer[0]===255&&buffer[1]===216&&buffer[2]===255?'image/jpeg':buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':null;
  if(!type)throw new PortalError('Upload a valid PDF, JPEG or PNG file.');
  const id=randomUUID(),name=(file.name.replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,100)||'file');
  const attachment:Attachment={id,name,type,size:buffer.length,uploadedBy:user.role,workoutId,createdAt:new Date().toISOString()};
  await put(filePath(client.id,id),buffer,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:type});
  try {return await changeTraining(client.id,d=>{d=normalizeClientData(d);if(workoutId&&!d.workouts.some(w=>w.id===workoutId&&!w.archived))throw new PortalError('Workout not found.',404);if(d.attachments.length>=120)throw new PortalError('Upload capacity reached.');const next={...normalizeClientData(d),attachments:[...d.attachments,attachment]};return {value:next,result:next};});}catch(e){await del(filePath(client.id,id)).catch(()=>{});throw e;}
}
export async function downloadAttachment(user:Identity,id:string,fileId:string){
  const client=await authorizeClient(user,id);if(!idValid(fileId))throw new PortalError('File not found.',404);
  const data=await getClientData(client.id),file=data.attachments.find(x=>x.id===fileId);
  if(!file)throw new PortalError('File not found.',404);
  const blob=await get(filePath(client.id,fileId),options);if(blob?.statusCode!==200)throw new PortalError('File not found.',404);
  return new Response(blob.stream,{headers:{'Content-Type':file.type,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.name),'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'"}});
}

function amount(v:unknown,allowZero=false):number{
 const raw=typeof v==='string'?v.trim():typeof v==='number'?String(v):'';
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(raw))throw new PortalError('Enter a valid LKR amount (up to two decimal places).');
 const [whole,decimal='']=raw.split('.'),n=Number(whole)*100+Number(decimal.padEnd(2,'0'));
 if(!allowZero&&n<=0)throw new PortalError('Payment must be greater than zero.');
 return n;
}
function sessionStatus(v:unknown):SessionStatus{if(v==='scheduled'||v==='completed'||v==='cancelled')return v;throw new PortalError('Choose a session status.');}
function changeSquashData(d:ClientData,b:Record<string,unknown>,paymentId?:string,requestFingerprint?:string):ClientData{
 const action=b.action,now=new Date().toISOString(),today=portalDate();
 if(action==='squash-package'){
   const old=b.packageId?d.squashPackages.find(p=>p.id===b.packageId):undefined;
   if(b.packageId&&!old)throw new PortalError('Package not found.',404);
   if(!old&&d.squashPackages.length>=200)throw new PortalError('Package capacity reached.');
   const sessions=Number(b.sessions),feeMinor=amount(b.fee,true);
   if(!Number.isInteger(sessions)||sessions<1||sessions>100)throw new PortalError('Choose between 1 and 100 sessions.');
   if(old){const s=squashPackageStats(d,old);if(sessions<s.completed+s.scheduled)throw new PortalError('Session count cannot be lower than the existing scheduled and completed sessions.');if(feeMinor<s.paid)throw new PortalError('Agreed fee cannot be below recorded payments. Void incorrect payments first.');}
   const p:SquashPackage={id:old?.id||randomUUID(),name:required(b.name,120,'Package name'),sessions,feeMinor,startDate:date(b.startDate),createdAt:old?.createdAt||now};
   return {...d,squashPackages:old?d.squashPackages.map(x=>x.id===p.id?p:x):[...d.squashPackages,p]};
 }
 const p=d.squashPackages.find(x=>x.id===b.packageId);
 if(!p)throw new PortalError('Package not found.',404);
 // Never erase attendance or financial history, including cancelled sessions and voided payments.
 // This check runs inside the conditional-write retry loop, so concurrent activity is protected.
 if(action==='squash-delete-package'){
   if(d.squashSessions.some(x=>x.packageId===p.id)||d.squashPayments.some(x=>x.packageId===p.id))
     throw new PortalError('This package has session or payment history and cannot be deleted.',409);
   return {...d,squashPackages:d.squashPackages.filter(x=>x.id!==p.id)};
 }
 const stats=squashPackageStats(d,p);
 if(action==='squash-session'){
   const old=b.sessionId?d.squashSessions.find(s=>s.id===b.sessionId&&s.packageId===p.id):undefined;
   if(b.sessionId&&!old)throw new PortalError('Session not found.',404);
   if(!old&&d.squashSessions.length>=3000)throw new PortalError('Session capacity reached.');
   const day=date(b.date),time=clean(b.time,5),status=sessionStatus(b.status);
   if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new PortalError('Choose a valid time.');
   if(status==='completed'&&day>today)throw new PortalError('A future session cannot be marked complete.');
   const occupied=d.squashSessions.filter(s=>s.packageId===p.id&&s.id!==old?.id&&s.status!=='cancelled').length;
   if(status!=='cancelled'&&occupied>=p.sessions)throw new PortalError('All package sessions are already scheduled or completed.');
   if(status!=='cancelled'&&time&&d.squashSessions.some(s=>s.id!==old?.id&&s.status!=='cancelled'&&s.date===day&&s.time===time))throw new PortalError('A session already exists at this time for this client.');
   const s:SquashSession={id:old?.id||randomUUID(),packageId:p.id,date:day,time,status,notes:clean(b.notes,2000),updatedAt:now};
   return {...d,squashSessions:old?d.squashSessions.map(x=>x.id===s.id?s:x):[...d.squashSessions,s]};
 }
 if(action==='squash-payment'||action==='squash-mark-paid'){
   if(d.squashPayments.length>=2000)throw new PortalError('Payment capacity reached.');
   const amountMinor=action==='squash-mark-paid'?stats.due:amount(b.amount);
   if(amountMinor<=0||amountMinor>stats.due)throw new PortalError('Payment exceeds the outstanding package balance, or the package is already paid.');
   const day=action==='squash-mark-paid'?today:date(b.date);
   if(day>today)throw new PortalError('Payment date cannot be in the future.');
   const method=required(b.method,40,'Payment method');
   if(!['Bank transfer','Cash','Other'].includes(method))throw new PortalError('Choose a payment method.');
   const payment:SquashPayment={id:paymentId||randomUUID(),packageId:p.id,amountMinor,date:day,method,reference:clean(b.reference,120),voided:false,createdAt:now,requestFingerprint};
   return {...d,squashPayments:[...d.squashPayments,payment]};
 }
 if(action==='squash-void-payment'){
   const item=d.squashPayments.find(x=>x.id===b.paymentId&&x.packageId===p.id&&!x.voided);
   if(!item)throw new PortalError('Active payment not found.',404);
   if(item.receipt?.delivery==='sending'&&Date.now()-Date.parse(item.receipt.attemptAt||'')<120000)throw new PortalError('Receipt delivery is in progress. Wait before voiding this payment.',409);
   return {...d,squashPayments:d.squashPayments.map(x=>x.id===item.id?{...x,voided:true,voidedAt:now}:x)};
 }
 throw new PortalError('Unknown squash action.');
}

// Record money received once, and only send a receipt after the ledger write succeeds.
// Email delivery is deliberately separated from the conditional-write retry loop.
export async function confirmSquashPayment(user:Identity,b:Record<string,unknown>){
 requireCoach(user);
 const client=await authorizeClient(user,b.clientId);requireEditableClient(client);
 const id=b.requestId===undefined?randomUUID():clean(b.requestId,50);
 if(!idValid(id))throw new PortalError('Invalid payment request.');
 const fingerprint=digest(JSON.stringify([b.action,b.packageId,b.amount,b.date,b.method,b.reference]));
 const saved=await update<ClientData,ClientData>(dataPath(client.id),emptyClientData(),raw=>{
  const d=normalizeClientData(raw),existing=d.squashPayments.find(x=>x.id===id);
  if(existing){
   if(existing.requestFingerprint!==fingerprint)throw new PortalError('Payment request already used. Refresh to check the payment history.',409);
   return {value:d,result:d,changed:false};
  }
  const recorded=changeSquashData(d,b,id,fingerprint);
  const pkg=recorded.squashPackages.find(p=>p.id===b.packageId)!;
  const receipt=receiptSnapshot(client,pkg,recorded);
  const next={...recorded,squashPayments:recorded.squashPayments.map(p=>p.id===id?{...p,receipt}:p)};
  return {value:next,result:next};
 });
 // If SMTP or the delivery-status write fails, the confirmed payment remains recorded.
 try{return await deliverPaymentReceipt(client,id,false);}catch{return {data:await withTraining(client.id,saved).catch(()=>saved),message:'Payment saved. Receipt delivery status could not be confirmed. Refresh and check before retrying.'};}
}
export async function emailSquashReceipt(user:Identity,b:Record<string,unknown>){
 requireCoach(user);const client=await authorizeClient(user,b.clientId);requireEditableClient(client);
 const id=clean(b.paymentId,50);if(!idValid(id))throw new PortalError('Invalid payment.');
 return deliverPaymentReceipt(client,id,true);
}
async function deliverPaymentReceipt(client:ClientProfile,id:string,manual:boolean){
 const path=dataPath(client.id),attemptId=randomUUID(),attemptAt=new Date().toISOString();
 const current=await getClientData(client.id);
 const existing=current.squashPayments.find(p=>p.id===id);
 if(!existing)throw new PortalError('Payment not found.',404);
 if(existing.voided)return {data:current,message:'This payment has been voided; no receipt was sent.'};
 let claim:{payment:SquashPayment;message:string}|null;
 try{
  claim=await update<ClientData,{payment:SquashPayment;message:string}|null>(path,emptyClientData(),raw=>{
   const d=normalizeClientData(raw),payment=d.squashPayments.find(p=>p.id===id);
   if(!payment||payment.voided)return {value:d,result:null,changed:false};
   const previous=payment.receipt;
   if(previous?.delivery==='sent')return {value:d,result:{payment,message:'Receipt already emailed. You can view or share the same receipt.'},changed:false};
   if(previous?.delivery==='sending'){
    const age=Date.now()-Date.parse(previous.attemptAt||'');
    if(age<120000)return {value:d,result:{payment,message:'Receipt email is being processed. Please wait.'},changed:false};
    // A server interruption could have occurred after SMTP accepted the message.
    // Require an explicit coach retry rather than automatically sending a duplicate.
    if(!manual)return {value:d,result:{payment,message:'Payment recorded. Receipt delivery is uncertain; check the email status before retrying.'},changed:false};
   }
   if(previous&&(previous.delivery==='failed'||previous.delivery==='unknown')&&!manual)return {value:d,result:{payment,message:'Payment recorded. Receipt email was not confirmed; use the receipt retry option.'},changed:false};
   const pkg=d.squashPackages.find(p=>p.id===payment.packageId);
   if(!pkg)throw new PortalError('Package not found.',404);
   const receipt={...(previous||receiptSnapshot(client,pkg,d)),delivery:'sending' as const,attemptId,attemptAt};
   const updated={...payment,receipt};
   return {value:{...d,squashPayments:d.squashPayments.map(p=>p.id===id?updated:p)},result:{payment:updated,message:''}};
  });
 }catch{
  return {data:current,message:'Payment saved. Receipt delivery could not be started. Refresh and retry from payment history.'};
 }
 if(!claim)return {data:await getClientData(client.id),message:'This payment was voided; no receipt was sent.'};
 if(claim.message)return {data:await getClientData(client.id),message:claim.message};
 const payment=claim.payment,r=payment.receipt!;
 let delivery:'sent'|'failed'|'unknown'='failed';
 try{
  const pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  if(!pass)throw Error('Email service not configured');
  const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:OWNER,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:10000});
  const info=await smtp.sendMail({from:{name:'Tuwin Herath Coaching',address:OWNER},to:client.email,replyTo:OWNER,subject:'Payment receipt | '+receiptNumber(payment),text:receiptText(payment,r),html:receiptHtml(payment,r),messageId:'<payment-'+payment.id+'@tuwinh.com>'});
  delivery=info.accepted.some((address:unknown)=>typeof address==='string'&&address.toLowerCase()===client.email.toLowerCase())?'sent':'failed';
 }catch(err){
  // Timeouts or broken connections can be ambiguous. The coach can choose to retry.
  const code=(err as {code?:string})?.code;
  delivery=code==='ETIMEDOUT'||code==='ECONNECTION'||code==='ESOCKET'?'unknown':'failed';
 }
 try {
  const data=await update<ClientData,ClientData>(path,emptyClientData(),raw=>{
   const d=normalizeClientData(raw);
   const p=d.squashPayments.find(x=>x.id===id);
   if(p?.receipt?.attemptId!==attemptId)return {value:d,result:d,changed:false};
   const receipt={...p.receipt,delivery,...(delivery==='sent'?{sentAt:new Date().toISOString()}:{})};
   const next={...d,squashPayments:d.squashPayments.map(x=>x.id===id?{...x,receipt}:x)};
   return {value:next,result:next};
  });
  return {data:await withTraining(client.id,data),message:delivery==='sent'?'Payment receipt emailed to the client.':delivery==='unknown'?'Payment saved. Receipt delivery is uncertain — check before retrying.':'Payment saved, but the receipt email failed. Use Retry email in payment history.'};
 }catch{
  // Do not return a failed-payment response after successful ledger persistence.
  return {data:(await getClientData(client.id).catch(()=>current)),message:'Payment saved. Receipt delivery status could not be confirmed. Refresh and check before retrying.'};
 }
}
export async function viewPaymentReceipt(user:Identity,clientId:unknown,paymentId:unknown){
 const client=await authorizeClient(user,clientId),id=clean(paymentId,50);
 if(!idValid(id))throw new PortalError('Receipt not found.',404);
 const data=await getClientData(client.id),payment=data.squashPayments.find(p=>p.id===id);
 if(!payment?.receipt)throw new PortalError('Receipt not found.',404);
 return receiptHtml(payment,payment.receipt,true);
}

// Only the request whose completion ID was committed can dispatch the check-in.
async function followUp(client:ClientProfile,workout:Workout){
  const pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  if(!pass)throw Error('Mail unavailable');
  const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:OWNER,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:10000});
  const from={name:'Tuwin Herath Coaching',address:OWNER};
  const message=checkInMessage(client.name);
  const email=smtp.sendMail({from,to:client.email,replyTo:OWNER,subject:'How did your workout go?',text:message}).then(info=>info.accepted.length>0).catch(()=>false);
  const whatsapp=sendWhatsApp(client);
  const [mailed,sent]=await Promise.all([email,whatsapp]);
  if(!mailed)console.error('Workout check-in email failed');
  if(mailed&&sent)return;
  const link=whatsappLink(client.phone,client.name);
  await smtp.sendMail({from,to:OWNER,subject:'Workout follow-up · '+client.name.replace(/[\r\n]/g,' '),
    text:[client.name+' completed '+workout.title+'.',mailed?'Email accepted by Gmail.':'Email failed. Please contact '+client.email+'.',
      sent?'WhatsApp accepted.':link?'If the client agreed to WhatsApp follow-ups, open this link and tap Send.\n'+link:'No usable WhatsApp number. Check the client profile.',message].join('\n\n')});
}

// The approved English template uses one body parameter for the client's first name.
async function sendWhatsApp(client:ClientProfile){
  const {WHATSAPP_PHONE_NUMBER_ID:id,WHATSAPP_ACCESS_TOKEN:token,WHATSAPP_WORKOUT_TEMPLATE:template,WHATSAPP_GRAPH_VERSION:version}=process.env;
  const phone=whatsappLink(client.phone,client.name).split('?')[0].split('/').pop();
  if(!client.whatsappOptIn||!phone||!token||!template||!id||!/^\d+$/.test(id)||!version||!/^v\d+\.\d+$/.test(version))return false;
  try{
    const response=await fetch('https://graph.facebook.com/'+version+'/'+id+'/messages',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(7000),
      body:JSON.stringify({messaging_product:'whatsapp',to:phone,type:'template',template:{name:template,language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||'en_US'},components:[{type:'body',parameters:[{type:'text',text:client.name.trim().split(/\s+/)[0]}]}]}})
    });
    return response.ok&&!!(await response.json()).messages?.[0]?.id;
  }catch{return false}
}
