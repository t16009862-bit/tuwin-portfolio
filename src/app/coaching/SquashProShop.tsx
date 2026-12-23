import { fetchWorkbook, getSheetRows } from '@/lib/sheet';

const defaults = {
  "Racket 1": "Tecnifibre X-TOP 125 V1",
  "Racket 1 price": "LKR 35,000",
  "Racket 2": "Tecnifibre X-TOP 125 V2",
  "Racket 2 price": "LKR 45,000",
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
  {name:'Rackets', keys:['Racket 1','Racket 2'], hint:'Tell me your playing level and what you use now.', path:'M5 43l14-14M10 38l-4-4m9-2 2-10c1-7 7-16 16-18 9-2 14 5 10 14-4 9-12 13-18 13l-9 2M19 13l16 15M25 7l16 15M20 25 38 6M24 29l18-18'},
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
      {groups.map(group => <article key={group.name} className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-950/40 to-[#0c131d] p-4 sm:p-6">
        <div className="flex items-center gap-3"><svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40" className="text-cyan-accent" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9"><path d={group.path}/></svg>
        <h3 className="text-2xl font-bold">{group.name}</h3></div>
        <p className="mb-4 mt-2 text-sm text-slate-300">{group.hint}</p>
        <div className="mt-auto space-y-2">{group.keys.map(key => {
          const product = items[key];
          const detail = group.name === 'Shoes' ? ' My shoe size is ' : group.name === 'Equipment' ? ' I’m looking for ' : group.name === 'Grips' ? ' Quantity: ' : '';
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
