import { listAllElements } from "@/lib/elements-store";
import { PeriodicTableClient } from "@/components/PeriodicTableClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const elements = await listAllElements();
  return <PeriodicTableClient elements={elements} />;
}
