import {identity, viewPaymentReceipt, PortalError} from '@/lib/portal-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
export async function GET(request:Request){
 try{
  const user=await identity(request);if(!user)return new Response('Sign in to your coaching portal to view this receipt.',{status:401,headers});
  const url=new URL(request.url);
  return new Response(await viewPaymentReceipt(user,url.searchParams.get('client'),url.searchParams.get('payment')),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
 }catch(e){return new Response(e instanceof PortalError?e.message:'Receipt temporarily unavailable.',{status:e instanceof PortalError?e.status:503,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});}
}
