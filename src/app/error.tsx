"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section role="alert">
      <h1 className="text-3xl font-bold">This page could not load</h1>
      <p className="mt-2 text-muted">Try again. If it keeps happening, reload the app.</p>
      <button type="button" onClick={reset} className="mt-4 rounded-control bg-leaf px-4 py-2 font-semibold text-surface hover:bg-leaf-dark">Try again</button>
    </section>
  );
}
