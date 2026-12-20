const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const Module=require('node:module');
const {randomUUID}=require('node:crypto');
const docs=new Map();
let etag=0, sent=[], mode='send', writes=0, failWriteOnce=false, onConflict=null;
const originalLoad=Module._load;
const originalTS=require.extensions['.ts'];
const mockBlob={
 get:async path=>{const x=docs.get(path);return x?{statusCode:200,stream:new Blob([x.value]).stream(),blob:{etag:x.etag}}:null;},
 put:async(path,value,options)=>{const x=docs.get(path);if(failWriteOnce){failWriteOnce=false;if(onConflict){const hook=onConflict;onConflict=null;hook(path);}throw Error('simulated conflict');}if(x&&options.allowOverwrite===false||options.ifMatch&&x?.etag!==options.ifMatch)throw Error('conflict');docs.set(path,{value,etag:String(++etag)});writes++;return {etag:String(etag)};},
 del:async path=>docs.delete(path)
};
const mockMailer={createTransport:()=>({sendMail:async mail=>{
 if(mode==='fail')throw Error('SMTP rejected');
 if(mode==='timeout')throw Object.assign(Error('timeout'),{code:'ETIMEDOUT'});
 sent.push(mail);
 return {accepted:[mail.to]};
}})};
Module._load=function(name,...args){if(name==='server-only')return {};if(name==='@vercel/blob')return mockBlob;if(name==='nodemailer')return mockMailer;return originalLoad.call(this,name,...args);};
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
process.env.BLOB_READ_WRITE_TOKEN='test-only-key';process.env.GMAIL_APP_PASSWORD='test-only-password';
const server=require('../src/lib/portal-server.ts'),types=require('../src/lib/portal-types.ts'),receipt=require('../src/lib/payment-receipt.ts');
const coach={role:'coach',email:'coach@example.test',name:'Tuwin'};
const mkClient=(name)=>({id:randomUUID(),name,email:name.replace(/[^a-z]/gi,'').toLowerCase()+'@example.test',phone:'+94770000000',service:'squash',weeks:null,startDate:'2026-12-01',active:true,version:1});
const a=mkClient('Test <Client>'),b=mkClient('Other Client');
const root='coaching-portal-private/v1/';
function init(client,total=1000000){const p={id:randomUUID(),name:'4 sessions & coaching',sessions:4,feeMinor:total,startDate:'2026-12-01',createdAt:new Date().toISOString()};const d=types.emptyClientData();d.squashPackages.push(p);docs.set(root+'clients/'+client.id+'/data.json',{value:JSON.stringify(d),etag:String(++etag)});return p;}
docs.set(root+'clients.json',{value:JSON.stringify([a,b]),etag:String(++etag)});
const p=init(a),p2=init(b);
const body={action:'squash-payment',clientId:a.id,packageId:p.id,amount:'3000',date:types.portalDate(),method:'Bank transfer',reference:'test <ref>'};
(async()=>{
 const requestId=randomUUID();failWriteOnce=true;
 const r=await server.confirmSquashPayment(coach,{...body,requestId});
 assert.equal(r.data.squashPayments.length,1);
 let pay=r.data.squashPayments[0];assert.equal(pay.amountMinor,300000);assert.equal(pay.receipt.balanceMinor,700000);assert.equal(pay.receipt.delivery,'sent');assert.equal(sent.length,1);assert.equal(sent[0].to,a.email);
 assert.match(sent[0].html,/Test &lt;Client&gt;/);assert.ok(!sent[0].html.includes('Test <Client>'));assert.match(sent[0].text,/LKR 3,000/);
 const same=await server.confirmSquashPayment(coach,{...body,requestId});assert.equal(same.data.squashPayments.length,1);assert.equal(sent.length,1);
 await assert.rejects(()=>server.confirmSquashPayment(coach,{...body,amount:'3500',requestId}),/already used/);
 await assert.rejects(()=>server.confirmSquashPayment({role:'client',profile:a},{...body,requestId:randomUUID()}),/Access denied/);
 await assert.rejects(()=>server.viewPaymentReceipt({role:'client',profile:b},a.id,pay.id),/Access denied/);
 assert.match(await server.viewPaymentReceipt({role:'client',profile:a},a.id,pay.id),/Payment receipt/);
 assert.ok(receipt.whatsAppReceiptUrl(a.phone,pay).startsWith('https://wa.me/94770000000?text='));
 assert.equal(receipt.whatsAppReceiptUrl('0770000000',pay),'');
 mode='fail';
 const failId=randomUUID();const failed=await server.confirmSquashPayment(coach,{...body,amount:'2000',requestId:failId});
 assert.equal(failed.data.squashPayments.length,2);assert.equal(failed.data.squashPayments.find(x=>x.id===failId).receipt.delivery,'failed');assert.equal(types.squashPackageStats(failed.data,p).due,500000);
 mode='send';const retry=await server.emailSquashReceipt(coach,{clientId:a.id,paymentId:failId});assert.equal(retry.data.squashPayments.length,2);assert.equal(retry.data.squashPayments.find(x=>x.id===failId).receipt.delivery,'sent');assert.equal(sent.length,2);
 const fullId=randomUUID();const full=await server.confirmSquashPayment(coach,{action:'squash-mark-paid',clientId:a.id,packageId:p.id,method:'Cash',requestId:fullId});
 assert.equal(types.squashPackageStats(full.data,p).due,0);assert.equal(full.data.squashPayments.find(x=>x.id===fullId).amountMinor,500000);assert.equal(sent.length,3);
 const voided=await server.changeData(coach,{action:'squash-void-payment',clientId:a.id,packageId:p.id,paymentId:fullId});assert.equal(types.squashPackageStats(voided,p).due,500000);
 assert.match(await server.viewPaymentReceipt(coach,a.id,fullId),/VOIDED/);await server.emailSquashReceipt(coach,{clientId:a.id,paymentId:fullId});assert.equal(sent.length,3);
 mode='timeout';const timeoutId=randomUUID();const uncertain=await server.confirmSquashPayment(coach,{action:'squash-mark-paid',clientId:b.id,packageId:p2.id,method:'Cash',requestId:timeoutId});assert.equal(uncertain.data.squashPayments[0].receipt.delivery,'unknown');assert.equal(types.squashPackageStats(uncertain.data,p2).due,0);
 mode='send';await server.confirmSquashPayment(coach,{action:'squash-mark-paid',clientId:b.id,packageId:p2.id,method:'Cash',requestId:timeoutId});assert.equal(sent.length,3);
 await server.emailSquashReceipt(coach,{clientId:b.id,paymentId:timeoutId});assert.equal(sent.length,4);
 // Duplicate packages can be removed by the coach without affecting the original package or receipt.
 const add={action:'squash-package',clientId:a.id,name:p.name,sessions:p.sessions,fee:String(p.feeMinor/100),startDate:p.startDate};
 const duplicateData=await server.changeData(coach,add);
 const duplicate=duplicateData.squashPackages.find(x=>x.id!==p.id);
 const remove={action:'squash-delete-package',clientId:a.id,packageId:duplicate.id};
 assert.equal(duplicateData.squashPackages.length,2);
 assert.equal(types.squashStats(duplicateData).due,1500000);
 await assert.rejects(()=>server.changeData({role:'client',profile:a},remove),/Access denied/);
 await assert.rejects(()=>server.changeData(coach,{...remove,clientId:b.id}),/Package not found/);
 failWriteOnce=true;
 const deleted=await server.changeData(coach,remove);
 assert.deepEqual(deleted.squashPackages,[p]);
 assert.equal(types.squashStats(deleted).due,500000);
 assert.deepEqual(deleted.squashPayments,duplicateData.squashPayments);
 assert.equal(sent.length,4);
 assert.match(await server.viewPaymentReceipt(coach,a.id,fullId),/VOIDED/);
 await assert.rejects(()=>server.changeData(coach,remove),/Package not found/);
 await assert.rejects(()=>server.changeData(coach,{...remove,packageId:p.id}),/session or payment history/);
 // Even solely cancelled session history and solely voided payment history prevent deletion.
 const sessionData=await server.changeData(coach,add);
 const scheduled=sessionData.squashPackages.find(x=>x.id!==p.id);
 const session=await server.changeData(coach,{action:'squash-session',clientId:a.id,packageId:scheduled.id,date:types.portalDate(),status:'cancelled',notes:'Cancelled session'});
 await assert.rejects(()=>server.changeData(coach,{...remove,packageId:scheduled.id}),/session or payment history/);
 assert.deepEqual(await server.getClientData(a.id),session);
 const voidData=await server.changeData(coach,add);
 const voidPackage=voidData.squashPackages.find(x=>x.id!==p.id&&x.id!==scheduled.id);
 const voidId=randomUUID();
 await server.confirmSquashPayment(coach,{...body,packageId:voidPackage.id,requestId:voidId});
 await server.changeData(coach,{action:'squash-void-payment',clientId:a.id,packageId:voidPackage.id,paymentId:voidId});
 await assert.rejects(()=>server.changeData(coach,{...remove,packageId:voidPackage.id}),/session or payment history/);
 // A newly created session after the initial read must cause deletion to fail on retry.
 const raceData=await server.changeData(coach,add);
 const race=raceData.squashPackages.find(x=>![p.id,scheduled.id,voidPackage.id].includes(x.id));
 failWriteOnce=true;onConflict=path=>{
  const fresh=JSON.parse(docs.get(path).value);
  fresh.squashSessions.push({id:randomUUID(),packageId:race.id,date:types.portalDate(),time:'',status:'scheduled',notes:'',updatedAt:new Date().toISOString()});
  docs.set(path,{value:JSON.stringify(fresh),etag:String(++etag)});
 };
 await assert.rejects(()=>server.changeData(coach,{...remove,packageId:race.id}),/session or payment history/);
 assert.ok((await server.getClientData(a.id)).squashPackages.some(x=>x.id===race.id));
 console.log('PASS: receipt regression tests, coach-only deletion of unused duplicates, balance recalculation, preserved original receipts, ownership, session/voided payment history, and concurrent session protection.');
})().catch(e=>{console.error(e);process.exitCode=1;});
