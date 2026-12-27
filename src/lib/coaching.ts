export const defaultCoaching = {
  "FirstServeFee": "7500",
  "FoundationFee": "28000",
  "CompleteFee": "52000",
  "TravelPerDay": "600",
  "HavelocksVenueFee": "0",
  "CRVenueFee": "300",
  "OtherVenueFee": "600",
  "FirstServeDescription": "Grip, ready position, rules, scoring, basic strokes and guided rallies.",
  "FoundationDescription": "Straight drives, footwork, T-position recovery, serve and return, and controlled rallies.",
  "CompleteDescription": "Stroke development, movement, shot control, tactics, guided match play and final assessment with feedback.",
  "BankAccountHolder": "HMTO Nilakshana",
  "BankName": "Nations Trust Bank",
  "BankBranch": "Malabe",
  "BankAccountNumber": "200380093344",
  "HeroPhotoURL": "/coaching-world-champions.webp",
  "EliteExperience": "Tuwin has trained and sparred with two former world No. 1s: Paul Coll, world mixed doubles champion, and Grégory Gaultier, the 2015 men’s singles world champion. He brings insights from these world-class training experiences and his own professional PSA career into every coaching session.",
  "JuniorCoachingFee": "7500",
  "JuniorBuddyDiscountPercent": "21",
  "JuniorBuddyDescription": "Shared coaching for two children of similar ability, with technical feedback, movement drills and guided rallies.",
  "JuniorTrioDescription": "Small-group coaching for three children of similar ability, with rotating drills and guided play.",
  "JuniorGroupDescription": "Shared coaching for four children of similar ability, with structured drills, individual feedback and conditioned games.",
  "JuniorTrio1Fee": "13500",
  "JuniorTrio4Fee": "51000",
  "JuniorTrio8Fee": "96000",
  "JuniorGroup1Fee": "16000",
  "JuniorGroup4Fee": "60000",
  "JuniorGroup8Fee": "112000",
  "JuniorSparringFee": "10000",
  "JuniorSparring4Fee": "37399",
  "JuniorSparring8Fee": "69399",
  "StrengthISSACredential": "ISSA Certified Fitness Coach (USA) — International Sports Sciences Association",
  "StrengthSports3DCredential": "Sports 3D Certified Coach (United Kingdom)",
  "StrengthAntiDopingCredential": "World Anti-Doping Agency (WADA) — anti-doping education certification",
  "StrengthProfessionalExperience": "Former Strength & Conditioning Coach at CrossFit Ceylon and Kaizen Fitness",
  "StrengthSingleFee": "12000",
  "StrengthFourFee": "45000",
  "StrengthEightFee": "95000",
  "OnlineFourFee": "35000",
  "OnlineEightFee": "65000",
  "OnlineTwelveFee": "100000",
  "JuniorTravelPolicy": "As an active PSA touring professional, Tuwin travels internationally for tournaments and training commitments. Parents and guardians must accommodate Tuwin’s confirmed coaching schedule and any necessary rescheduling. Planned travel will be communicated at least two weeks in advance whenever possible.",
  "JuniorRemoteSupportPolicy": "While Tuwin is away, he will remotely monitor each player’s training schedule and progress and provide a structured training plan to follow at no additional coaching charge (FOC). Ongoing communication, guidance and feedback will continue with parents or guardians via WhatsApp or another agreed communication channel.",
  "JuniorMeetingTitle": "Book a meeting",
  "JuniorMeetingDescription": "Meet Tuwin in person to discuss junior coaching, individual development plans, and international squash training opportunities for young players.",
  "JuniorProgramIntro": "An individualised, more detailed development pathway for young squash players, from building sound fundamentals to preparing for competitive match play. Each 60-minute session is tailored to the junior’s age, experience, ability and goals, with progressive drills, clear feedback and a focus on long-term development.",
  "JuniorExperience": "Tuwin previously ran a junior squash programme in Shanghai, China, alongside leading Egyptian squash coaches. His wider experience includes learning from Asian squash legend Ong Beng Hee, WSF Level 3 tutor and mentor Major S. Maniam, Indian squash legend Ritwik Bhattacharya, and men’s singles world champions Jonathon Power (1998) and Grégory Gaultier (2015).",
  "JuniorCoachingDescription": "Structured technical development: individual assessment, grip and swing mechanics, footwork and recovery to the T, movement and court positioning, serve and return, shot accuracy, consistency, tactical decision-making and age-appropriate progression. Sessions include constructive feedback and goals for continued improvement.",
  "JuniorSparringDescription": "One-to-one sparring and guided match play with a PSA touring professional. Focus on point construction, conditioned games, shot selection, court positioning, decision-making under pressure and match preparation, with feedback tailored to the junior’s ability and development goals.",
  "JuniorCoaching1Focus": "Initial assessment, technique corrections and personalised practice goals.",
  "JuniorCoaching4Focus": "Progressive stroke and movement drills, consistency, serve/return and tactical basics.",
  "JuniorCoaching8Focus": "Individual development plan, progressive technical and tactical work, match preparation and final progress review.",
  "JuniorSparring1Focus": "Guided match play with tactical observations and actionable feedback.",
  "JuniorSparring4Focus": "Conditioned games, point construction, movement under pressure and targeted feedback.",
  "JuniorSparring8Focus": "Progressive competitive sparring, tactical variations, competition preparation and final match-play review."
};

