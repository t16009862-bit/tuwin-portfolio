import { identity, requireOrigin, sendCode, verifyCode, sessionCookie, clearCookie, logout, listClients, authorizeClient, getClientData, createClient, updateClient, setClientDeleted, changeData, confirmSquashPayment, emailSquashReceipt, PortalError } from '@/lib/portal-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
const json=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{...headers,...extra}});
const error=(e:unknown)=>e instanceof PortalError?json({error:e.message},e.status):json({error:'The portal is temporarily unavailable. Try again shortly.'},503);
export async function GET(request:Request){
  try {
    const user=await identity(request);if(!user)return json({error:'Sign in to your coaching portal.'},401);
    const id=new URL(request.url).searchParams.get('client');
    if(user.role==='client'){return json({user,client:user.profile,data:await getClientData(user.profile.id)});}
    if(id){const client=await authorizeClient(user,id);return json({user,client,data:await getClientData(client.id)});}
    return json({user,clients:await listClients()});
  }catch(e){return error(e);}
}
export async function POST(request:Request){
  try{
    requireOrigin(request);const raw=await request.text();if(Buffer.byteLength(raw)>40000)throw new PortalError('Request is too long.',413);
    let b:Record<string,unknown>;try{b=JSON.parse(raw);}catch{throw new PortalError('Invalid request.');}if(!b||typeof b!=='object'||Array.isArray(b))throw new PortalError('Invalid request.');
    const action=b.action;
    if(action==='send-code'){await sendCode(typeof b.email==='string'?b.email:'');return json({ok:true,message:'If this email is registered, a sign-in code will arrive shortly.'});}
    if(action==='verify-code'){const token=await verifyCode(typeof b.email==='string'?b.email:'',typeof b.code==='string'?b.code:'');return json({ok:true},200,{'Set-Cookie':sessionCookie(token)});}
    if(action==='logout'){await logout(request);return json({ok:true},200,{'Set-Cookie':clearCookie});}
    const user=await identity(request);if(!user)return json({error:'Sign in again to continue.'},401);
    if(action==='create-client')return json({ok:true,client:await createClient(user,b)},201);
    if(action==='update-client')return json({ok:true,client:await updateClient(user,b)});
    if(action==='delete-client'||action==='restore-client')return json({ok:true,clients:await setClientDeleted(user,b,action==='delete-client')});
    if(action==='squash-payment'||action==='squash-mark-paid')return json({ok:true,...await confirmSquashPayment(user,b)});
    if(action==='squash-email-receipt')return json({ok:true,...await emailSquashReceipt(user,b)});
    return json({ok:true,data:await changeData(user,b)});
  }catch(e){return error(e);}
}
