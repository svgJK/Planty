export function PageHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-prose text-muted">{intro}</p>
    </header>
  );
}
