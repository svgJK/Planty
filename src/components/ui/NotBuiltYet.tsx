/** Honest state for a section that does not work yet. Delete once every section ships. */
export function NotBuiltYet({ day, planned }: { day: number; planned: string[] }) {
  return (
    <section className="rounded-card border border-dashed border-line p-6">
      <h2 className="text-xl font-semibold">Not built yet</h2>
      <p className="mt-1 text-muted">Scheduled for development day {day}. It will let you:</p>
      <ul className="mt-4 list-disc space-y-1.5 pl-5">
        {planned.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  );
}
