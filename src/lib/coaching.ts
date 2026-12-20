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
  "EliteExperience": "Tuwin has trained and sparred with two former world No. 1s: Paul Coll, world mixed doubles champion, and Grégory Gaultier, the 2015 men’s singles world champion. He brings insights from these world-class training experiences and his own professional PSA career into every coaching session."
};

export type CoachingSettings = typeof defaultCoaching;
export const keys = ['first-serve', 'foundation', 'complete'] as const;
export type PackageKey = (typeof keys)[number];
export function getPackages(settings: CoachingSettings) {
  return [
    { key: keys[0], name: 'First Serve', sessions: 1, fee: Number(settings.FirstServeFee), description: settings.FirstServeDescription, validity: 'Single 60-minute session' },
    { key: keys[1], name: 'Foundation', sessions: 4, fee: Number(settings.FoundationFee), description: settings.FoundationDescription, validity: 'Complete within 30 days' },
    { key: keys[2], name: 'Complete', sessions: 8, fee: Number(settings.CompleteFee), description: settings.CompleteDescription, validity: 'Complete within 60 days' },
  ];
}
export const money = (n: number) => 'LKR ' + n.toLocaleString('en-LK');
export const localDate = (date: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
export function parseCoachingSettings(value: unknown): CoachingSettings | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const out = { ...defaultCoaching };
  for (const key of Object.keys(defaultCoaching) as (keyof CoachingSettings)[]) {
    const str = String(data[key] ?? ((key.startsWith('Bank') || key === 'HeroPhotoURL' || key === 'EliteExperience') ? defaultCoaching[key] : '')).trim();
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
