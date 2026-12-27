import { get, put } from '@vercel/blob';
import { createHmac, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { meetingInterval, meetingLocation, meetingTopics } from '@/lib/meeting';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const inbox='tuwinosanda@gmail.com';
const error=(message:string,status=400)=>Response.json({error:message},{status});
const str=(v:unknown)=>typeof v==='string'?v.trim():'';
export async function POST(request:Request){
  if((request.headers.get('content-type')??'').includes('application/x-www-form-urlencoded')||(request.headers.get('content-type')??'').includes('multipart/form-data'))return approval(request,true);
  const token=process.env.BLOB_READ_WRITE_TOKEN,pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  if(!token||!pass)return error('Meeting requests are temporarily unavailable. Please contact Tuwin by email.',503);
  const raw=await request.text();
  if(Buffer.byteLength(raw)>4000)return error('Request too long.',413);
  let b;
  try{b=JSON.parse(raw);}catch{return error('Invalid request.');}
  if(!b||typeof b!=='object'||b.website||b.terms!==true)return error('Accept the booking conditions.');
  const name=str(b.name),email=str(b.email).toLowerCase(),phone=str(b.phone),topic=str(b.topic),date=str(b.date),time=str(b.time);
  if(!name||name.length>120||/[\r\n\t]/.test(name)||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone.length>40||/[\r\n\t]/.test(phone)||!meetingTopics.some(t=>t===topic))return error('Enter valid adult contact details and a meeting topic.');
  const now=Date.now(),interval=meetingInterval(date,time,now);
  if(!interval)return error('Choose a Monday–Saturday half-hour slot, 10am–6pm Sri Lanka time, at least 24 hours ahead.');
  const receipt=createHmac('sha256',token).update(JSON.stringify(['meeting',email,date,time])).digest('hex').slice(0,32);
  const record={source:'coaching-meeting',receipt,name,email,phone,topic,start:interval.start.toISOString(),end:interval.end.toISOString(),receivedAt:new Date(now).toISOString(),timeZone:'Asia/Colombo',location:meetingLocation};
  const params=new URLSearchParams({date,time,receipt,sig:sign(token,date,time,receipt)});
  const approvalLink='https://tuwinh.com/api/coaching/meeting?'+params.toString();
  // Exclusive private slot lock prevents simultaneous website requests for the same time.
  try{await put('meeting-private/slots/'+date+'/'+time.replace(':','')+'.json',JSON.stringify(record),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});}
  catch{return error('This time may already be requested or temporarily unavailable. Choose another time or contact Tuwin.',409);}
  try{
    const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:inbox,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000});
    await smtp.sendMail({from:{name:'Tuwin Herath Website',address:inbox},to:inbox,replyTo:email,subject:'TH Meeting Request — '+receipt,
      text:['COACHING CONSULTATION REQUEST — calendar availability must be checked before confirmation.','Adult contact: '+name,'Email: '+email,'Phone: '+(phone||'Not provided'),'Topic: '+topic,'Requested: '+date+' at '+time+' (Sri Lanka time; 30 minutes)','Location: '+meetingLocation,'Reference: '+receipt,'Review and accept or decline this request (private link): '+approvalLink,'TH_MEETING_REQUEST_V1',JSON.stringify(record)].join('\n'),
      html:'<h2>Coaching consultation request</h2><p>'+escapeHtml(name)+' · '+escapeHtml(topic)+'</p><p>'+escapeHtml(date+' at '+time)+' (Sri Lanka time, 30 minutes)</p><p><a href="'+escapeHtml(approvalLink)+'" style="background:#0e7490;color:white;padding:12px;border-radius:6px;display:inline-block">Review · Accept or decline</a></p><p>Not confirmed. Review the request before approving.</p>'});
    return Response.json({success:true,receipt},{status:201});
  }catch{
    console.error('Meeting request saved; email delivery failed',{receipt});
    return error('Your request was saved but email delivery could not be verified. Please contact Tuwin to confirm before attending.',503);
  }
}

