// src/app/api/extension/sync/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface IncomingEvent {
  external_event_id: string;
  course_code?: string | null;
  title: string;
  due_date: string;
  url?: string | null;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Missing Supabase server environment variables.' },
        { status: 500, headers: corsHeaders }
      );
    }

    const body = await req.json().catch(() => null);
    const workspaceKey = String(body?.workspaceKey || '').trim();
    const incomingEvents: IncomingEvent[] = Array.isArray(body?.events)
      ? body.events
      : [];

    if (!workspaceKey) {
      return NextResponse.json(
        { error: 'Workspace Key is required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Resolve workspaceKey to its specific Supabase user
    const { data: usersData, error: listError } =
      await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });

    if (listError) {
      return NextResponse.json(
        { error: `Failed to verify Workspace Key: ${listError.message}` },
        { status: 500, headers: corsHeaders }
      );
    }

    const normalizedKey = workspaceKey.toUpperCase();
    const matchedUser = usersData.users.find((u) => {
      const metaKey = String(u.user_metadata?.workspace_key || '')
        .trim()
        .toUpperCase();
      const emailPrefix = String(u.email || '')
        .split('@')[0]
        .trim()
        .toUpperCase();
      return metaKey === normalizedKey || emailPrefix === normalizedKey;
    });

    if (!matchedUser) {
      return NextResponse.json(
        { error: 'Invalid Workspace Key. Copy it from your Syncra sidebar.' },
        { status: 401, headers: corsHeaders }
      );
    }

    const userId = matchedUser.id;

    if (incomingEvents.length === 0) {
      return NextResponse.json(
        { ok: true, synced: 0, totalChecked: 0 },
        { headers: corsHeaders }
      );
    }

    // 2. Fetch existing deadlines ONLY for this user_id
    const { data: existingRows, error: existingErr } = await supabaseAdmin
      .from('deadlines')
      .select('external_event_id, title, due_date, due_at')
      .eq('user_id', userId);

    if (existingErr) {
      return NextResponse.json(
        { error: `Database read failed: ${existingErr.message}` },
        { status: 500, headers: corsHeaders }
      );
    }

    const existingEventIds = new Set(
      (existingRows || [])
        .map((r) => r.external_event_id)
        .filter((id): id is string => Boolean(id))
    );

    const existingTitleDates = new Set(
      (existingRows || []).map((r) => {
        const datePart = String(r.due_date || r.due_at || '').slice(0, 10);
        return `${String(r.title || '').trim().toLowerCase()}::${datePart}`;
      })
    );

    // 3. Deduplicate within payload + against THIS user's existing rows
    const seenInBatch = new Set<string>();
    const rowsToInsert = [];

    for (const ev of incomingEvents) {
      if (!ev?.external_event_id || !ev?.title) continue;
      if (/\b(attendance|presensi|absensi)\b/i.test(ev.title)) continue;

      const titleDateKey = `${ev.title.trim().toLowerCase()}::${String(ev.due_date || '').slice(0, 10)}`;

      if (
        seenInBatch.has(ev.external_event_id) ||
        existingEventIds.has(ev.external_event_id) ||
        existingTitleDates.has(titleDateKey)
      ) {
        continue;
      }

      seenInBatch.add(ev.external_event_id);
      rowsToInsert.push({
        user_id: userId,
        source: 'spectrum',
        external_event_id: ev.external_event_id,
        course_code: ev.course_code || null,
        title: ev.title.trim(),
        due_at: ev.due_date,
        due_date: ev.due_date,
        url: ev.url || null,
        is_completed: false,
      });
    }

    if (rowsToInsert.length > 0) {
      const { error: insertErr } = await supabaseAdmin
        .from('deadlines')
        .upsert(rowsToInsert, {
          onConflict: 'user_id,external_event_id',
          ignoreDuplicates: true,
        });

      if (insertErr) {
        return NextResponse.json(
          { error: `Database insert failed: ${insertErr.message}` },
          { status: 500, headers: corsHeaders }
        );
      }
    }

    return NextResponse.json(
      {
        ok: true,
        synced: rowsToInsert.length,
        totalChecked: incomingEvents.length,
      },
      { headers: corsHeaders }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unexpected server sync error.',
      },
      { status: 500, headers: corsHeaders }
    );
  }
}