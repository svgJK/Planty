import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Discover" };

export default function Page() {
  return (
    <>
      <PageHeader title="Discover" intro="Find plants that suit your home, and learn how to care for them." />
      <NotBuiltYet day={4} planned={["Search plant species", "Get suggestions for your light, space and pets", "Read step-by-step care guides"]} />
    </>
  );
}
