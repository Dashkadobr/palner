import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function decodeJwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length < 2) return null;

  const payload = parts[1];
  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

  try {
    const json = Buffer.from(padded, "base64").toString("utf8");
    const obj = JSON.parse(json) as { role?: unknown };
    return typeof obj.role === "string" ? obj.role : null;
  } catch {
    return null;
  }
}

function getRequiredEnv(name: "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing env var: ${name}`);
  }
  return value;
}

let cachedAdminClient: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const url = getRequiredEnv("SUPABASE_URL");
  const serviceRoleKey = getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (process.env.NODE_ENV !== "production") {
    const role = decodeJwtRole(serviceRoleKey);
    if (!role) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY does not look like a valid Supabase JWT key",
      );
    }
    if (role !== "service_role") {
      throw new Error(
        `SUPABASE_SERVICE_ROLE_KEY must be a service_role key (got role: ${role})`,
      );
    }
  }

  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}
