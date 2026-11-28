import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const COURSE_CODE_REGEX = /\b[A-Z]{3}\d{4}\b/gi;

function extractCourseCodes(text: string): string[] {
  const matches = text.match(COURSE_CODE_REGEX) || [];
  return Array.from(new Set(matches.map((code) => code.toUpperCase())));
}

export async function POST(req: Request) {
  try {
    const rawText = await req.text();
    let body: Record<string, unknown>;

    try {
      body = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: 'Format JSON tidak valid', received: rawText },
        { status: 400 }
      );
    }

    const source = String(
      body.source || (body.from || body.sender ? 'Email' : 'Teams')
    );
    const sender = String(body.sender || body.from || '');
    const title = String(body.title || body.subject || 'New Update');
    const content = String(
      body.content || body.text || body.body || body.message || body.snippet || ''
    );

    const detectedCodes = extractCourseCodes(`${title} ${content}`);

    if (detectedCodes.length === 0) {
      return NextResponse.json({
        status: 'ignored',
        reason: 'Spam / pengumuman umum (tidak ada kode mata kuliah)',
      });
    }

    const { data: manualCourses } = await supabase
      .from('enrolled_courses')
      .select('code');

    const allowedCodes = new Set<string>();

    if (manualCourses && manualCourses.length > 0) {
      manualCourses.forEach((c) => {
        if (c.code) allowedCodes.add(String(c.code).toUpperCase().trim());
      });
    } else {
      const { data: deadlines } = await supabase
        .from('deadlines')
        .select('course_code, title');

      (deadlines || []).forEach((d) => {
        if (d.course_code) {
          allowedCodes.add(String(d.course_code).toUpperCase().trim());
        }
        if (d.title) {
          extractCourseCodes(String(d.title)).forEach((c) =>
            allowedCodes.add(c)
          );
        }
      });
    }

    const matchedCode =
      allowedCodes.size > 0
        ? detectedCodes.find((code) => allowedCodes.has(code))
        : detectedCodes[0];

    if (!matchedCode) {
      return NextResponse.json({
        status: 'ignored',
        reason: `Kode [${detectedCodes.join(', ')}] tidak ada di daftar Enrolled Courses`,
      });
    }

    const attempts: Record<string, string>[] = [
      { source, sender, title, content, course_code: matchedCode },
      { source: `${source} • ${matchedCode}`, sender, title, content },
      { source: `${source} • ${matchedCode}`, title, content },
      { title: `[${matchedCode}] ${title}`, content },
    ];

    let lastError = '';
    for (const payload of attempts) {
      const { error } = await supabase.from('feed_items').insert([payload]);
      if (!error) {
        return NextResponse.json({
          status: 'ingested',
          course_code: matchedCode,
          title,
        });
      }
      lastError = error.message;
    }

    return NextResponse.json({ error: lastError }, { status: 500 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan pada webhook';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}