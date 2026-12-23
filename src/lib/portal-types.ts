export type ClientProfile = { id:string; name:string; email:string; active:boolean; weeks:4|8|12|null; service?:ClientService; phone?:string; whatsappOptIn?:boolean; startDate:string; version:number; deletedAt?:string };
export type Workout = { id:string; date:string; title:string; details:string; archived:boolean };
export type WorkoutMove = {exercise:string;sets:string;reps:string;tempo:string;weight:string;rest:string;paired:boolean};
export type WorkoutPlan = {version:1;name:string;weeks:number;count:number;week:number;slot:number;notes:string;moves:WorkoutMove[]};
export const blankWorkoutMove=():WorkoutMove=>({exercise:'',sets:'',reps:'',tempo:'',weight:'',rest:'',paired:false});
export function decodeWorkoutPlan(workout:Workout):WorkoutPlan|null{
 try{
  const p=JSON.parse(workout.details)
  if(p?.version!==1||typeof p.name!=='string'||!Number.isInteger(p.week)||p.week<1||p.week>52||!Number.isInteger(p.slot)||p.slot<0||p.slot>=14||!Array.isArray(p.moves)||!p.moves.every((m:WorkoutMove)=>m&&Object.keys(blankWorkoutMove()).every(k=>typeof m[k as keyof WorkoutMove]===typeof blankWorkoutMove()[k as keyof WorkoutMove])))return null;
  return {...p,notes:typeof p.notes==='string'?p.notes:'',weeks:Number.isInteger(p.weeks)&&p.weeks>=1&&p.weeks<=52?p.weeks:p.week,count:Number.isInteger(p.count)&&p.count>=1&&p.count<=14?p.count:p.slot+1};
 }catch{return null;}
}
export const MAX_LOGGED_SETS=30;
export function plannedSetCount(value:string){const parsed=Number(value.match(/^\s*(\d+)/)?.[1]);return Number.isInteger(parsed)&&parsed>0?Math.min(MAX_LOGGED_SETS,parsed):1;}
export type WorkoutSetResult={weight:string;reps:string};
export type WorkoutExerciseResult={exerciseIndex:number;exercise:string;sets:WorkoutSetResult[];notes:string;completed:boolean;loggedBy:'coach'|'client';updatedAt:string};
export type WorkoutLog = { completionId?:string; workoutId:string; status:'in_progress'|'completed'|'skipped'; duration:number; effort:number; results:string; notes?:string; exerciseResults?:WorkoutExerciseResult[]; loggedBy?:'coach'|'client'; updatedAt:string };
export function exerciseResultFor(log:WorkoutLog|undefined,move:WorkoutMove,index:number){
 return log?.exerciseResults?.find(r=>r.exerciseIndex===index&&r.exercise===move.exercise);
}
export function exerciseProgress(plan:WorkoutPlan,log?:WorkoutLog){return {completed:plan.moves.filter((m,i)=>exerciseResultFor(log,m,i)?.completed).length,total:plan.moves.length};}
export type CheckIn = { id:string; date:string; progress:string; goals:string; feedback:string; updatedAt:string };
export type Attachment = { id:string; name:string; type:string; size:number; uploadedBy:'coach'|'client'; workoutId:string; createdAt:string };
export type ClientData = { workouts:Workout[]; logs:WorkoutLog[]; checkIns:CheckIn[]; attachments:Attachment[]; coachNotes:string; squashPackages:SquashPackage[]; squashSessions:SquashSession[]; squashPayments:SquashPayment[] };
export const emptyClientData = (): ClientData => ({workouts:[],logs:[],checkIns:[],attachments:[],coachNotes:'',squashPackages:[],squashSessions:[],squashPayments:[]});
export const validDate = (s:string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export const portalDate = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const normalizeEmail = (s:string) => s.trim().toLowerCase();
export function progressStats(data:ClientData) {
  const workouts=data.workouts.filter(w=>!w.archived);
  const done=workouts.filter(w=>data.logs.some(l=>l.workoutId===w.id&&l.status==='completed')).length;
  return {assigned:workouts.length,completed:done,percent:workouts.length?Math.round(done/workouts.length*100):0,minutes:data.logs.filter(l=>l.status==='completed'&&workouts.some(w=>w.id===l.workoutId)).reduce((sum,l)=>sum+l.duration,0)};
}

export function currentWeekStats(data:ClientData,day:string=portalDate()) {const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);const start=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);const end=d.toISOString().slice(0,10);const w=data.workouts.filter(x=>!x.archived&&x.date>=start&&x.date<end);return {planned:w.length,done:w.filter(x=>data.logs.some(l=>l.workoutId===x.id&&l.status==='completed')).length};}

export type ClientService = 'online'|'squash'|'both';
export type SquashPackage = {id:string;name:string;sessions:number;feeMinor:number;startDate:string;createdAt:string};
export type SessionStatus = 'scheduled'|'completed'|'cancelled';
export type SquashSession = {id:string;packageId:string;date:string;time:string;status:SessionStatus;notes:string;updatedAt:string};
export type ReceiptDelivery = 'pending'|'sending'|'sent'|'failed'|'unknown';
export type PaymentReceipt = {issuedAt:string;clientName:string;packageName:string;packageFeeMinor:number;paidMinor:number;balanceMinor:number;delivery:ReceiptDelivery;attemptId?:string;attemptAt?:string;sentAt?:string};
export type SquashPayment = {id:string;packageId:string;amountMinor:number;date:string;method:string;reference:string;voided:boolean;createdAt:string;voidedAt?:string;receipt?:PaymentReceipt;requestFingerprint?:string};
export const clientService=(c:ClientProfile):ClientService=>c.service||'online';
export const hasSquash=(c:ClientProfile)=>clientService(c)!=='online';
export const hasOnline=(c:ClientProfile)=>clientService(c)!=='squash';
export const clientLabel=(c:ClientProfile)=>clientService(c)==='squash'?'Squash coaching':clientService(c)==='both'?'Squash + '+c.weeks+'-week online programme':c.weeks+'-week online programme';
export function normalizeClientData(d:ClientData):ClientData{return {...emptyClientData(),...d,squashPackages:d.squashPackages||[],squashSessions:d.squashSessions||[],squashPayments:d.squashPayments||[]};}
export const ledgerMoney=(n:number)=>'LKR '+(n/100).toLocaleString('en-LK',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
export function squashPackageStats(d:ClientData,p:SquashPackage){
 const s=d.squashSessions.filter(x=>x.packageId===p.id),completed=s.filter(x=>x.status==='completed').length,scheduled=s.filter(x=>x.status==='scheduled').length;
 const paid=d.squashPayments.filter(x=>x.packageId===p.id&&!x.voided).reduce((a,x)=>a+x.amountMinor,0),due=Math.max(0,p.feeMinor-paid);
 return {completed,scheduled,remaining:Math.max(0,p.sessions-completed),available:Math.max(0,p.sessions-completed-scheduled),paid,due,status:due===0?(p.feeMinor===0?'No charge':'Paid'):paid>0?'Part paid':'Unpaid'};
}
export function squashStats(d:ClientData){return d.squashPackages.reduce((a,p)=>{const s=squashPackageStats(d,p);return {total:a.total+p.sessions,completed:a.completed+s.completed,remaining:a.remaining+s.remaining,paid:a.paid+s.paid,due:a.due+s.due};},{total:0,completed:0,remaining:0,paid:0,due:0});}
