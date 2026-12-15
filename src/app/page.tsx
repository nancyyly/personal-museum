import { connection } from "next/server";
import Museum from "@/features/museum/Museum";

export default async function Home() {
  await connection();
  const enabled = Boolean(process.env.TRIPO_API_KEY && (process.env.STUDIO_ACCESS_CODE?.length ?? 0) >= 16);
  return <main className="museum"><Museum enabled={enabled}/></main>;
}
