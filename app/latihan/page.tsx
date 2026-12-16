import { Sesi } from "@/components/Sesi";
import { getProgram } from "@/lib/program";

export const metadata = { title: "Latihan - Elevo" };

export default async function Page({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  const { program } = await searchParams;
  return <Sesi program={getProgram(program)} />;
}
