import { createClient, type Client } from "@libsql/client";

let client: Client | null = null;

// Module-scope singleton so warm Vercel lambda invocations reuse the same
// libsql client instead of paying connection setup cost on every request.
export function getDb(): Client {
  if (client) return client;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    throw new Error("TURSO_DATABASE_URL is not set");
  }

  client = createClient({ url, authToken });
  return client;
}
