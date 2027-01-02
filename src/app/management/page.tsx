import Image from 'next/image';
import Link from 'next/link';
import {fetchWorkbook,getSheetRows} from '@/lib/sheet';

const defaults={
  "Headline": "Social media management",
  "Intro": "You run the club. We run your Instagram. Team TH turns your photos and videos into match reports, training highlights and stories that help new players find you.",
  "WhatsApp": "94784162429",
  "Enquiry": "Hi Team TH, I’m interested in social media management. My Instagram page is ",
  "Planning": "We build a monthly calendar around your training sessions, events and sign-up dates.",
  "Production": "Upload your photos and clips to a shared folder. We edit Reels, design carousels and write captions in your voice.",
  "Publishing": "You review the content before we schedule it. We track reach, saves and enquiries to plan the next month.",
  "Featured account": "Diamond Squash Club",
  "Account URL": "https://www.instagram.com/diamond.squash/",
  "Account description": "Junior development and elite squash in Shanghai. See how the club shares its training and community on Instagram.",
  "Photo 1 URL": "/reports/nationals-lunge.webp",
  "Photo 2 URL": "/lifestyle/mumbai-hike-overlook.webp",
  "Photo 3 URL": "/reports/nationals-rally.webp"
};
export const metadata={
  title:'Social Media Management | Team TH',
  description:defaults.Intro,
  alternates:{canonical:'https://tuwinh.com/management'},
  openGraph:{title:'Team TH Management',description:defaults.Intro,url:'https://tuwinh.com/management',images:['https://tuwinh.com/reports/nationals-lunge.webp']},
  twitter:{card:'summary_large_image',title:'Team TH Management',description:defaults.Intro,images:['https://tuwinh.com/reports/nationals-lunge.webp']}
};

async function content(){
  const row=getSheetRows(await fetchWorkbook(),'WebsiteSections').filter(x=>x.Section==='Social Media Management').at(-1);
  const data=JSON.parse(String(row?.Value||'{}'));
  const copy={...defaults};
  for(const key of Object.keys(copy) as (keyof typeof defaults)[]){
    const value=typeof data?.[key]==='string'?data[key].trim():'';
    if(!value)continue;
    if(key.endsWith('URL')&&!/^(https:\/\/[^/\s]+|\/[A-Za-z0-9_-])/.test(value))continue;
    if(key==='WhatsApp'&&!/^[1-9]\d{7,14}$/.test(value))continue;
    copy[key]=value;
  }
  return copy;
}

export default async function Management(){
  const c=await content().catch(()=>defaults);
  const contact='https://wa.me/'+c.WhatsApp+'?text='+encodeURIComponent(c.Enquiry.trim()+' ');
  const steps=[['01','Planning',c.Planning],['02','Content creation',c.Production],['03','Publishing & reporting',c.Publishing]];
  const photos=[c['Photo 1 URL'],c['Photo 2 URL'],c['Photo 3 URL']];
  return <main className="min-h-screen bg-[#06070a] text-white">
    <div className="mx-auto max-w-6xl px-5 sm:px-9">
      <header className="flex items-center justify-between border-b border-white/15 py-5">
        <Link href="/" aria-label="TH Management, back to Tuwin Herath" className="flex flex-col items-center">
          <Image src="/th-monogram.svg" alt="TH" width={78} height={59} priority/>
          <span className="text-[10px] font-bold uppercase tracking-[0.21em] text-cyan-accent">Management</span>
        </Link>
        <Link className="py-3 text-sm text-slate-300 hover:text-white" href="/">← Tuwin Herath</Link>
      </header>
      <section className="grid items-center gap-12 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.22em] text-cyan-accent">Team TH  /  Instagram</p>
          <h1 className="text-[clamp(1.75rem,8.4vw,4.25rem)] font-black uppercase leading-[1.02] tracking-[-0.045em] [overflow-wrap:anywhere] lg:text-[clamp(3rem,5.15vw,3.75rem)]">{c.Headline}</h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300 sm:text-lg">{c.Intro}</p>
          <a href={contact} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-cyan-accent px-6 text-sm font-bold text-black hover:bg-white">Discuss your page on WhatsApp ↗</a>
        </div>
        <div className="grid grid-cols-[1.25fr_1fr] grid-rows-2 gap-2 overflow-hidden rounded-2xl bg-[#0c1c21] aspect-[6/5]">
          {photos.map((url,i)=><figure key={i} className={'relative min-h-0 '+(i===0?'row-span-2':'')}>
            <Image src={url} unoptimized fill sizes="(min-width:1024px) 25vw, 55vw" priority={i===0} alt="" className="object-cover"/>
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-9 text-[10px] font-bold uppercase tracking-widest sm:text-xs">{['Match day','Off court','Training'][i]}</figcaption>
          </figure>)}
        </div>
      </section>
      <section className="border-t border-white/15 py-10">
        <h2 className="text-3xl font-bold tracking-tight">How we manage your page</h2>
        <div className="mt-7 grid gap-7 md:grid-cols-3">{steps.map(([n,title,body])=>
          <div key={n}><h3 className="text-lg font-bold"><span className="mr-3 text-sm text-cyan-accent">{n}</span>{title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">{body}</p></div>)}</div>
      </section>
      <section className="mb-10 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-cyan-400/20 bg-[#0c1c21] p-6 sm:p-9">
        <div className="max-w-xl"><p className="text-xs font-bold uppercase tracking-widest text-cyan-accent">Featured account</p>
        <h2 className="mt-2 text-2xl font-bold">{c['Featured account']}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">{c['Account description']}</p></div>
        <a className="rounded-full border border-white/40 px-5 py-3 text-sm font-bold hover:border-cyan-accent" href={c['Account URL']} target="_blank" rel="noopener noreferrer">View on Instagram ↗</a>
      </section>
      <footer className="flex flex-wrap justify-between gap-4 border-t border-white/15 py-7 text-sm text-slate-400">
        <span>© {new Date().getFullYear()} Team TH. All rights reserved.</span>
        <a className="text-cyan-accent" href={contact} target="_blank" rel="noopener noreferrer">Request a proposal ↗</a>
      </footer>
    </div>
  </main>;
}