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
 head:async path=>docs.has(path)?{}:null,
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
Module._load=function(name,...args){if(name==='server-only')return {};if(name==='@vercel/blob')return mockBlob;if(name==='nodemailer')return mockMailer;if(name==='@/lib/coaching-server')return {getCoachingSettings:async()=>({...require('../src/lib/coaching.ts').defaultCoaching,TravelPerDay:'300'})};if(name.startsWith('@/'))name=require('node:path').resolve(__dirname,'../src',name.slice(2))+'.ts';return originalLoad.call(this,name,...args);};
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
process.env.BLOB_READ_WRITE_TOKEN='test-only-key';process.env.GMAIL_APP_PASSWORD='test-only-password';
const server=require('../src/lib/portal-server.ts'),types=require('../src/lib/portal-types.ts'),receipt=require('../src/lib/payment-receipt.ts');
const coach={role:'coach',email:'coach@example.test',name:'Tuwin'};
const mkClient=(name)=>({id:randomUUID(),name,email:name.replace(/[^a-z]/gi,'').toLowerCase()+'@example.test',phone:'+94770000000',service:'squash',weeks:null,startDate:'2026-12-01',active:true,version:1});
const a=mkClient('Test <Client>'),b=mkClient('Other Client');
const root='coaching-portal-private/v1/';
function init(client,total=1000000){const p={id:randomUUID(),name:'4 sessions & coaching',sessions:4,feeMinor:total,startDate:'2026-12-01',createdAt:new Date().toISOString()};const d=types.emptyClientData();d.squashPackages.push(p);docs.set(root+'clients/'+client.id+'/data.json',{value:JSON.stringify(d),etag:String(++etag)});return p;}
docs.set(root+'clients.json',{value:JSON.stringify([a,b]),etag:String(++etag)});
init(a);init(b)
;(async()=>{
 const own={role:'client',profile:a},other={role:'client',profile:b}
 const move={exercise:'Squat',sets:'3',reps:'8',weight:'RIR 2',tempo:'3010',rest:'90 sec',paired:false}
 const plan={version:1,name:'Strength',week:1,slot:0,weeks:4,count:2,moves:[move,{...move,exercise:'Bench press'}],notes:'Practice'}
 const d=await server.changeData(coach,{action:'save-workout',clientId:a.id,title:'Workout A',date:'2026-12-21',details:JSON.stringify(plan)})
 const w=d.workouts.at(-1)
 const log={action:'log-exercise',clientId:a.id,workoutId:w.id,exerciseIndex:0,exercise:move.exercise,sets:[{weight:'20 kg',reps:'8'},{weight:'22.5 kg',reps:'7'},{weight:'25 kg',reps:'6'}],notes:'Good form',completed:false}
 const read=async()=>{const x=await server.getClientData(a.id);return x.logs.find(l=>l.workoutId===w.id)}
 await assert.rejects(()=>server.changeData(other,log),/Access denied/)
 await assert.rejects(()=>server.changeData(own,{...log,exercise:'Changed exercise'}),/prescribed exercise has changed/)
 await assert.rejects(()=>server.changeData(own,{...log,sets:[{weight:{bad:true},reps:'8'}]}),/80 characters/)
 await server.changeData(own,log)
 let l=await read();assert.equal(l.status,'in_progress');assert.deepEqual(l.exerciseResults[0].sets,log.sets);assert.equal(l.exerciseResults[0].completed,false)
 await server.changeData(own,{...log,completed:true})
 await server.changeData(own,{...log,exerciseIndex:1,exercise:'Bench press',sets:[{weight:'15',reps:'10'}],notes:'',completed:true})
 l=await read();assert.equal(l.exerciseResults.length,2);assert.equal(l.exerciseResults.find(x=>x.exercise==='Squat').notes,'Good form');assert.equal(l.status,'in_progress')
 await server.changeData(own,{action:'complete-workout',clientId:a.id,workoutId:w.id})
 l=await read();assert.equal(l.status,'completed');assert.equal(l.duration,0);assert.equal(l.exerciseResults.length,2)
 await server.changeData(own,{action:'log-workout',clientId:a.id,workoutId:w.id,duration:'50',effort:'7',notes:'Great session',results:'Additional notes'})
 l=await read();assert.equal(l.status,'completed');assert.equal(l.duration,50);assert.equal(l.exerciseResults.length,2)
 await server.changeData(coach,{...log,sets:[{weight:'30',reps:'5'}],completed:true});l=await read();assert.equal(l.status,'completed');assert.equal(l.exerciseResults.find(x=>x.exercise==='Squat').loggedBy,'coach');assert.equal(l.notes,'Great session')
 await server.changeData(own,{action:'reopen-workout',clientId:a.id,workoutId:w.id});assert.equal((await read()).status,'in_progress')
 await server.changeData(own,{...log,completed:true});assert.equal((await read()).exerciseResults.length,2)
 await assert.rejects(()=>server.changeData(own,{action:'save-workout',clientId:a.id,workoutId:w.id,title:'Unauthorised',date:'2026-12-21',details:'New plan'}),/Access denied/)
 const fresh=await server.getClientData(a.id);assert.equal(fresh.workouts.find(x=>x.id===w.id).details,w.details)
 // Previous log is migrated in place without erasing existing general notes.
 await server.changeData(coach,{action:'save-workout',clientId:a.id,workoutId:w.id,title:w.title,date:w.date,details:JSON.stringify({...plan,moves:[{...move,exercise:'Front squat'},plan.moves[1]]})})
 l=await read();assert(l.exerciseResults.find(x=>x.exercise==='Squat'));assert.equal(l.notes,'Great session')
 await assert.rejects(()=>server.changeData(own,log),/prescribed exercise has changed/)
 console.log('PASS per-set persistence, exercise tick, completion/reopen, session notes, isolation, permissions and preserved results after prescription edit')
})().catch(e=>{console.error(e);process.exitCode=1})
