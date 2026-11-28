import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const NON_CHAT_MODEL_PATTERN =
  /whisper|guard|tts|embed|orpheus|playai|safeguard/i;

const PREFERRED_PATTERNS = [
  /llama-4-scout/i,
  /llama-4-maverick/i,
  /llama-3\.3-70b/i,
  /llama-3\.1-8b-instant/i,
  /llama-3\.1-70b/i,
  /kimi-k2/i,
  /gemma/i,
  /gpt-oss-20b/i,
  /gpt-oss-120b/i,
  /qwen/i,
];

const FALLBACK_MODELS = [
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'llama-3.1-8b-instant',
  'openai/gpt-oss-20b',
  'openai/gpt-oss-120b',
];

async function getAvailableChatModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });

    if (!res.ok) return FALLBACK_MODELS;

    const json = await res.json();
    const ids: string[] = Array.isArray(json.data)
      ? json.data
          .map((m: { id?: string }) => String(m.id || ''))
          .filter((id: string) => id && !NON_CHAT_MODEL_PATTERN.test(id))
      : [];

    if (ids.length === 0) return FALLBACK_MODELS;

    const scoreModel = (id: string) => {
      const idx = PREFERRED_PATTERNS.findIndex((rx) => rx.test(id));
      return idx === -1 ? PREFERRED_PATTERNS.length : idx;
    };

    return [...ids].sort((a, b) => scoreModel(a) - scoreModel(b));
  } catch {
    return FALLBACK_MODELS;
  }
}

function buildDeterministicBriefing(
  items: {
    course_code: string;
    title: string;
    due_date: string;
    urgency: string;
  }[]
): string {
  if (items.length === 0) {
    return "You're all caught up — no overdue or upcoming deadlines right now! ✨";
  }

  const overdueCount = items.filter((i) => i.urgency === 'OVERDUE').length;
  const intro =
    overdueCount > 0
      ? `Heads up! You have ${overdueCount} overdue task${overdueCount > 1 ? 's' : ''} to clear first today 🔥`
      : `Here is your game plan for your ${items.length} upcoming deadlines ✨`;

  const blocks = items.slice(0, 6).map((item, idx) => {
    const emoji = item.urgency === 'OVERDUE' ? '🔥' : '📝';
    const dueLabel = item.due_date
      ? new Date(item.due_date).toLocaleString('en-GB', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kuala_Lumpur',
        })
      : 'No due date';

    return `${idx + 1}. [${item.course_code}] ${item.title} (~45 mins) ${emoji}
${item.urgency === 'OVERDUE' ? `Overdue (was due ${dueLabel} KL)` : `Due ${dueLabel} KL`} — prioritize completing and submitting this on Spectrum/Teams.
Steps:
a. Review the task requirements and check your current draft
b. Complete the remaining sections and verify file naming/formatting
c. Submit the final deliverable and confirm upload`;
  });

  return `${intro}\n\n${blocks.join('\n\n')}`;
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GROQ_API_KEY is missing in environment variables.' },
        { status: 500 }
      );
    }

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
        { error: 'Unauthorized workspace session.' },
        { status: 401 }
      );
    }

    const [{ data: deadlines }, { data: feedItems }, { data: courses }] =
      await Promise.all([
        userSupabase.from('deadlines').select('*'),
        userSupabase
          .from('feed_items')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20),
        userSupabase.from('enrolled_courses').select('code'),
      ]);

    const enrolledCodes = (courses || [])
      .map((c: { code: string }) => String(c.code).toUpperCase().trim())
      .filter(Boolean);

    const now = new Date();
    const activeDeadlines = (deadlines || [])
      .filter(
        (d: Record<string, unknown>) =>
          !d.is_completed &&
          !d.completed &&
          String(d.status || '').toLowerCase() !== 'completed'
      )
      .map((d: Record<string, unknown>) => {
        const dueRaw = String(d.due_date || d.due_at || d.deadline || '');
        const dueDate = dueRaw ? new Date(dueRaw) : null;
        const isOverdue =
          dueDate && !Number.isNaN(dueDate.getTime()) && dueDate < now;

        return {
          course_code: String(d.course_code || 'GENERAL').toUpperCase(),
          title: String(d.title || 'Untitled Task'),
          due_date: dueRaw,
          urgency: isOverdue ? 'OVERDUE' : 'UPCOMING',
        };
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date));

    if (activeDeadlines.length === 0 && (!feedItems || feedItems.length === 0)) {
      return NextResponse.json({
        briefing:
          "You're all caught up — no overdue or upcoming deadlines right now! ✨",
      });
    }

    const nowMYT = now.toLocaleString('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      dateStyle: 'full',
      timeStyle: 'short',
    });

    const prompt = `You are a supportive, practical AI study buddy for a Universiti Malaya student.
Current time (MYT): ${nowMYT}
Enrolled Courses: ${enrolledCodes.join(', ') || 'All'}

Active Deadlines (ALL items below MUST be included in your briefing, both OVERDUE and UPCOMING):
${JSON.stringify(activeDeadlines, null, 2)}

Recent Outlook / Teams Feed Updates:
${JSON.stringify(feedItems || [], null, 2)}

Instructions:
- You MUST create one numbered section for EVERY item in Active Deadlines, ordered from most urgent/overdue to furthest due date.
- Start with 1 short, encouraging greeting sentence in English (max 16 words).
- For EACH item in Active Deadlines, use this EXACT structure:

1. [COURSE_CODE] Task Title (~XX mins) EMOJI
Due date / overdue status and any helpful context (plain sentence, NO "a." prefix).
Steps:
a. Concrete action step 1
b. Concrete action step 2
c. Concrete action step 3

Rules:
- Use 🔥 for OVERDUE or due within 24h, 💻 for labs/tutorials/coding, 📝 for reports/assignments, 👥 for group tasks.
- Always include a realistic time estimate in parentheses like (~45 mins).
- Keep everything in clear, natural English.`;

    const candidateModels = await getAvailableChatModels(apiKey);

    for (const model of candidateModels) {
      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.4,
            max_tokens: 2500,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const rawContent = String(data.choices?.[0]?.message?.content || '');
        const cleaned = rawContent
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/<think>[\s\S]*$/gi, '')
          .trim();

        if (cleaned.length > 20) {
          return NextResponse.json({ briefing: cleaned, model });
        }
        continue;
      }

      const msg = String(data.error?.message || `Groq HTTP ${response.status}`);
      const isModelIssue =
        response.status === 404 ||
        /does not exist|not have access|decommissioned|not supported/i.test(msg);

      if (!isModelIssue) {
        break;
      }
    }

    return NextResponse.json({
      briefing: buildDeterministicBriefing(activeDeadlines),
      model: 'local-fallback',
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Error generating AI Briefing';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}