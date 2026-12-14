import Museum from "@/features/museum/Museum";

export default function Home() {
  const enabled = Boolean(process.env.TRIPO_API_KEY && (process.env.STUDIO_ACCESS_CODE?.length ?? 0) >= 16);
  return (
    <main className="mx-auto max-w-7xl px-5 sm:px-10">
      <header className="flex items-center justify-between border-b border-black/15 py-6">
        <div className="flex items-center gap-3 font-serif text-2xl">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
            <path d="M1 10 16 2l15 8v2H1zM4 14h4v12H4zm10 0h4v12h-4zm10 0h4v12h-4zM1 28h30v2H1z"/>
          </svg>Personal Museum
        </div>
        <span className="label hidden sm:block">Tripo AI Hackathon</span>
      </header>
      <Museum enabled={enabled}/>
    </main>
  );
}
