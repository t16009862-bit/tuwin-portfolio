import {fetchWorkbook,getSheetRows} from '@/lib/sheet';

export const defaults={
  "Title": "Private Junior Squash Camp",
  "Dates": "5–12 January 2027",
  "Fee": "LKR 65,000",
  "Schedule": "Train 5–8 January, rest on 9 January and return for 10–12 January.",
  "Coach": "Train with Tuwin Herath, a Sri Lankan professional squash player and coach who led a junior development programme in Shanghai, China.",
  "Mornings": "4 private mornings · 60 minutes each",
  "Technique": "One-to-one feeding, footwork and technical corrections on four assigned mornings.",
  "Evenings": "7 group evenings · 90 minutes each",
  "Matchplay": "Drills and match play in groups of two or three on every training day.",
  "Capacity": "Five places · First come, first served",
  "Terms": "T&Cs apply. A minimum of 2 players must register for the camp to run.",
  "CourtFees": "Court hire is extra at the venue’s actual rate. Families pay for their own private court time and split each group booking equally among the players in that session.",
  "Details": "14.5 hours per player over seven training days. Venue and session times will be arranged directly with parents.",
  "Registration": "Open",
  "Close date in Colombo (YYYY-MM-DD)": "2027-01-05"
};
export async function campSettings(){
  const row=getSheetRows(await fetchWorkbook(),'WebsiteSections').filter(r=>r.Section==='Junior Squash Camp').at(-1);
  const saved=JSON.parse(String(row?.Value||'{}'));
  const c={...defaults};
  for(const k of Object.keys(c) as (keyof typeof c)[]){
    if(typeof saved[k]==='string' && saved[k].trim()) c[k]=saved[k].trim();
  }
  return c;
}
export function campOpen(c:typeof defaults){
  return c.Registration.toLowerCase()==='open' && Date.now()<Date.parse(c['Close date in Colombo (YYYY-MM-DD)']+'T00:00:00+05:30');
}
