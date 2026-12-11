import { listAllElements } from "@/lib/elements-store";
import { listAllMnemonics } from "@/lib/mnemonics-store";
import { MnemonicsClient } from "@/components/MnemonicsClient";

export const dynamic = "force-dynamic";

export default async function MnemonicsPage() {
  const [mnemonics, elements] = await Promise.all([
    listAllMnemonics(),
    listAllElements(),
  ]);
  return <MnemonicsClient mnemonics={mnemonics} elements={elements} />;
}
