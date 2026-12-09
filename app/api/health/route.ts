import { gateway } from "ai";
import { connection } from "next/server";
import { sql } from "@/lib/db";

async function check(task: () => Promise<unknown>) {
  try {
    await task();
    return "up";
  } catch (error) {
    console.error("Health check failed", error);
    return "down";
  }
}

/**
 * Public liveness check. Confirms the app can reach its database and can
 * authenticate with AI Gateway (a free credentials check, not a model call).
 */
export async function GET() {
  await connection();
  let setUp = false;
  const [database, ai] = await Promise.all([
    check(async () => {
      const rows = await sql`select count(*)::int as n from couple`;
      setUp = (rows[0].n as number) > 0;
    }),
    check(() => gateway.getCredits()),
  ]);
  const ok = database === "up" && ai === "up";
  return Response.json({ ok, database, ai, setUp }, { status: ok ? 200 : 503 });
}