type MeetingRecord={source:string;receipt:string;name:string;email:string;phone:string;topic:string;start:string;end:string;receivedAt:string;timeZone:string;location:string};
type Decision=MeetingRecord & {decision:'accepted'|'declined';decidedAt:string};
const opts={access:'private' as const,useCache:false};
const sign=(token:string,date:string,time:string,receipt:string)=>createHmac('sha256',token).update('meeting-approval-v1:'+date+':'+time+':'+receipt).digest('hex');
const escapeHtml=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const page=(body:string,status=200)=>new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private consultation approval</title><style>body{max-width:560px;margin:48px auto;padding:0 20px;font:16px/1.6 system-ui;background:#0b1220;color:#eef2ff}button{padding:14px 18px;margin:8px 8px 8px 0;font:inherit;font-weight:bold;border:0;border-radius:8px;cursor:pointer;color:#102030;background:#6ee7b7}button[value=declined]{background:#fecaca}p{overflow-wrap:anywhere}</style></head><body>'+body+'</body></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
async function readPrivate<T>(path:string):Promise<T|null>{
  const result=await get(path,opts);
  if(!result)return null;
  if(result.statusCode!==200)throw Error('Private record unavailable');
  return await new Response(result.stream).json() as T;
}
async function approval(request:Request,post:boolean){
  const token=process.env.BLOB_READ_WRITE_TOKEN,pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  let values:URLSearchParams|FormData;
  try{values=post?await request.formData():new URL(request.url).searchParams;}catch{return page('<h1>Invalid request</h1>',400);}
  const date=String(values.get('date')??''),time=String(values.get('time')??''),receipt=String(values.get('receipt')??''),sig=String(values.get('sig')??'');
  if(!token||!pass||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:(00|30)$/.test(time)||!(/^[a-f0-9]{32}$/.test(receipt))||!(/^[a-f0-9]{64}$/.test(sig))||!timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(sign(token,date,time,receipt),'hex')))return page('<h1>Invalid private approval link</h1>',403);
  try{
    const record=await readPrivate<MeetingRecord>('meeting-private/slots/'+date+'/'+time.replace(':','')+'.json');
    if(!record||record.receipt!==receipt||record.source!=='coaching-meeting'||record.timeZone!=='Asia/Colombo'||record.start!==new Date(date+'T'+time+':00+05:30').toISOString())return page('<h1>Request not found</h1>',404);
    const path='meeting-private/decisions/'+receipt+'.json';
    let saved=await readPrivate<Decision>(path);
    if(!post){
      if(Date.parse(record.start)<=Date.now())return page('<h1>This request has expired.</h1>',410);
      const hidden=['date','time','receipt','sig'].map(k=>'<input type="hidden" name="'+k+'" value="'+escapeHtml(values.get(k))+'">').join('');
      return page('<h1>Review coaching consultation</h1><p><strong>'+escapeHtml(record.name)+'</strong><br>'+escapeHtml(record.email)+'</p><p>'+escapeHtml(record.topic)+'</p><p>'+escapeHtml(date+' at '+time)+' (Sri Lanka time, 30 minutes)</p><p>'+escapeHtml(meetingLocation)+'</p><p>Calendar availability will be checked before confirmation. No hotel reservation is made.</p>'+(saved?'<p>Recorded decision: '+escapeHtml(saved.decision)+'. You may retry delivery of the same decision.</p>':'')+'<form method="post">'+hidden+(!saved||saved.decision==='accepted'?'<button name="decision" value="accepted">Accept</button>':'')+(!saved||saved.decision==='declined'?'<button name="decision" value="declined">Decline</button>':'')+'</form>');
    }
    const decision=values.get('decision');
    if((decision!=='accepted'&&decision!=='declined')||Date.parse(record.start)<=Date.now())return page('<h1>Invalid or expired decision</h1>',400);
    if(!saved){
      const candidate:Decision={...record,decision,decidedAt:new Date().toISOString()};
      try{await put(path,JSON.stringify(candidate),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});saved=candidate;}catch{saved=await readPrivate<Decision>(path);}
    }
    if(!saved||saved.receipt!==receipt||saved.decision!==decision)return page('<h1>Decision already recorded or unavailable</h1><p>No conflicting decision was sent.</p>',409);
    const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:inbox,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000});
    await smtp.sendMail({from:{name:'Tuwin Herath Website',address:inbox},to:inbox,subject:'TH Meeting Decision — '+receipt,text:['CONSULTATION DECISION — '+saved.decision,'TH_MEETING_DECISION_V1',JSON.stringify(saved)].join('\n')});
    return page('<h1>Decision submitted</h1><p>'+escapeHtml(saved.decision)+' · '+escapeHtml(date+' at '+time)+'</p><p>The calendar sync will check availability and process your decision. This is not a confirmation to the client yet.</p>');
  }catch{return page('<h1>Unable to complete delivery</h1><p>Open the original approval link and retry the same decision. No client confirmation has been sent by this page.</p>',503);}
}
export async function GET(request:Request){return approval(request,false);}
