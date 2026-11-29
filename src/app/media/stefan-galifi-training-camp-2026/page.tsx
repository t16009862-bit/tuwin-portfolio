import Link from 'next/link';

export const metadata = {
  title: 'Tuwin Herath Completes Second Training Camp with Stephan Galifi',
  description: 'Sri Lankan squash player Tuwin Osanda Herath completes his second training camp with START Academy coach Stephan Galifi in Mumbai.',
};

export default function StephanGalifiTrainingReport() {
  return (
    <main className="min-h-screen bg-[#06070a] px-4 py-10 text-white sm:px-7">
      <article className="mx-auto max-w-4xl">
        <Link href="/media" className="text-sm text-cyan-400 hover:underline">← Media &amp; Press</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.25em] text-cyan-300">Training Report · Mumbai · 29 November 2026</p>
        <h1 className="mt-3 text-3xl font-extrabold uppercase sm:text-5xl">Tuwin Herath Completes Second Training Camp with Stephan Galifi</h1>
        <p className="mt-5 text-lg leading-relaxed text-slate-300">Sri Lankan professional squash player Tuwin Osanda Herath has successfully completed his second training camp with Stephan Galifi, the former professional who represented Italy and is now an international movement coach with START Academy.</p>
        <figure className="mt-8 overflow-hidden rounded-2xl border border-white/10">
          <img src="/reports/stefan-galifi-training-camp-2026.jpg" alt="Tuwin Herath with coach Stephan Galifi after his second training camp" className="block h-auto w-full" />
          <figcaption className="bg-white/5 px-4 py-3 text-sm text-slate-400">Tuwin Herath with Stephan Galifi following the training camp.</figcaption>
        </figure>
        <section className="mt-8 space-y-5 text-base leading-8 text-slate-300">
          <p>The camp marks Herath’s second training block with Galifi as he continues developing his game on the international squash circuit. Galifi was born in France, represented Italy during his professional playing career, and reached the world top 40.</p>
          <p>Now part of START Academy’s coaching team, Galifi specializes in squash-specific movement, fitness and technique. His experience as a former touring professional brings a high-performance perspective to Herath’s preparation.</p>
          <p>Herath’s continued work with experienced international coaches reflects his commitment to improving his movement, conditioning and technical execution as he prepares for upcoming competition.</p>
          <p className="border-t border-white/10 pt-5 text-sm text-slate-500">Coach profile: <a href="https://www.startfoundation.in/coaching-team" target="_blank" rel="noreferrer" className="text-cyan-300 underline">START Academy coaching team</a>.</p>
        </section>
      </article>
    </main>
  );
}
