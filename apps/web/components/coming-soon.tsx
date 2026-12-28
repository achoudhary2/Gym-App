export function ComingSoon({ title, phase }: { title: string; phase: string }) {
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted-foreground">This page is built in {phase}.</p>
    </main>
  );
}
