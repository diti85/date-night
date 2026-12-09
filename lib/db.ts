import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | undefined;

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}

/** Tagged-template SQL client. Connects on first use so builds don't need a database. */
export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  client ??= connect();
  return client(strings, ...values) as Promise<Record<string, unknown>[]>;
}
