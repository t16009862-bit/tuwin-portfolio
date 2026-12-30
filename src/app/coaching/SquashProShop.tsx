import RacketView from './RacketView';
import { fetchWorkbook, getSheetRows } from '@/lib/sheet';

const defaults = {
  "Racket 1 angle URL": "/shop/topview.webp",
  "Racket 1 strings URL": "/shop/stringbed.webp",
  "Racket 1 throat URL": "/shop/throat.webp",
  "Racket 1 grip URL": "/shop/shaftcrown.webp",
  "Racket 2 angle URL": "/shop/angle.webp",
  "Racket 1": "Tecnifibre X-TOP 125 V1",
  "Racket 1 price": "LKR 35,000",
  "Racket 1 photo URL": "/shop/xtop-v1.webp",
  "Racket 1 specs": "Series | Carboflex 125 X-TOP V1\nFrame weight | 125 g unstrung\nHead size | 500 cm²\nBalance | 350 mm\nLength | 68.5 cm\nString pattern | 14 × 18\nFactory strings | Dynamix VP\nMaterial | Graphite\nCrown | Bumperless X-TOP with aramid fibres\nFrame design | Airshaft · X-Arms\nGrommets | Extended String Holes\nString tension | 20–30 lb",
  "Racket 2": "Tecnifibre X-TOP 125 V2",
  "Racket 2 price": "LKR 45,000",
  "Racket 2 photo URL": "/shop/xtop-v2.webp",
  "Racket 2 specs": "Series | Carboflex 125 X-TOP V2\nFrame weight | 125 g unstrung\nHead size | 500 cm²\nBalance | 350 mm\nLength | 68.5 cm\nString pattern | 14 × 18\nFactory strings | Dynamix VP\nMaterial | Graphite\nCrown | Bumperless X-TOP with aramid fibres\nFrame design | Airshaft · X-Arms\nGrommets | Extended String Holes\nBeam width | 13–18 mm",
  "Grip 1": "Winged Falcon",
  "Grip 1 price": "LKR 700 each",
  "Grip 2": "Karakal",
  "Grip 2 price": "LKR 1,200 each",
  "Shoes": "Indoor court shoes",
  "Shoes price": "Ask for a quote",
  "Equipment": "Squash equipment & accessories",
  "Equipment price": "Ask for a quote"
};

async function catalogue() {
  const workbook = await fetchWorkbook();
  const row = getSheetRows(workbook, 'WebsiteSections').filter(r => r.Section === 'Squash Pro Shop').at(-1);
  if (!row) return defaults;
  const data = JSON.parse(String(row.Value));
  const items = {...defaults};
  for (const key of Object.keys(items) as (keyof typeof defaults)[]) {
    if (typeof data?.[key] === 'string' && data[key].trim()) items[key] = data[key].trim();
  }
  return items;
}

const groups = [
  {name:'Grips', keys:['Grip 1','Grip 2'], hint:'Choose a grip and tell me how many you need.', path:'M5 14a15 8 0 1 0 30 0 15 8 0 1 0-30 0 M14 14a6 3 0 1 0 12 0 6 3 0 1 0-12 0 M5 14v17c0 5 7 9 15 9h23V23l-20-1M34 17v5M33 26v10'},
  {name:'Shoes',keys:['Shoes'],hint:'Include your shoe size and preferred brand.',path:'M4 31l1-16 5-1c4 7 9 5 12 0l10 10 9 3q4 1 3 9H5Z M5 31h39M21 21l5-4m0 8 4-4M6 22q6 1 9 9'},
  {name:'Equipment',keys:['Equipment'],hint:'Looking for balls, strings or a bag? Send your list.',path:'M4 21q0-5 6-5h28q6 0 6 5v14q0 4-5 4H9q-5 0-5-4ZM15 16q1-13 9-13t9 13M4 24h40M13 16v23M35 16v23M18 29h12'}
] as const;

