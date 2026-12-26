import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Care Schedule" };

export default function Page() {
  return (
    <>
      <PageHeader title="Care Schedule" intro="What needs doing today and what is coming up." />
      <NotBuiltYet day={3} planned={["Get watering advice based on the plant, pot, light and weather", "Complete, snooze or postpone tasks", "Look back at care history"]} />
    </>
  );
}
