import Image from 'next/image';
import Link from 'next/link';
import {fetchWorkbook,getSheetRows} from '@/lib/sheet';

const defaults={
  "Headline": "Your performance deserves an audience.",
  "Intro": "TH Management runs social media for athletes, sports academies, fitness professionals and brands. Share your footage with us. We turn it into stories that bring people to your next match, trial or training session.",
  "WhatsApp": "94784162429",
  "Enquiry": "Hi Team TH, please send me a personalised social media proposal. My account, goals and preferred posting schedule are ",
  "Planning": "We plan posts around competitions, launches and enrolment dates, with a clear goal for each post.",
  "Production": "We edit your footage into Reels and short videos, with subtitles and cuts tailored to each platform.",
  "Publishing": "You approve the content. We schedule and publish it across the accounts in your plan.",
  "Featured account": "Diamond Squash Club",
  "Client logo URL": "/diamond-squash.webp",
  "Account URL": "https://www.instagram.com/diamond.squash/",
  "Account description": "Shanghai, China. For Diamond Squash Club, we plan English and Chinese content around junior development and elite training. Our work includes player spotlights, coaching features and short videos showing daily life at the academy.",
  "Photo 1 URL": "/reports/nationals-lunge.webp",
  "Photo 2 URL": "/lifestyle/mumbai-hike-overlook.webp",
  "Photo 3 URL": "/reports/nationals-rally.webp",
  "Design": "We design match graphics, carousels and announcements that followers can recognise at a glance.",
  "Writing": "We write captions in your voice, from a first-person match report to a clear invitation to book a trial.",
  "Reporting": "Each month we review reach, saves and enquiries, then recommend what to repeat or change.",
  "Branding": "We define your visual style, tone of voice and recurring themes so your profiles feel consistent.",
  "Starting rate": "USD 150",
  "Pricing details": "Your monthly fee depends on how often we post, how much design and video editing you need, the number of platforms and the level of account support. Your proposal lists the deliverables and total monthly fee before you commit.",
  "Why TH": "As a Sri Lankan professional squash player and coach, Tuwin Herath has competed internationally and worked with junior players in Shanghai. That experience shapes how we tell your story, from the work behind a tournament result to the first session a parent wants to see before booking."
};
export const metadata={
  title:'Social Media Management | Team TH',
  description:defaults.Intro,
  alternates:{canonical:'https://tuwinh.com/management'},
  openGraph:{title:'Team TH Management',description:defaults.Intro,url:'https://tuwinh.com/management',images:[{url:'https://tuwinh.com/icon-512.png',width:512,height:512,type:'image/png',alt:'TH Management logo'}]},
  twitter:{card:'summary',title:'Team TH Management',description:defaults.Intro,images:[{url:'https://tuwinh.com/icon-512.png',alt:'TH Management logo'}]}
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
  const steps=[['Strategy & planning',c.Planning],['Graphic design',c.Design],['Reels & video editing',c.Production],['Writing & storytelling',c.Writing],['Account management',c.Publishing],['Monthly reporting',c.Reporting],['Brand development',c.Branding]];
  const heading="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight leading-tight";
  const photos=[c['Photo 1 URL'],c['Photo 2 URL'],c['Photo 3 URL']];
  const label="text-[11px] font-semibold uppercase tracking-[.18em]";
  const wrap="mx-auto w-full max-w-[1320px] px-6 sm:px-12 lg:px-16";
  const button="inline-flex items-center justify-center bg-white text-black px-5 min-h-12 py-3 text-center text-xs font-bold uppercase tracking-wider transition-colors hover:bg-zinc-300";
  return <main className="min-h-screen bg-black font-sans text-white [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4">
    <header className={wrap}>
      <div className="flex items-center justify-between border-b border-white/20 py-5">
        <Link href="/" className="flex flex-col items-center gap-1" aria-label="TH Management home">
          <Image src="/th-monogram.svg" alt="TH" width={64} height={48} priority/>
          <span className="text-[9px] font-semibold uppercase tracking-[.24em]">Management</span>
        </Link>
        <nav aria-label="Management" className="flex items-center gap-4 sm:gap-8 text-xs font-bold uppercase tracking-widest text-zinc-300 [&_a:hover]:text-white">
          <a className="hidden sm:block" href="#services">Services</a>
          <a href="#pricing">Pricing</a>
          <a className="hidden sm:block" href="#client">Client work</a>
          <Link href="/">Tuwin Herath</Link>
        </nav>
      </div>
    </header>
    <section className={wrap+" grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14"}>
      <div className="min-w-0">
        <p className={label+" text-zinc-400"}>Social media management</p>
        <h1 className="mt-5 text-[clamp(1.65rem,9.1vw,4rem)] uppercase font-black leading-[1.02] tracking-[-.04em] lg:text-[clamp(2.55rem,4.65vw,4rem)] [overflow-wrap:anywhere]">{c.Headline}</h1>
        <p className="mt-7 max-w-[28rem] text-base leading-relaxed text-zinc-300 sm:text-lg">{c.Intro}</p>
        <a href={contact} target="_blank" rel="noopener noreferrer" className={button+" mt-9"}>Request a personalised proposal</a>
        <p className="mt-4 text-sm text-zinc-300">From {c['Starting rate']} per month</p>
      </div>
      <div className="relative aspect-[5/4] lg:aspect-[10/11]">
        <Image src={photos[0]} unoptimized fill priority alt="" className="object-cover grayscale"/>
      </div>
    </section>
    <section id="services" className={wrap}>
      <div className="grid gap-10 border-t border-white/20 py-16 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <h2 className={heading}>Our services</h2>
        <ol className="divide-y divide-white/15">{steps.map(([title,body],i)=>
          <li key={title} className="grid grid-cols-[1.6rem_1fr] gap-x-3 gap-y-2 py-6 first:pt-0 last:pb-0 md:grid-cols-[2rem_1fr_1.55fr] md:gap-x-5">
            <span className="pt-1 font-mono text-xs text-zinc-400">0{i+1}</span>
            <h3 className="text-lg font-bold leading-tight">{title}</h3>
            <p className="col-start-2 leading-6 text-zinc-300 md:col-start-3">{body}</p>
          </li>)}</ol>
      </div>
    </section>
    <section id="pricing" className="border-y border-white/15 bg-[#111]">
      <div className={wrap+" grid items-center gap-8 py-16 md:grid-cols-2 md:gap-16"}>
        <div>
          <h2 className={label+" text-zinc-300"}>Monthly investment</h2>
          <p className="mt-5 text-lg">Starting from <strong className="my-2 block text-5xl font-black tracking-tight sm:text-6xl">{c['Starting rate']}</strong> per month</p>
        </div>
        <div>
          <p className="max-w-lg leading-7 text-zinc-300">{c['Pricing details']}</p>
          <a className={button+" mt-6"} href={contact} target="_blank" rel="noopener noreferrer">Request a personalised proposal</a>
          <p className="mt-3 text-sm text-zinc-400">Enquire via WhatsApp</p>
        </div>
      </div>
    </section>
    <div className={wrap}>
      <section id="client" className="grid gap-9 py-16 md:grid-cols-2 md:gap-16 lg:py-24">
        <div>
          <p className={label+" text-zinc-400"}>Featured client</p>
          <div className="mt-5 flex items-center gap-4 sm:gap-6">
            {(c['Featured account']===defaults['Featured account'] || c['Client logo URL']!==defaults['Client logo URL']) &&
              <Image src={c['Client logo URL']} alt={c['Featured account']+' logo'} unoptimized width={104} height={104} className="size-20 shrink-0 object-contain sm:size-24 lg:size-[104px]"/>}
            <h2 className="min-w-0 text-2xl font-extrabold uppercase tracking-tight lg:text-4xl [overflow-wrap:anywhere]">{c['Featured account']}</h2>
          </div>
        </div>
        <div>
          <p className="max-w-md text-lg leading-8 text-zinc-300">{c['Account description']}</p>
          <a className="mt-5 inline-block border-b border-white/60 py-2 text-sm font-medium hover:border-white" href={c['Account URL']} target="_blank" rel="noopener noreferrer">View on Instagram</a>
        </div>
      </section>
      <section className="grid gap-6 border-t border-white/20 py-14 md:grid-cols-2 md:gap-16">
        <h2 className={heading}>Why TH Management</h2>
        <p className="max-w-lg leading-7 text-zinc-300">{c['Why TH']}</p>
      </section>
      <div className="grid grid-cols-[2fr_3fr] gap-3 sm:gap-6">
        {photos.slice(1).map((src,i)=><div key={i} className="relative h-[clamp(10rem,26vw,22rem)]"><Image src={src} unoptimized fill alt="" className="object-cover grayscale"/></div>)}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-6 py-12">
        <span className="text-sm text-zinc-400">© {new Date().getFullYear()} Team TH Management</span>
        <a className={button} href={contact} target="_blank" rel="noopener noreferrer">Request a proposal</a>
      </footer>
    </div>
  </main>;
}