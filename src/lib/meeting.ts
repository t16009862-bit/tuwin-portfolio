export const meetingLocation = "Courtyard by Marriott Colombo — hotel lobby, Colombo City Centre, 137 Muttiah Road, Colombo 00200, Sri Lanka";
export const meetingTopics = ['Junior coaching and development','Buddy or group coaching','International training camps','Other coaching enquiry'] as const;
export const meetingTimes = Array.from({length:16},(_,i)=>String(10+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));
export const meetingDay=(d:Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
export function meetingInterval(date:string,time:string,now=Date.now()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!meetingTimes.includes(time))return null;
  const start=new Date(date+'T'+time+':00+05:30');
  if(!Number.isFinite(+start)||meetingDay(start)!==date||+start<now+86400000||new Date(date+'T00:00:00Z').getUTCDay()===0)return null;
  return {start,end:new Date(+start+1800000)};
}
