import { identity, requireOrigin, saveAttachment, PortalError } from '@/lib/portal-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
const json=(d:unknown,s=200)=>Response.json(d,{status:s,headers:{'Cache-Control':'private, no-store'}});
export async function POST(request:Request){
  try{requireOrigin(request);const user=await identity(request);if(!user)return json({error:'Sign in to upload.'},401);
    if(Number(request.headers.get('content-length')||0)>3500000)throw new PortalError('Upload must be under 3 MB.',413);
    const form=await request.formData();const file=form.get('file');if(!(file instanceof File))throw new PortalError('Select a PDF, JPEG or PNG file.');
    return json({ok:true,data:await saveAttachment(user,String(form.get('clientId')||''),String(form.get('workoutId')||''),file)},201);
  }catch(e){return e instanceof PortalError?json({error:e.message},e.status):json({error:'Upload could not be saved. Please retry.'},503);}
}
