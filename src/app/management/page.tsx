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
  "Client logo URL": "/diamond-squash.webp",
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
  const steps=[['01','Planning',c.Planning],['02','Content creation',c.Production],['03','Publishing & reporting',c.Publishing]];
  const photos=[c['Photo 1 URL'],c['Photo 2 URL'],c['Photo 3 URL']];
  const label="text-[11px] font-semibold uppercase tracking-[.18em]";
  const wrap="mx-auto w-full max-w-[1320px] px-6 sm:px-12 lg:px-16";
  const button="inline-flex items-center justify-center bg-white text-black px-7 min-h-12 text-sm font-semibold transition-colors hover:bg-zinc-300";
  return <main className="min-h-screen bg-[#090909] font-sans text-white [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4">
    <header className={wrap}>
      <div className="flex items-center justify-between border-b border-white/20 py-5">
        <Link href="/" className="flex flex-col items-center gap-1" aria-label="TH Management home">
          <Image src="/th-monogram.svg" alt="TH" width={64} height={48} priority/>
          <span className="text-[9px] font-semibold uppercase tracking-[.24em]">Management</span>
        </Link>
        <nav aria-label="Management" className="flex items-center gap-8 text-sm text-zinc-300 [&_a:hover]:text-white">
          <a className="hidden sm:block" href="#services">Services</a>
          <a className="hidden sm:block" href="#client">Client work</a>
          <Link href="/">Tuwin Herath</Link>
        </nav>
      </div>
    </header>
    <section className={wrap+" grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14"}>
      <div className="min-w-0">
        <p className={label+" text-zinc-400"}>Team TH Management</p>
        <h1 className="mt-6 text-[clamp(2rem,11.2vw,5rem)] font-medium leading-[1.02] tracking-[-.055em] lg:text-[clamp(3.25rem,5.85vw,5rem)] [overflow-wrap:anywhere]">{c.Headline}</h1>
        <p className="mt-7 max-w-[28rem] text-base leading-relaxed text-zinc-300 sm:text-lg">{c.Intro}</p>
        <a href={contact} target="_blank" rel="noopener noreferrer" className={button+" mt-9"}>Enquire on WhatsApp</a>
      </div>
      <div className="relative aspect-[5/4] lg:aspect-[10/11]">
        <Image src={photos[0]} unoptimized fill priority alt="" className="object-cover grayscale"/>
      </div>
    </section>
    <section id="services" className="bg-[#f5f5f3] text-zinc-950">
      <div className={wrap+" grid gap-10 py-16 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-24"}>
        <h2 className="text-4xl font-medium tracking-[-.045em] sm:text-5xl">Services</h2>
        <ol className="border-b border-black/20">{steps.map(([n,title,body])=>
          <li key={n} className="grid grid-cols-[2rem_1fr] gap-x-3 gap-y-3 border-t border-black/20 py-7 md:grid-cols-[2rem_1fr_1.5fr] md:gap-x-6">
            <span className="pt-1 font-mono text-xs text-zinc-600">{n}</span>
            <h3 className="text-xl font-medium leading-tight tracking-tight">{title}</h3>
            <p className="col-start-2 leading-7 text-zinc-700 md:col-start-3">{body}</p>
          </li>)}</ol>
      </div>
    </section>
    <div className={wrap}>
      <section id="client" className="grid gap-9 py-16 md:grid-cols-2 md:gap-16 lg:py-24">
        <div>
          <p className={label+" text-zinc-400"}>Featured client</p>
          <div className="mt-5 flex items-center gap-4 sm:gap-6">
            {(c['Featured account']===defaults['Featured account'] || c['Client logo URL']!==defaults['Client logo URL']) &&
              <Image src={c['Client logo URL']} alt={c['Featured account']+' logo'} unoptimized width={104} height={104} className="size-20 shrink-0 object-contain sm:size-24 lg:size-[104px]"/>}
            <h2 className="min-w-0 text-3xl font-medium tracking-[-.045em] sm:text-4xl lg:text-5xl [overflow-wrap:anywhere]">{c['Featured account']}</h2>
          </div>
        </div>
        <div>
          <p className="max-w-md text-lg leading-8 text-zinc-300">{c['Account description']}</p>
          <a className="mt-5 inline-block border-b border-white/60 py-2 text-sm font-medium hover:border-white" href={c['Account URL']} target="_blank" rel="noopener noreferrer">View on Instagram</a>
        </div>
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