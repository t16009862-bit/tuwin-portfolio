export type ClientProfile = { id:string; name:string; email:string; active:boolean; weeks:4|8|12; startDate:string; version:number };
export type Workout = { id:string; date:string; title:string; details:string; archived:boolean };
export type WorkoutLog = { workoutId:string; status:'completed'|'skipped'; duration:number; effort:number; results:string; updatedAt:string };
export type CheckIn = { id:string; date:string; progress:string; goals:string; feedback:string; updatedAt:string };
export type Attachment = { id:string; name:string; type:string; size:number; uploadedBy:'coach'|'client'; workoutId:string; createdAt:string };
export type ClientData = { workouts:Workout[]; logs:WorkoutLog[]; checkIns:CheckIn[]; attachments:Attachment[]; coachNotes:string };
export const emptyClientData = (): ClientData => ({workouts:[],logs:[],checkIns:[],attachments:[],coachNotes:''});
export const validDate = (s:string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export const portalDate = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const normalizeEmail = (s:string) => s.trim().toLowerCase();
export function progressStats(data:ClientData) {
  const workouts=data.workouts.filter(w=>!w.archived);
  const done=workouts.filter(w=>data.logs.some(l=>l.workoutId===w.id&&l.status==='completed')).length;
  return {assigned:workouts.length,completed:done,percent:workouts.length?Math.round(done/workouts.length*100):0,minutes:data.logs.filter(l=>l.status==='completed').reduce((sum,l)=>sum+l.duration,0)};
}

export function currentWeekStats(data:ClientData,day:string=portalDate()) {const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);const start=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+7);const end=d.toISOString().slice(0,10);const w=data.workouts.filter(x=>!x.archived&&x.date>=start&&x.date<end);return {planned:w.length,done:w.filter(x=>data.logs.some(l=>l.workoutId===x.id&&l.status==='completed')).length};}
