import { put } from '@vercel/blob';
import { createHmac } from 'node:crypto';
import nodemailer from 'nodemailer';
import { meetingInterval, meetingLocation, meetingTopics } from '@/lib/meeting';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const inbox='tuwinosanda@gmail.com';
const error=(message:string,status=400)=>Response.json({error:message},{status});
const str=(v:unknown)=>typeof v==='string'?v.trim():'';
export async function POST(request:Request){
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
  // Exclusive private slot lock prevents simultaneous website requests for the same time.
  try{await put('meeting-private/slots/'+date+'/'+time.replace(':','')+'.json',JSON.stringify(record),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});}
  catch{return error('This time may already be requested or temporarily unavailable. Choose another time or contact Tuwin.',409);}
  try{
    const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:inbox,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000});
    await smtp.sendMail({from:{name:'Tuwin Herath Website',address:inbox},to:inbox,replyTo:email,subject:'TH Meeting Request — '+receipt,
      text:['COACHING CONSULTATION REQUEST — calendar availability must be checked before confirmation.','Adult contact: '+name,'Email: '+email,'Phone: '+(phone||'Not provided'),'Topic: '+topic,'Requested: '+date+' at '+time+' (Sri Lanka time; 30 minutes)','Location: '+meetingLocation,'Reference: '+receipt,'TH_MEETING_REQUEST_V1',JSON.stringify(record)].join('\n')});
    return Response.json({success:true,receipt},{status:201});
  }catch{
    console.error('Meeting request saved; email delivery failed',{receipt});
    return error('Your request was saved but email delivery could not be verified. Please contact Tuwin to confirm before attending.',503);
  }
}
