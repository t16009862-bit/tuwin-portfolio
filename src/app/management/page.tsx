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
  "Client logo URL": "/diamond-mark.webp",
  "Account URL": "https://www.instagram.com/diamond.squash/",
  "Account description": "Shanghai, China. For Diamond Squash Club, we plan English and Chinese content around junior development and elite training. Our work includes player spotlights, coaching features and short videos showing daily life at the academy.",
  "Photo 1 URL": "/reports/nationals-lunge.webp",
  "Photo 2 URL": "/diamond-post.webp",
  "Photo 3 URL": "/diamond-story.webp",
  "Design": "We design match graphics, carousels and announcements that followers can recognise at a glance.",
  "Writing": "We write captions in your voice, from a first-person match report to a clear invitation to book a trial.",
  "Reporting": "Each month we review reach, saves and enquiries, then recommend what to repeat or change.",
  "Branding": "We define your visual style, tone of voice and recurring themes so your profiles feel consistent.",
  "Starting rate": "USD 150",
  "Pricing details": "Tell us what you want to promote and how often you want to post. We’ll recommend a plan with a clear monthly fee. Add more posts, video editing or extra platforms as your audience grows.",
  "Why TH": "As a professional squash player and coach, Tuwin Herath knows what happens between matches. For Diamond Squash Club in Shanghai, we turned everyday coaching advice into a post players can save and a training Story they can share.",
  "Rate pitch": "Turn your training clips into a month of planned posts, edited videos and captions in your voice.",
  "Post caption": "Instagram post · Coaching philosophy",
  "Story caption": "Instagram Story · Training mindset"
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
  const whatsapp=<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" className="shrink-0" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93a7.898 7.898 0 0 0-2.327-5.607M7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.25a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.1-1.17-.578-1.353-.646-.182-.067-.315-.1-.445.1-.133.197-.513.646-.627.775-.116.133-.232.148-.43.05-1.17-.578-1.94-1.033-2.717-2.328-.205-.353.205-.329.59-1.096.067-.133.033-.247-.017-.346-.05-.1-.445-1.076-.61-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.197-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.1.133 1.398 2.137 3.39 2.997.473.205.842.327 1.129.418.474.151.905.129 1.246.078.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.047-.084-.18-.133-.38-.232"/>
                </svg>;
  const instagram=<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.25"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>;
  const button="inline-flex gap-3 items-center justify-center bg-white text-black px-5 min-h-12 py-3 text-center text-xs font-bold uppercase tracking-wider transition-colors hover:bg-zinc-300";
  return <main className="min-h-screen bg-black font-sans text-white [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4">
    <header className="sticky top-0 z-[60] bg-black"><div className={wrap}>
      <div className="flex items-center justify-between border-b border-white/20 py-5">
        <Link href="/" className="flex flex-col items-center gap-1" aria-label="TH Management home">
          <Image src="/th-monogram.svg" alt="TH" width={64} height={48} priority/>
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-[.2em]">Management</span>
        </Link>
        <nav aria-label="Management" className="flex items-center gap-4 sm:gap-8 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-zinc-300 [&_a:hover]:text-white">
          <a className="hidden sm:block" href="#services">Services</a>
          <a href="#pricing">Pricing</a>
          <a className="hidden sm:block" href="#client">Client work</a>
          <Link href="/">Tuwin Herath</Link>
        </nav>
      </div>
    </div></header>
    <section className={wrap+" grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14"}>
      <div className="min-w-0">
        <div className="border-l-4 border-white pl-4">
          <p className="text-[clamp(1.3rem,6vw,2.1rem)] font-black uppercase leading-none tracking-tight">TH Management</p>
          <p className="mt-2 text-[10px] sm:text-xs font-bold uppercase tracking-[.18em] text-zinc-300">Social media for sport &amp; fitness</p>
        </div>
        <h1 className="mt-5 text-[clamp(1.65rem,9.1vw,4rem)] uppercase font-black leading-[1.02] tracking-[-.04em] lg:text-[clamp(2.55rem,4.65vw,4rem)] [overflow-wrap:anywhere]">{c.Headline}</h1>
        <p className="mt-7 max-w-[28rem] text-base leading-relaxed text-zinc-300 sm:text-lg">{c.Intro}</p>
        <a href={contact} target="_blank" rel="noopener noreferrer" className={button+" mt-9"}>{whatsapp} Request a personalised proposal</a>
        <p className="mt-5 max-w-md text-base leading-6 text-zinc-300"><strong className="text-white">Plans start at {c['Starting rate']} a month.</strong> {c['Rate pitch']}</p>
      </div>
      <div className="relative aspect-[5/4] lg:aspect-[10/11]">
        <Image src={photos[0]} unoptimized fill priority alt="" className="object-cover grayscale"/>
      </div>
    </section>
    <section id="services" className={wrap+" scroll-mt-28"}>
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
    <section id="pricing" className="scroll-mt-28 border-y border-white/15 bg-[#111]">
      <div className={wrap+" grid items-center gap-8 py-16 md:grid-cols-2 md:gap-16"}>
        <div>
          <h2 className={label+" text-zinc-300"}>Monthly investment</h2>
          <p className="mt-5 text-lg">Starting from <strong className="my-2 block text-5xl font-black tracking-tight sm:text-6xl">{c['Starting rate']}</strong> per month</p>
        </div>
        <div>
          <p className="max-w-lg leading-7 text-zinc-300">{c['Pricing details']}</p>
          <a className={button+" mt-6"} href={contact} target="_blank" rel="noopener noreferrer">{whatsapp} Request a personalised proposal</a>
          <p className="mt-3 text-sm text-zinc-400">Enquire via WhatsApp</p>
        </div>
      </div>
    </section>
    <div className={wrap}>
      <section id="client" className="scroll-mt-28 grid gap-9 py-16 md:grid-cols-2 md:gap-16 lg:py-24">
        <div>
          <p className={label+" text-zinc-400"}>Featured client</p>
          <div className="mt-5 flex items-center gap-4 sm:gap-6">
            {(c['Featured account']===defaults['Featured account'] || c['Client logo URL']!==defaults['Client logo URL']) &&
              <Image src={c['Client logo URL']} alt={c['Featured account']+' logo'} unoptimized width={224} height={224} className="w-[42%] max-w-56 shrink-0 object-contain"/>}
            <h2 className="min-w-0 text-xl font-extrabold uppercase tracking-tight lg:text-3xl [overflow-wrap:anywhere]">{c['Featured account']}</h2>
          </div>
        </div>
        <div>
          <p className="max-w-md text-lg leading-8 text-zinc-300">{c['Account description']}</p>
          <a className={button+" mt-6"} href={c['Account URL']} target="_blank" rel="noopener noreferrer">{instagram} Visit Instagram</a>
        </div>
      </section>
      <section className="grid gap-6 border-t border-white/20 py-14 md:grid-cols-2 md:gap-16">
        <h2 className={heading}>Why TH Management</h2>
        <p className="max-w-lg leading-7 text-zinc-300">{c['Why TH']}</p>
      </section>
      <div className="mx-auto grid max-w-4xl grid-cols-[80fr_56.25fr] gap-3 sm:gap-8">
        {photos.slice(1).map((src,i)=><figure key={i} className="min-w-0">
          <Image src={src} unoptimized width={1080} height={i?1920:1350} alt={i?'Show up. Work hard. Enjoy the game.':'Good habits. Better squash. Technique, movement and confidence.'} className="w-full h-auto"/>
          <figcaption className="mt-3 text-xs font-semibold leading-5 text-zinc-300 sm:text-sm">{i?c['Story caption']:c['Post caption']}</figcaption>
        </figure>)}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-6 py-12">
        <span className="text-sm text-zinc-400">© {new Date().getFullYear()} Team TH Management</span>
        <a className={button} href={contact} target="_blank" rel="noopener noreferrer">{whatsapp} Request a proposal</a>
      </footer>
    </div>
  </main>;
}