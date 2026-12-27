'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { defaultCoaching, getPackages, localDate, money, parseCoachingSettings, coachingLimitText, courtVenues, venuePackageFee, type CourtVenue, type PackageKey } from '@/lib/coaching';

const inputClass = 'w-full rounded-lg border border-white/20 bg-[#111c2b] px-3 py-3 text-white outline-none focus:border-cyan-accent [color-scheme:dark]';
export default function CoachingBooking() {
  const [settings, setSettings] = useState(defaultCoaching);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [venue,setVenue]=useState<CourtVenue>('havelocks');
  const [selected, setSelected] = useState<PackageKey>('first-serve');
  const [status, setStatus] = useState('');
  const [successful, setSuccessful] = useState(false);
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState('');
  useEffect(() => {
    setToday(localDate(new Date()));
    fetch('/api/coaching', { cache: 'no-store' })
      .then(async res => {
        if (!res.ok) throw Error();
        const data = await res.json();
        const next = parseCoachingSettings(data.settings);
        if (!next) throw Error();
        setSettings(next); setReady(data.ready === true);
      }).catch(() => setReady(false)).finally(() => setLoaded(true));
  }, []);
  const packages = getPackages(settings);
  const price=(p:{fee:number;sessions:number})=>venuePackageFee(settings,p,venue);
  const adult = packages.filter(p => p.program === 'adult');
  const juniorGroups = [
    { program: 'junior-coaching', label: 'Junior coaching', description: settings.JuniorCoachingDescription },
    { program: 'junior-sparring', label: 'Junior sparring', description: settings.JuniorSparringDescription },
    { program: 'junior-buddy', label: 'Buddy coaching · 2 players', description: settings.JuniorBuddyDescription },
    { program: 'junior-trio', label: 'Trio coaching · 3 players', description: settings.JuniorTrioDescription },
    { program: 'junior-group', label: 'Small group coaching · 4 players', description: settings.JuniorGroupDescription }
  ] as const;
  const pkg = packages.find(p => p.key === selected) ?? packages[0];
  const isJunior = pkg.program !== 'adult';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy || !ready) return;
    setBusy(true); setStatus('Submitting your request…'); setSuccessful(false);
    const form = e.currentTarget, data = new FormData(form);
    try {
      const res = await fetch('/api/coaching', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify({
        ...Object.fromEntries(data), package: selected, terms: data.get('terms') === 'on', guardianConsent: data.get('guardianConsent') === 'on', fee: pkg.fee, venue, total:price(pkg)
      }) });
      const result = await res.json();
      if (!res.ok || !result.success) throw Error(result.error || 'Could not submit. Please try again.');
      setSuccessful(true); form.reset();
      const receipt = result.receipt ? ' Reference: ' + result.receipt.slice(0,8).toUpperCase() + '.' : '';
      setStatus(result.delivery === 'private-inbox'
        ? 'Your request was saved, but the email notification could not be delivered. Please also email Tuwin directly.' + receipt
        : result.delivery === 'already-received' ? 'This request is already recorded and awaiting review.' + receipt
        : 'Your request has been sent to Tuwin for review. This is not a confirmed booking. He will contact you to arrange the session.' + receipt);
    } catch (err) { setStatus(err instanceof Error ? err.message : 'Unable to send the request. Try again.'); }
    finally { setBusy(false); }
  }
  return (
    <>
      <section aria-labelledby="rates">
        <h2 id="rates" className="text-2xl font-black uppercase tracking-wide sm:text-3xl">Adult recreational play & coaching</h2>
        <p className="mt-2 text-slate-300">For adult recreational players who want to improve technique, fitness and match play. All sessions are 60 minutes of private, one-to-one coaching.</p>
        <label className="mt-5 block max-w-xs text-sm font-bold">Court location<select className={inputClass+' mt-2'} value={venue} onChange={e=>setVenue(e.target.value as CourtVenue)}>{courtVenues.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
        <p className="mt-2 text-sm text-slate-400">Prices below reflect your selected court location. Court rental is payable separately. Package estimates assume one session per day; the final total is confirmed before payment.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {adult.map(p => (
            <article className={'flex flex-col rounded-2xl border bg-white/5 p-6 ' + (selected === p.key ? 'border-cyan-accent' : 'border-white/15')} key={p.key}>
              <h3 className="text-xl font-bold">{p.name}</h3>
              <p className="mt-2 text-sm text-slate-300">{p.sessions} × 60-minute {p.sessions === 1 ? 'session' : 'sessions'}</p>
              <p className="mt-4 text-3xl font-black text-cyan-accent">{money(price(p))}</p>
              <p className="text-sm text-slate-400">Package price</p>
              <p className="mt-4 flex-1 leading-relaxed text-slate-300">{p.description}</p>
              <p className="mt-4 text-sm text-white">{p.validity}</p>
<p className="mt-3 text-xs text-slate-400">Court rental not included</p>
              <a href="#booking" onClick={() => setSelected(p.key)} className="mt-5 block rounded-full border border-cyan-accent py-3 text-center text-sm font-bold text-cyan-accent transition hover:bg-cyan-accent hover:text-black">{selected === p.key ? 'Request this package' : 'Select package'}</a>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-300">Package prices depend on the selected court location and the agreed number of coaching days. Court rental is payable separately.</p>
      </section>
      <section id="junior-programme" aria-labelledby="junior-rates" className="mt-12 scroll-mt-8 border-t border-white/10 pt-10">
        <div className="max-w-4xl">
          <h2 id="junior-rates" className="text-2xl font-black uppercase tracking-wide sm:text-3xl">Junior squash development programme</h2>
          <p className="mt-3 leading-relaxed text-slate-300">{settings.JuniorProgramIntro}</p>
          <div className="mt-5 border-l-2 border-cyan-accent pl-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-accent">International junior development experience</h3>
            <p className="mt-2 leading-relaxed text-slate-300">{settings.JuniorExperience}</p>
          </div>
          <div className="mt-6 rounded-2xl border border-cyan-accent/30 bg-cyan-accent/5 p-5 sm:p-6" aria-labelledby="junior-travel-policy">
            <h3 id="junior-travel-policy" className="text-lg font-bold text-white">Training continuity while Tuwin is on tour</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{settings.JuniorTravelPolicy}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{settings.JuniorRemoteSupportPolicy}</p>
            <a href="#meeting" className="mt-4 inline-flex rounded-full bg-cyan-accent px-5 py-3 text-sm font-bold text-black hover:bg-white">Book a meeting</a>
          </div>
          <p className="mt-5 text-sm text-slate-300">Choose private technical coaching, focused sparring or shared coaching with a sibling or friends. Groups are matched by ability and limited to four players.</p>
          <label className="mt-4 block max-w-xs text-sm font-bold">Court location<select className={inputClass+' mt-2'} value={venue} onChange={e=>setVenue(e.target.value as CourtVenue)}>{courtVenues.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {juniorGroups.map(group => (
            <article key={group.program} className={'rounded-2xl border bg-white/5 p-5 sm:p-6 ' + (pkg.program === group.program ? 'border-cyan-accent' : 'border-white/15')}>
              <h3 className="text-xl font-bold">{group.label}</h3>
              <p className="mt-3 min-h-0 leading-relaxed text-slate-300">{group.description}</p>
              <div className="mt-5 grid gap-3">
                {packages.filter(p => p.program === group.program).map(p => (
                  <div key={p.key} className={'rounded-xl border p-4 ' + (selected === p.key ? 'border-cyan-accent/80 bg-cyan-accent/5' : 'border-white/10 bg-[#111c2b]')}>
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                      <div><h4 className="font-bold text-white">{p.sessions} × 60-minute {p.sessions === 1 ? 'session' : 'sessions'}</h4><p className="text-xs text-slate-400">{p.validity}</p></div>
                      <p className="text-lg font-black text-cyan-accent">{money(price(p))}</p>
                    </div>
                    {p.players && <p className="mt-2 text-xs text-slate-300">Total for {p.players} players · {money(p.fee / p.players)} per player (coaching only)</p>}
                    {p.savingPercent !== undefined && p.individualTotal !== undefined && <div className="mt-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200"><strong>Save {p.savingPercent}%</strong> on coaching fees vs. two individual packages · {money(p.individualTotal - p.fee)} saved</div>}
                    {!p.players && <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.description}</p>}

                    <a href="#booking" onClick={() => setSelected(p.key)} aria-label={'Request ' + p.name} className="mt-3 block rounded-full border border-cyan-accent py-2.5 text-center text-sm font-bold text-cyan-accent transition hover:bg-cyan-accent hover:text-black">{selected === p.key ? 'Request this package' : 'Select package'}</a>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-300">Prices reflect the selected court location. Court rental is paid separately by the client. A parent or guardian must request junior sessions; availability and suitability are confirmed by Tuwin before booking.</p>
      </section>
      <section id="booking" className="mt-12 scroll-mt-8 grid gap-8 rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-2xl font-black uppercase">Request your preferred time</h2>
          <p className="mt-3 leading-relaxed text-slate-300">Choose a package and suggest a date and time for your first session. Tuwin will review availability and contact you before the booking is confirmed. Sessions are limited to 2 hours per day, 6 hours per week and 3 coaching days per week.</p>
          <h3 className="mt-7 font-bold">Booking terms</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>Package fees are payable in advance once arrangements are confirmed.</li>
            <li>Cancel at least 24 hours before the session; late cancellations are chargeable.</li>
            <li>Four-session packages: complete within 30 days. Eight-session packages: within 60 days.</li>
            <li>{coachingLimitText} Coaching days are arranged by mutual agreement.</li>
            {isJunior && <><li>{settings.JuniorTravelPolicy}</li><li>{settings.JuniorRemoteSupportPolicy}</li></>}
          </ul>
          <p className="mt-5 text-sm text-slate-300">No payment is collected when sending a request.</p>
          <div className="mt-6 rounded-xl border border-white/10 bg-[#111c2b] p-4 sm:p-5">
            <h3 className="font-bold text-white">Bank transfer details</h3>
            <p className="mt-2 text-sm text-slate-300">Please make payment only after Tuwin confirms your booking and final amount.</p>
            <dl className="mt-4 grid gap-y-3 text-sm">
              <div><dt className="text-slate-400">Account holder</dt><dd className="mt-0.5 font-semibold text-white">{settings.BankAccountHolder}</dd></div>
              <div><dt className="text-slate-400">Bank</dt><dd className="mt-0.5 font-semibold text-white">{settings.BankName}</dd></div>
              <div><dt className="text-slate-400">Branch</dt><dd className="mt-0.5 font-semibold text-white">{settings.BankBranch}</dd></div>
              <div><dt className="text-slate-400">Account number</dt><dd className="mt-0.5 select-all break-all font-mono text-lg font-bold tracking-wide text-cyan-accent">{settings.BankAccountNumber}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-slate-400">Use your booking reference when making a transfer.</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold">Package<select className={inputClass+' mt-2'} value={selected} onChange={e=>setSelected(e.target.value as PackageKey)}><optgroup label="Adult recreational coaching">{adult.map(p=><option key={p.key} value={p.key}>{p.name} — {money(price(p))}</option>)}</optgroup>{juniorGroups.map(group=><optgroup key={group.program} label={group.label}>{packages.filter(p => p.program === group.program).map(p=><option key={p.key} value={p.key}>{p.name} — {money(price(p))}</option>)}</optgroup>)}</select></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Preferred date<input className={inputClass+' mt-2'} name="date" type="date" min={today || undefined} required /></label>
            <label className="block text-sm font-semibold">Preferred start time<input className={inputClass+' mt-2'} name="time" type="time" required /></label>
          </div>
          <p className="text-xs text-slate-400">Times are in Sri Lanka time (UTC+05:30). Session duration: 60 minutes.</p>
          {isJunior && <p className="rounded-lg border border-cyan-accent/30 p-3 text-sm text-slate-300">For junior sessions, please provide the parent or guardian’s contact details, not the child’s personal information.</p>}
          <label className="block text-sm font-semibold">{isJunior ? "Parent / guardian full name" : "Full name"}<input className={inputClass+' mt-2'} name="name" autoComplete="name" maxLength={120} required /></label>
          <label className="block text-sm font-semibold">{isJunior ? "Parent / guardian email" : "Email address"}<input className={inputClass+' mt-2'} name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label className="block text-sm font-semibold">{isJunior ? "Parent / guardian phone / WhatsApp (optional)" : "Phone / WhatsApp (optional)"}<input className={inputClass+' mt-2'} name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
          <label className="block text-sm font-semibold">Court location<select className={inputClass+' mt-2'} value={venue} onChange={e=>setVenue(e.target.value as CourtVenue)}>{courtVenues.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
          {venue==='other'&&<label className="block text-sm font-semibold">Court name<input className={inputClass+' mt-2'} name="court" maxLength={160} placeholder="Court or area" required /></label>}
          <div className="hidden" aria-hidden="true"><label>Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <div className="rounded-lg border border-white/10 p-4 text-sm text-slate-300">
            <p>Estimated package total: <strong className="text-white">{money(price(pkg))}</strong></p>
            <p className="mt-1 text-xs">One session per day; court rental separate. Final amount confirmed before payment.</p>
          </div>
          {isJunior && <label className="flex items-start gap-3 text-sm text-slate-300"><input className="mt-1 size-4 accent-cyan-400" name="guardianConsent" type="checkbox" required />I am a parent, guardian or authorised adult arranging the session for the participating junior player(s).</label>}
          <label className="flex items-start gap-3 text-sm text-slate-300"><input className="mt-1 size-4 accent-cyan-400" name="terms" type="checkbox" required />I accept the booking terms{isJunior ? ', including Tuwin’s tour schedule and the remote training arrangements,' : ''} and understand this is a request, not a confirmed booking. Tuwin may contact me using the details provided.</label>
          <button className="w-full rounded-full bg-cyan-accent px-5 py-4 text-sm font-black uppercase tracking-wider text-black hover:bg-white disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || !ready} type="submit">{busy ? 'Sending…' : !loaded ? 'Loading booking form…' : 'Send booking request'}</button>
          {loaded && !ready && <p role="alert" className="text-sm text-orange-300">Online booking is temporarily unavailable. <a href="mailto:tuwinosanda@gmail.com?subject=Coaching%20request" className="underline">Email Tuwin directly.</a></p>}
          {status && <p role="status" aria-live="polite" className={'rounded-lg border p-4 text-sm ' + (successful ? 'border-cyan-400/40 text-cyan-200' : 'border-white/20 text-white')}>{status}</p>}
        </form>
      </section>
    </>
  );
}
