import Link from 'next/link';

export const metadata = {
  title: 'Tuwin Herath Completes Second Training Camp with Stephan Galifi',
  description: 'Sri Lankan squash player Tuwin Osanda Herath has completed his second training camp with Stephan Galifi, who now coaches at Otters Club in Mumbai.',
};

export default function StephanGalifiTrainingReport() {
  return (
    <main className="min-h-screen bg-[#06070a] px-4 py-10 text-white sm:px-7">
      <article className="mx-auto max-w-4xl">
        <Link href="/media" className="text-sm text-cyan-400 hover:underline">← Media &amp; Press</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.25em] text-cyan-300">Training Report · Mumbai · 29 November 2026</p>
        <h1 className="mt-3 text-3xl font-extrabold uppercase sm:text-5xl">Tuwin Herath Completes Second Training Camp with Stephan Galifi</h1>
        <p className="mt-5 text-lg leading-relaxed text-slate-300">Sri Lankan squash player Tuwin Osanda Herath has completed his second training camp with Stephan Galifi. The former touring professional now coaches at Otters Club in Mumbai.</p>
        <figure className="mt-8 overflow-hidden rounded-2xl border border-white/10">
          <img src="/reports/stefan-galifi-training-camp-2026.jpg" alt="Tuwin Herath with coach Stephan Galifi after his second training camp" className="block h-auto w-full" />
          <figcaption className="bg-white/5 px-4 py-3 text-sm text-slate-400">Tuwin Herath with Stephan Galifi following the training camp.</figcaption>
        </figure>
        <section className="mt-8 space-y-5 text-base leading-8 text-slate-300">
          <p>Born in France, Galifi represented Italy on the professional circuit and reached the world top 40. He coached in Ukraine before he began working with players at START Academy in 2018. His coaching focuses on squash footwork, fitness and technique.</p>
          <p>Herath also competed in Mumbai this November, finishing third at the START PSA Satellite. In his semifinal he saved five match balls to draw level at 10–10 in the deciding game.</p>
          <p><Link href="/media/start-psa-satellite-2026" className="text-cyan-300 underline">Read the Mumbai tournament report</Link></p>
          <p className="border-t border-white/10 pt-5 text-sm text-slate-400"><a href="https://www.startfoundation.in/coaching-team" target="_blank" rel="noreferrer" className="text-cyan-300 underline">Galifi’s coaching background</a> · <a href="https://www.ottersclub.com/facilities/squash" target="_blank" rel="noreferrer" className="text-cyan-300 underline">Squash at Otters Club</a></p>
        </section>
      </article>
    </main>
  );
}
