import { identity, downloadAttachment, PortalError } from '@/lib/portal-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){
  try {const user=await identity(request);if(!user)return new Response('Sign in to access this file.',{status:401,headers:{'Cache-Control':'no-store'}});
    const q=new URL(request.url).searchParams;return await downloadAttachment(user,q.get('client')||'',q.get('file')||'');
  }catch(e){return new Response(e instanceof PortalError?e.message:'File unavailable.',{status:e instanceof PortalError?e.status:503,headers:{'Cache-Control':'no-store'}});}
}
