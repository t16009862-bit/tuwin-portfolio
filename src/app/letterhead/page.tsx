export const metadata = {title: 'Private letterhead | Tuwin Herath',robots:{index:false,follow:false}};
export default function Letterhead() {
  return <main className="mx-auto max-w-md px-6 py-24 text-white">
    <p className="text-sm uppercase tracking-widest text-cyan-accent">Tuwin Herath · Private documents</p>
    <h1 className="my-6 text-4xl font-bold">Official letterhead</h1>
    <form action="/letterhead/download" method="post">
      <label htmlFor="password">Letterhead password</label>
      <input className="my-3 block w-full rounded border border-slate-500 bg-slate-950 p-3" type="password" id="password" name="password" autoComplete="current-password" required />
      <button className="rounded bg-cyan-accent px-5 py-3 font-bold text-black">Download blank PDF</button>
    </form>
  </main>;
}