export type CoachingSettings = typeof defaultCoaching;
export const keys = ['first-serve', 'foundation', 'complete', 'junior-coaching-1', 'junior-coaching-4', 'junior-coaching-8', 'junior-sparring-1', 'junior-sparring-4', 'junior-sparring-8', 'junior-buddy-1', 'junior-buddy-4', 'junior-buddy-8', 'junior-trio-1', 'junior-trio-4', 'junior-trio-8', 'junior-group-1', 'junior-group-4', 'junior-group-8'] as const;
export type PackageKey = (typeof keys)[number];
export type Program = 'adult' | 'junior-coaching' | 'junior-sparring' | 'junior-buddy' | 'junior-trio' | 'junior-group';
export type CoachingPackage = { key: PackageKey; name: string; sessions: number; fee: number; description: string; validity: string; program: Program; players?: number; savingPercent?: number; individualTotal?: number };
export function getPackages(settings: CoachingSettings): CoachingPackage[] {
  const adult: CoachingPackage[] = [
    { program: 'adult', key: keys[0], name: 'First Serve', sessions: 1, fee: Number(settings.FirstServeFee), description: settings.FirstServeDescription, validity: 'Single 60-minute session' },
    { program: 'adult', key: keys[1], name: 'Foundation', sessions: 4, fee: Number(settings.FoundationFee), description: settings.FoundationDescription, validity: 'Complete within 30 days' },
    { program: 'adult', key: keys[2], name: 'Complete', sessions: 8, fee: Number(settings.CompleteFee), description: settings.CompleteDescription, validity: 'Complete within 60 days' },
  ];
  // Preserve exactly the adult package fee ratio; round to the nearest rupee.
  const single = adult[0].fee;
  const makeJunior = (program: 'junior-coaching' | 'junior-sparring', base: number, name: string, focuses: readonly string[], packageKeys: readonly PackageKey[], bundleFees?: readonly [number, number]): CoachingPackage[] =>
    adult.map((p, i) => ({
      program, key: packageKeys[i], name: name + ' — ' + p.sessions + (p.sessions === 1 ? ' session' : ' sessions'),
      sessions: p.sessions, fee: i === 0 ? base : bundleFees ? bundleFees[i - 1] : Math.round(base * p.fee / single),
      description: focuses[i], validity: p.validity
    }));
  const privateJunior = makeJunior('junior-coaching', Number(settings.JuniorCoachingFee), 'Junior Coaching', [settings.JuniorCoaching1Focus, settings.JuniorCoaching4Focus, settings.JuniorCoaching8Focus], [keys[3], keys[4], keys[5]]);
  const buddyDiscount = Number(settings.JuniorBuddyDiscountPercent);
  const shared = (program: 'junior-buddy' | 'junior-trio' | 'junior-group', players: number, name: string, description: string, packageKeys: readonly PackageKey[], fees?: readonly number[]): CoachingPackage[] => privateJunior.map((p, i) => {
    const individualTotal = players * p.fee;
    const fee = fees ? fees[i] : Math.ceil(individualTotal * (100 - buddyDiscount) / 100);
    return { program, players, key: packageKeys[i], name: `${name} (${players} players) — ${p.sessions} ${p.sessions === 1 ? 'session' : 'sessions'}`, sessions: p.sessions, fee, description, validity: p.validity, ...(fees ? {} : { savingPercent: buddyDiscount, individualTotal }) };
  });
  return [...adult, ...privateJunior,
    ...makeJunior('junior-sparring', Number(settings.JuniorSparringFee), 'Junior Sparring', [settings.JuniorSparring1Focus, settings.JuniorSparring4Focus, settings.JuniorSparring8Focus], [keys[6], keys[7], keys[8]], [Number(settings.JuniorSparring4Fee), Number(settings.JuniorSparring8Fee)]),
    ...shared('junior-buddy', 2, 'Buddy Coaching', settings.JuniorBuddyDescription, [keys[9],keys[10],keys[11]]),
    ...shared('junior-trio', 3, 'Trio Coaching', settings.JuniorTrioDescription, [keys[12],keys[13],keys[14]], [Number(settings.JuniorTrio1Fee),Number(settings.JuniorTrio4Fee),Number(settings.JuniorTrio8Fee)]),
    ...shared('junior-group', 4, 'Small Group Coaching', settings.JuniorGroupDescription, [keys[15],keys[16],keys[17]], [Number(settings.JuniorGroup1Fee),Number(settings.JuniorGroup4Fee),Number(settings.JuniorGroup8Fee)])
  ];
}
// Venue-inclusive package estimates; each booked coaching day is charged only once.
export const courtVenues = [{key:'havelocks',label:'Havelocks'},{key:'cr',label:'CR & FC'},{key:'other',label:'Other court'}] as const;
export type CourtVenue = typeof courtVenues[number]['key'];
export const validCourtVenue = (v:unknown):v is CourtVenue => courtVenues.some(x=>x.key===v);
export function venueDailyFee(settings:CoachingSettings,venue:CourtVenue):number{
  return Number(venue==='havelocks'?settings.HavelocksVenueFee:venue==='cr'?settings.CRVenueFee:settings.OtherVenueFee);
}
export function venuePackageFee(settings:CoachingSettings,pkg:{fee:number;sessions:number},venue:CourtVenue,days=pkg.sessions):number{
  return pkg.fee+venueDailyFee(settings,venue)*days;
}
export const venueLabel=(venue:CourtVenue)=>courtVenues.find(x=>x.key===venue)!.label;
export const money = (n: number) => 'LKR ' + n.toLocaleString('en-LK');
export const localDate = (date: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
export function parseCoachingSettings(value: unknown): CoachingSettings | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const out = { ...defaultCoaching };
  for (const key of Object.keys(defaultCoaching) as (keyof CoachingSettings)[]) {
    const str = String(data[key] ?? ((key.endsWith('VenueFee') || key.startsWith('Bank') || key.startsWith('Junior') || key.startsWith('Strength') || key.startsWith('Online') || key === 'HeroPhotoURL' || key === 'EliteExperience') ? defaultCoaching[key] : '')).trim();
    if (key === 'JuniorBuddyDiscountPercent') {
      if (!/^\d{1,2}$/.test(str) || Number(str) > 99) return null;
      out[key] = str;
    } else if (key.endsWith('Fee') || key === 'TravelPerDay') {
      if (!/^\d{1,7}$/.test(str) || Number(str) < (key === 'TravelPerDay' || key.endsWith('VenueFee') ? 0 : 1)) return null;
      out[key] = str;
    } else if (key === 'BankAccountNumber') {
      if (!/^\d{6,30}$/.test(str)) return null;
      out[key] = str;
    } else if (key === 'HeroPhotoURL') {
      if (str.length > 600 || !/^(https:\/\/[^/\s]+|\/[a-zA-Z0-9_-])/.test(str)) return null;
      out[key] = str;
    } else {
      if (!str || str.length > 600) return null;
      out[key] = str;
    }
  }
  return out;
}

