import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { checkRateLimit } from '@/lib/rate-limiter';
import { parseTimetableWithLLM } from '@/lib/ai-provider';

export async function POST(req: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        const isGuest = req.cookies.get('gyral-guest-mode')?.value === 'true';

        if (!user && !isGuest) {
            return NextResponse.json({ error: 'Unauthorized. Please sign in or continue as guest.' }, { status: 401 });
        }

        const userId = user ? user.id : 'guest-user';

        const rateLimitCheck = checkRateLimit(userId, 'ai-assistant', {
            cooldownMs: 1000,
            maxRequests: 30,
            windowMs: 3600000,
            reason: 'Rate limit reached for AI assistant commands.'
        });

        if (!rateLimitCheck.allowed) {
            return NextResponse.json({ error: rateLimitCheck.reason }, { status: 429 });
        }

        const body = await req.json();
        const { message, provider, apiKey } = body;

        if (!message || typeof message !== 'string') {
            return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });
        }

        const prompt = `You are Gyral's Natural Language AI Assistant. The user wants to manage their pacts (todos), habit trackers, goals, or routines.

USER COMMAND: "${message.trim()}"

Analyze the user's intent and extract structured JSON ONLY in this format:
{
  "action": "add_pact" | "add_tracker" | "add_goal" | "add_note" | "general_chat",
  "reply": "Friendly 1-sentence confirmation response to the user",
  "pact": {
    "text": "Pact name with preserved quantities (e.g. 50 pushups, 500ml water)",
    "date": "YYYY-MM-DD or omit for today",
    "isRecurring": true or false,
    "subTasks": ["subtask 1", "subtask 2"]
  },
  "tracker": {
    "name": "Habit tracker name",
    "color": "#3b82f6"
  },
  "goal": {
    "title": "Goal title",
    "description": "Goal description"
  },
  "note": {
    "title": "Note title",
    "content": "Note markdown content"
  }
}

RULES:
- Preserve all quantities (500ml, 50 pushups, 3 eggs, 15 pages, etc.)
- If user says "add to daily pacts" or "every day", set isRecurring: true
- Return ONLY valid raw JSON. No markdown fences.`;

        const responseText = await parseTimetableWithLLM({
            provider: provider || 'gemini',
            apiKey: apiKey || undefined,
            text: prompt
        });

        let parsed: any = null;
        try {
            let clean = responseText.trim();
            if (clean.startsWith('```json')) clean = clean.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
            else if (clean.startsWith('```')) clean = clean.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
            parsed = JSON.parse(clean.trim());
        } catch {
            return NextResponse.json({
                reply: `I heard: "${message}". I couldn't structure that command automatically, but you can paste your routine in the Routine Synthesizer!`
            });
        }

        const todayStr = new Date().toISOString().split('T')[0];

        // EXECUTE ACTION ON SUPABASE DATABASE (if logged in)
        if (user) {
            if (parsed.action === 'add_pact' && parsed.pact?.text) {
                const cleanText = String(parsed.pact.text).trim();
                const pactDate = parsed.pact.date || todayStr;
                const subTasks = Array.isArray(parsed.pact.subTasks) ? parsed.pact.subTasks : [];

                const formattedSubTasks = subTasks.map((st: any) => ({
                    id: crypto.randomUUID(),
                    text: typeof st === 'string' ? st.trim() : String(st.text || '').trim(),
                    isCompleted: false
                })).filter((st: any) => st.text.length > 0);

                const { error: pactInsertErr } = await supabase.from('pacts').insert({
                    user_id: user.id,
                    text: cleanText,
                    date: pactDate,
                    is_completed: false,
                    sub_tasks: formattedSubTasks
                });

                if (pactInsertErr && /sub_tasks|schema cache|column/i.test(pactInsertErr.message || '')) {
                    await supabase.from('pacts').insert({
                        user_id: user.id,
                        text: cleanText,
                        date: pactDate,
                        is_completed: false
                    });
                }

                if (parsed.pact.isRecurring) {
                    try {
                        await supabase.from('daily_pacts').insert({
                            user_id: user.id,
                            text: cleanText
                        });
                    } catch {
                        // ignore duplicates
                    }
                }
            }

            if (parsed.action === 'add_tracker' && parsed.tracker?.name) {
                await supabase.from('tasks').insert({
                    user_id: user.id,
                    name: String(parsed.tracker.name).trim(),
                    color: parsed.tracker.color || '#3b82f6',
                    is_archived: false
                });
            }

            if (parsed.action === 'add_goal' && parsed.goal?.title) {
                await supabase.from('life_events').insert({
                    user_id: user.id,
                    event_date: todayStr,
                    title: String(parsed.goal.title).trim(),
                    description: parsed.goal.description || 'Added via AI Assistant',
                    type: 'GOAL'
                });
            }

            if (parsed.action === 'add_note' && parsed.note?.title) {
                await supabase.from('notes').insert({
                    user_id: user.id,
                    title: String(parsed.note.title).trim(),
                    content: parsed.note.content || ''
                });
            }
        }

        return NextResponse.json({
            success: true,
            reply: parsed.reply || `Done! ${parsed.action.replace('_', ' ')} processed.`,
            action: parsed.action,
            data: parsed
        });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
        console.error('[AI Assistant Route Error]:', err);
        return NextResponse.json({ error: err.message || 'Server error processing AI command.' }, { status: 500 });
    }
}