export default async function SquashProShop() {
  const items = await catalogue().catch(() => defaults);
  return <section id="pro-shop" aria-labelledby="gear-title" className="mt-14 scroll-mt-40 border-t border-white/10 pt-10 md:scroll-mt-24">
    <h2 id="gear-title" className="text-3xl font-black uppercase tracking-tight sm:text-5xl">Squash <span className="text-cyan-accent">Pro Shop</span></h2>
    <p className="mt-3 max-w-2xl text-slate-300">Choose your gear below. Prices are a guide. I’ll confirm availability and your total on WhatsApp before you order.</p>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {(['Racket 1','Racket 2'] as const).map(key=>{
        const name=items[key], photo=items[`${key} photo URL` as keyof typeof items];
        const stock = key === 'Racket 1' ? 5 : 0;
        const src=/^(https:\/\/|\/(?!\/))/.test(photo)?photo:defaults[`${key} photo URL` as keyof typeof defaults];
        const message='Hi Tuwin, I’m interested in '+name+' (Rackets) from your Squash Pro Shop. Could you confirm availability and price?';
        return <article key={key} className="min-w-0 rounded-2xl border border-white/10 bg-[#0c131d] p-4 sm:p-6">
          <RacketView name={name} photos={[
            ['Front',src],
            ...(key==='Racket 1' ? [
              ['From the grip',items['Racket 1 angle URL']],
              ['Strings',items['Racket 1 strings URL']],
              ['Throat',items['Racket 1 throat URL']],
              ['Grip',items['Racket 1 grip URL']]
            ] : [['Side angle',items['Racket 2 angle URL']]])
          ].filter(([,url])=>/^(https:\/\/|\/(?!\/))/.test(url))}/>
          <h3 className="mt-5 text-xl font-bold sm:text-2xl">{name}</h3>
          <p className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${stock > 0 ? 'border-white/30 text-white' : 'border-white/15 text-slate-400'}`}>{stock > 0 ? `Only ${stock} rackets available` : 'Sold out'}</p>
          <div className="my-4 flex flex-wrap items-center justify-between gap-3">
            <strong className="text-lg text-cyan-accent">{items[`${key} price` as keyof typeof items]}</strong>
            {stock > 0 ? <a href={'https://wa.me/94784162429?text='+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-cyan-accent px-4 py-3 text-sm font-bold text-black hover:bg-white">Ask on WhatsApp ↗</a> : <button type="button" disabled className="cursor-not-allowed rounded-full border border-white/15 bg-white/5 px-4 py-3 text-sm font-bold text-slate-400">Unavailable</button>}
          </div>
          <details className="border-t border-white/15">
            <summary className="cursor-pointer pt-4 font-bold">Full specifications</summary>
            <dl className="mt-3 text-sm">{items[`${key} specs` as keyof typeof items].split('\n').map((row,i)=>{
              const [label,...value]=row.split('|');
              return <div key={i} className="flex justify-between gap-3 border-t border-white/10 py-2"><dt className="text-slate-400">{label}</dt><dd className="max-w-[60%] text-right">{value.join('|')}</dd></div>;
            })}</dl>
          </details>
        </article>;
      })}
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-3">
      {groups.map(group => <article key={group.name} className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-950/40 to-[#0c131d] p-4 sm:p-6">
        <div className="flex items-center gap-3"><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40" className="text-cyan-accent" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9"><path d={group.path}/></svg>
        <h3 className="text-2xl font-bold">{group.name}</h3></div>
        <p className="mb-4 mt-2 text-sm text-slate-300">{group.hint}</p>
        <div className="mt-auto space-y-2">{group.keys.map(key => {
          const product = items[key];
          const detail = group.name === 'Shoes' ? ' My shoe size is ' : group.name === 'Equipment' ? ' I’m looking for ' : ' Quantity: ';
          const message = 'Hi Tuwin, I’m interested in ' + product + ' (' + group.name + ') from your Squash Pro Shop. Could you confirm availability and price?' + detail;
          return <a key={key} href={'https://wa.me/94784162429?text=' + encodeURIComponent(message)} target="_blank" rel="noopener noreferrer" className="group flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 p-3 hover:border-cyan-accent focus-visible:outline-2 focus-visible:outline-cyan-accent">
            <span className="min-w-0 text-sm font-bold [overflow-wrap:anywhere]">{product}<span className="mt-1 block text-cyan-accent">{items[`${key} price` as keyof typeof items]}</span></span>
            <span className="rounded-full bg-cyan-accent px-3 py-2 text-xs font-bold text-black group-hover:bg-white">Ask on WhatsApp ↗</span>
          </a>;
        })}</div>
      </article>)}
    </div>
  </section>;
}
