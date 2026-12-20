export const defaultCoaching = {
  "FirstServeFee": "7500",
  "FoundationFee": "28000",
  "CompleteFee": "52000",
  "TravelPerDay": "600",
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
  "JuniorSparringFee": "10000",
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
export const keys = ['first-serve', 'foundation', 'complete', 'junior-coaching-1', 'junior-coaching-4', 'junior-coaching-8', 'junior-sparring-1', 'junior-sparring-4', 'junior-sparring-8'] as const;
export type PackageKey = (typeof keys)[number];
export type Program = 'adult' | 'junior-coaching' | 'junior-sparring';
export type CoachingPackage = { key: PackageKey; name: string; sessions: number; fee: number; description: string; validity: string; program: Program };
export function getPackages(settings: CoachingSettings): CoachingPackage[] {
  const adult: CoachingPackage[] = [
    { program: 'adult', key: keys[0], name: 'First Serve', sessions: 1, fee: Number(settings.FirstServeFee), description: settings.FirstServeDescription, validity: 'Single 60-minute session' },
    { program: 'adult', key: keys[1], name: 'Foundation', sessions: 4, fee: Number(settings.FoundationFee), description: settings.FoundationDescription, validity: 'Complete within 30 days' },
    { program: 'adult', key: keys[2], name: 'Complete', sessions: 8, fee: Number(settings.CompleteFee), description: settings.CompleteDescription, validity: 'Complete within 60 days' },
  ];
  // Preserve exactly the adult package fee ratio; round to the nearest rupee.
  const single = adult[0].fee;
  const makeJunior = (program: 'junior-coaching' | 'junior-sparring', base: number, name: string, focuses: readonly string[], packageKeys: readonly PackageKey[]): CoachingPackage[] =>
    adult.map((p, i) => ({
      program, key: packageKeys[i], name: name + ' — ' + p.sessions + (p.sessions === 1 ? ' session' : ' sessions'),
      sessions: p.sessions, fee: i === 0 ? base : Math.round(base * p.fee / single),
      description: focuses[i], validity: p.validity
    }));
  return [...adult,
    ...makeJunior('junior-coaching', Number(settings.JuniorCoachingFee), 'Junior Coaching', [settings.JuniorCoaching1Focus, settings.JuniorCoaching4Focus, settings.JuniorCoaching8Focus], [keys[3], keys[4], keys[5]]),
    ...makeJunior('junior-sparring', Number(settings.JuniorSparringFee), 'Junior Sparring', [settings.JuniorSparring1Focus, settings.JuniorSparring4Focus, settings.JuniorSparring8Focus], [keys[6], keys[7], keys[8]])
  ];
}
export const money = (n: number) => 'LKR ' + n.toLocaleString('en-LK');
export const localDate = (date: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
export function parseCoachingSettings(value: unknown): CoachingSettings | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const out = { ...defaultCoaching };
  for (const key of Object.keys(defaultCoaching) as (keyof CoachingSettings)[]) {
    const str = String(data[key] ?? ((key.startsWith('Bank') || key.startsWith('Junior') || key === 'HeroPhotoURL' || key === 'EliteExperience') ? defaultCoaching[key] : '')).trim();
    if (key.endsWith('Fee') || key === 'TravelPerDay') {
      if (!/^\d{1,7}$/.test(str) || Number(str) < (key === 'TravelPerDay' ? 0 : 1)) return null;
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
