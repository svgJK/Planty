import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Identify" };

export default function Page() {
  return (
    <>
      <PageHeader title="Identify" intro="Find out what a plant is from a photo." />
      <NotBuiltYet day={3} planned={["Take or upload a photo", "Compare likely species with confidence scores", "Add the match to your collection"]} />
    </>
  );
}
