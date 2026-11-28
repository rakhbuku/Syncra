import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface ParsedEvent {
  course_code: string | null;
  title: string;
  due_date: string;
  url: string | null;
}

function parseIcsDate(raw: string): string | null {
  const clean = raw.trim().replace(/^.*:/, '');
  const dtMatch = clean.match(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/
  );
  if (dtMatch) {
    const [, y, m, d, hh, mm, ss, z] = dtMatch;
    if (z === 'Z') {
      return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`).toISOString();
    }
    return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+08:00`).toISOString();
  }

  const dateOnly = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return new Date(`${y}-${m}-${d}T23:59:00+08:00`).toISOString();
  }

  const fallback = new Date(clean);
  return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
}

function parseIcsText(icsText: string): ParsedEvent[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: ParsedEvent[] = [];
  let inBlock = false;
  let summary = '';
  let categories = '';
  let description = '';
  let dtEnd = '';
  let dtStart = '';
  let due = '';
  let url = '';

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT' || line === 'BEGIN:VTODO') {
      inBlock = true;
      summary = '';
      categories = '';
      description = '';
      dtEnd = '';
      dtStart = '';
      due = '';
      url = '';
      continue;
    }

    if ((line === 'END:VEVENT' || line === 'END:VTODO') && inBlock) {
      inBlock = false;
      const rawDate = due || dtEnd || dtStart;
      const isoDate = rawDate ? parseIcsDate(rawDate) : null;
      const cleanTitle = summary
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\n/g, ' ')
        .trim();

      if (cleanTitle && isoDate) {
        const combined = `${categories} ${cleanTitle} ${description}`;
        const codeMatch = combined.match(/\b([A-Z]{3}\d{4})\b/i);
        events.push({
          course_code: codeMatch ? codeMatch[1].toUpperCase() : null,
          title: cleanTitle,
          due_date: isoDate,
          url: url.trim() || null,
        });
      }
      continue;
    }

    if (!inBlock) continue;

    if (line.startsWith('SUMMARY')) {
      summary = line.replace(/^SUMMARY[^:]*:/, '');
    } else if (line.startsWith('CATEGORIES')) {
      categories = line.replace(/^CATEGORIES[^:]*:/, '');
    } else if (line.startsWith('DESCRIPTION')) {
      description = line.replace(/^DESCRIPTION[^:]*:/, '');
    } else if (line.startsWith('DTEND')) {
      dtEnd = line.replace(/^DTEND[^:]*:/, '');
    } else if (line.startsWith('DTSTART')) {
      dtStart = line.replace(/^DTSTART[^:]*:/, '');
    } else if (line.startsWith('DUE')) {
      due = line.replace(/^DUE[^:]*:/, '');
    } else if (line.startsWith('URL')) {
      url = line.replace(/^URL[^:]*:/, '');
    }
  }

  return events;
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization') || '';
    const userSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await userSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized workspace session. Please unlock your workspace again.' },
        { status: 401 }
      );
    }

    let icsContent = '';
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || typeof (file as Blob).text !== 'function') {
        return NextResponse.json(
          { error: 'No valid .ics file received by server.' },
          { status: 400 }
        );
      }
      icsContent = await (file as Blob).text();
    } else {
      const body = await req.json().catch(() => ({}));
      if (body.icsText || body.icsContent || body.ics || body.content) {
        icsContent = String(
          body.icsText || body.icsContent || body.ics || body.content
        );
      } else if (body.url) {
        const fetchRes = await fetch(String(body.url), { cache: 'no-store' });
        if (!fetchRes.ok) {
          throw new Error(
            `Failed to fetch Spectrum calendar (${fetchRes.status})`
          );
        }
        icsContent = await fetchRes.text();
      }
    }

    if (!icsContent.includes('BEGIN:VCALENDAR')) {
      return NextResponse.json(
        { error: 'Invalid calendar file: missing BEGIN:VCALENDAR header.' },
        { status: 400 }
      );
    }

    const parsedEvents = parseIcsText(icsContent);
    if (parsedEvents.length === 0) {
      return NextResponse.json(
        { error: 'No dated events found inside this .ics file.' },
        { status: 400 }
      );
    }

    const uniqueMap = new Map<string, ParsedEvent>();
    for (const ev of parsedEvents) {
      uniqueMap.set(`${ev.title}::${ev.due_date}`, ev);
    }

    const rowsToUpsert = Array.from(uniqueMap.values()).map((ev) => ({
      user_id: user.id,
      course_code: ev.course_code,
      title: ev.title,
      due_date: ev.due_date,
      url: ev.url,
      is_completed: false,
    }));

    const { error: upsertError } = await userSupabase
      .from('deadlines')
      .upsert(rowsToUpsert, {
        onConflict: 'user_id,title,due_date',
        ignoreDuplicates: true,
      });

    if (upsertError) {
      throw new Error(`Database sync failed: ${upsertError.message}`);
    }

    return NextResponse.json({
      synced: rowsToUpsert.length,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to sync calendar';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}