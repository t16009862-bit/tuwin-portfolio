import {createHmac} from 'node:crypto';
import {put,head} from '@vercel/blob';
import nodemailer from 'nodemailer';
import {campOpen,campSettings} from '@/lib/junior-camp';
export const runtime='nodejs';
const inbox='tuwinosanda@gmail.com';
const error=(error:string,status=400)=>Response.json({error},{status});
export async function POST(req:Request){
  if(!req.headers.get('content-type')?.startsWith('application/json'))return error('Use the registration form.',415);
  const raw=await req.text();
  if(raw.length>3500)return error('Request too long.',413);
  const b=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
  if(!b||b.website||b.consent!=='yes')return error('Parent or guardian consent is required.');
  const field=(k:string)=>typeof b[k]==='string'?String(b[k]).trim().replace(/\s+/g,' '):'';
  const guardian=field('guardian'),player=field('player'),email=field('email').toLowerCase(),phone=field('phone'),level=field('level');
  if(!guardian||!player||guardian.length>90||player.length>60||email.length>200||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)||!/^\+?[\d ()-]{7,26}$/.test(phone)||
    !/^\d{7,15}$/.test(phone.replace(/\D/g,''))||!['Beginner','Intermediate','Competitive'].includes(level))
    return error('Check the names, email, phone number and playing level.');
  const c=await campSettings().catch(()=>null);
  if(!c)return error('Unable to check registration. Please try again shortly.',503);
  if(!campOpen(c))return error('Camp registration is closed.',409);
  if(b.terms!==JSON.stringify(c))return error('Camp details changed. Refresh and review before submitting.',409);
  const token=process.env.BLOB_READ_WRITE_TOKEN,pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  if(!token||!pass)return error('Registration is temporarily unavailable. Please contact Tuwin.',503);
  const id=createHmac('sha256',token).update(JSON.stringify([c.Dates,email,player.toLowerCase()])).digest('hex').slice(0,32);
  const receipt='TH-'+id.slice(0,10).toUpperCase();
  const path='junior-camp/'+id+'.json';
  const receivedAt=new Date().toISOString();
  const record={receipt,receivedAt,status:'pending',guardian,player,email,phone,level,guardianConsent:true,camp:c};
  try{
    await put(path,JSON.stringify(record),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
  }catch{
    if(await head(path).catch(()=>null))return Response.json({receipt,duplicate:true});
    return error('Could not save registration. Please try again.',503);
  }
  try{
    const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:inbox,pass},connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000});
    await smtp.sendMail({from:{name:'TH Coaching',address:inbox},to:inbox,replyTo:email,subject:'Junior camp registration | '+receipt,
      text:[c.Title,c.Dates,c.Fee,c.CourtFees,'Received (UTC): '+receivedAt,'Reference: '+receipt,'Guardian: '+guardian,'Email: '+email,'WhatsApp: '+phone,'Player: '+player,'Level: '+level,'Guardian consent recorded. Check remaining places in order of receipt and reply to the parent to confirm venue and times.'].join('\n')});
    return Response.json({receipt},{status:201});
  }catch{return Response.json({receipt,notifyFailed:true},{status:201});}
}