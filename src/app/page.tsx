export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col justify-center px-6 py-12 sm:px-12">
      <div className="flex items-center gap-3 border-t border-current pt-5 font-mono text-xs uppercase tracking-widest">
        <span aria-hidden="true" className="size-3 rounded-full bg-[#be4b29]" />
        Exhibition in preparation
      </div>
      <h1 className="mt-20 font-serif text-[clamp(3.5rem,10vw,8rem)] leading-none tracking-tight">
        Personal Museum
      </h1>
      <p className="mt-6 mb-20 max-w-lg text-lg leading-relaxed">
        A home for the objects you keep and the stories they hold.
      </p>
      <footer className="border-t border-current pt-5 font-mono text-xs">
        Tripo AI Hackathon
      </footer>
    </main>
  );
}
