import { NextResponse, type NextRequest } from "next/server";

import { getAppAccessCode, getUserKey } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabaseServer";
import type { IsoDate, NoteRecord, NoteUpsertRequest, NotesGetResponse } from "@/types/planner";

function isIsoDate(value: unknown): value is IsoDate {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    !Number.isNaN(Date.parse(`${value}T12:00:00`))
  );
}

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function requireAccessCode(req: NextRequest) {
  const expected = getAppAccessCode();
  const provided = req.headers.get("x-access-code") ?? "";
  if (!provided || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

function jsonSupabaseError(error: unknown, fallbackMessage = "Database error") {
  const e = error as {
    message?: string;
    details?: string | null;
    hint?: string | null;
    code?: string | null;
  };
  return NextResponse.json(
    {
      error: e.message ?? fallbackMessage,
      details: e.details ?? null,
      hint: e.hint ?? null,
      code: e.code ?? null,
    },
    { status: 500 },
  );
}

export async function GET(req: NextRequest) {
  try {
    const auth = requireAccessCode(req);
    if (auth) return auth;

    const { searchParams } = new URL(req.url);
    const start = searchParams.get("start");
    const end = searchParams.get("end");

    if (!isIsoDate(start) || !isIsoDate(end)) {
      return jsonError("Query params 'start' and 'end' must be ISO dates: YYYY-MM-DD", 400);
    }

    if (start > end) {
      return jsonError("'start' must be <= 'end'", 400);
    }

    const userKey = getUserKey();
    const supabase = supabaseAdmin();

    const { data, error } = await supabase
      .from("notes")
      .select("id,user_key,date,content,created_at,updated_at")
      .eq("user_key", userKey)
      .gte("date", start)
      .lte("date", end)
      .order("date", { ascending: true });

    if (error) {
      console.error("GET /api/notes supabase error", error);
      return jsonSupabaseError(error);
    }

    const response: NotesGetResponse = { notes: (data ?? []) as NoteRecord[] };
    return NextResponse.json(response);
  } catch (e) {
    console.error("GET /api/notes unexpected error", e);
    const msg = e instanceof Error ? e.message : "Unexpected server error";
    return jsonError(msg, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = requireAccessCode(req);
    if (auth) return auth;

    // Prefer manual parsing over `req.json()` for better error messages and
    // to avoid runtime/body parsing quirks.
    const raw = await req.text();
    let body: Partial<NoteUpsertRequest>;
    try {
      body = JSON.parse(raw) as Partial<NoteUpsertRequest>;
    } catch (e) {
      console.error("POST /api/notes invalid JSON", { raw, error: e });
      return jsonError("Invalid JSON body", 400);
    }

    if (!isIsoDate(body.date)) {
      return jsonError("Body field 'date' must be ISO date: YYYY-MM-DD", 400);
    }
    if (typeof body.content !== "string") {
      return jsonError("Body field 'content' must be a string", 400);
    }

    const userKey = getUserKey();
    const supabase = supabaseAdmin();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from("notes")
      .upsert(
        {
          user_key: userKey,
          date: body.date,
          content: body.content,
          updated_at: now,
        },
        { onConflict: "user_key,date" },
      )
      .select("id,user_key,date,content,created_at,updated_at")
      .maybeSingle();

    if (error) {
      console.error("POST /api/notes supabase error", error);
      return jsonSupabaseError(error);
    }

    if (!data) {
      console.error("POST /api/notes no row returned");
      return jsonError("Database did not return a saved row", 500);
    }

    return NextResponse.json(data as NoteRecord);
  } catch (e) {
    console.error("POST /api/notes unexpected error", e);
    const msg = e instanceof Error ? e.message : "Unexpected server error";
    return jsonError(msg, 500);
  }
}
