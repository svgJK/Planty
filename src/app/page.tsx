import { PageHeader } from "@/components/ui/PageHeader";

export default function Home() {
  return (
    <>
      <PageHeader title="Your plants, looked after" intro="Planty is in development. This build has the foundation: navigation, design system and database." />
      <section className="mx-auto max-w-sm text-center drop-shadow-md">
        <div className="plant-tag">
          <h2 className="text-2xl font-bold">No plants yet</h2>
          <p className="mt-2 text-muted">Accounts and your plant collection are being built next. Your plants and their care tasks will appear here.</p>
        </div>
      </section>
    </>
  );
}