// All private adult and junior coaching/sparring share the same weekly capacity.
export const coachingLimits = { sessionMinutes: 60, dailySessions: 2, weeklySessions: 6, weeklyDays: 3 } as const;
export const coachingLimitText = 'Maximum 2 hours per day and 6 hours per Monday–Sunday week, across no more than 3 coaching days. All sessions require Tuwin’s approval.';
export type ReservedSession = { receipt: string; start: string; end: string };
export function weekStart(day: string) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}
export function capacityError(approved: ReservedSession[], candidate: ReservedSession): string | null {
  const start = new Date(candidate.start), end = new Date(candidate.end);
  if (!Number.isFinite(+start) || +end - +start !== coachingLimits.sessionMinutes * 60000 || localDate(start) !== localDate(new Date(+end - 1))) return 'Choose one 60-minute session within a single Sri Lankan calendar day.';
  const day = localDate(start), week = weekStart(day);
  const inWeek = approved.filter(s => weekStart(localDate(new Date(s.start))) === week);
  const sameDay = inWeek.filter(s => localDate(new Date(s.start)) === day);
  if (approved.some(s => +new Date(s.start) < +end && +new Date(s.end) > +start)) return 'This time overlaps another approved session.';
  if (sameDay.length >= coachingLimits.dailySessions) return 'Daily coaching capacity reached (2 hours).';
  if (inWeek.length >= coachingLimits.weeklySessions) return 'Weekly coaching capacity reached (6 hours).';
  if (new Set([...inWeek.map(s => localDate(new Date(s.start))), day]).size > coachingLimits.weeklyDays) return 'This week already has 3 coaching days.';
  return null;
}
