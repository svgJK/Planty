import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Dr. Planty" };

export default function Page() {
  return (
    <>
      <PageHeader title="Dr. Planty" intro="Work out what might be wrong with an unwell plant." />
      <NotBuiltYet day={4} planned={["Describe symptoms and add photos", "See possible causes and how certain they are", "Follow a treatment plan and track recovery"]} />
    </>
  );
}
