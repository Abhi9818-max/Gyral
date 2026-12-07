import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit } from '@/lib/rate-limiter';
import { createClient as createServerClient } from '@/utils/supabase/server';

export async function POST(req: NextRequest) {
    try {
        let userId: string | null = null;

        // 1. Try Supabase Auth Session first
        try {
            const serverSupabase = await createServerClient();
            const { data: { user } } = await serverSupabase.auth.getUser();
            if (user) userId = user.id;
        } catch {
            // Not logged in via session cookie
        }

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const body = await req.json().catch(() => ({}));
        const authHeader = req.headers.get('Authorization') || '';
        const apiKeyFromReq = body.api_key || body.apiKey || authHeader.replace(/^Bearer\s+/i, '');

        // 2. Validate API Key if not authenticated via session
        if (!userId) {
            const globalApiKey = process.env.DIOGENES_API_KEY || process.env.GYRAL_API_KEY;
            
            if (globalApiKey && apiKeyFromReq === globalApiKey) {
                // If global API key, identify user by parameter
                const { searchParams } = new URL(req.url);
                const targetUser = searchParams.get('userId') || body.userId || searchParams.get('username') || body.username;
                if (targetUser) {
                    if (targetUser.includes('-')) {
                        userId = targetUser;
                    } else {
                        const { data } = await supabase.from('profiles').select('id').eq('username', targetUser).single();
                        if (data) userId = data.id;
                    }
                }
                if (!userId && process.env.DIOGENES_USER_ID) {
                    userId = process.env.DIOGENES_USER_ID;
                }
            } else if (apiKeyFromReq) {
                // Check if custom user API Key matches user profile / settings
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('id')
                    .eq('username', apiKeyFromReq)
                    .single();
                if (profile) userId = profile.id;
            }
        }

        if (!userId) {
            return NextResponse.json({
                error: 'Unauthorized. Please provide a valid Authorization bearer token, API Key, or session.'
            }, { status: 401 });
        }

        // Rate limit check: 60 actions per hour
        const rateLimitCheck = checkRateLimit(userId, 'ai-action-api', {
            cooldownMs: 500,
            maxRequests: 60,
            windowMs: 3600000,
            reason: 'Rate limit reached for AI action webhook.'
        });

        if (!rateLimitCheck.allowed) {
            return NextResponse.json({ error: rateLimitCheck.reason }, { status: 429 });
        }

        const action = body.action || body.type;
        const todayStr = new Date().toISOString().split('T')[0];

        // ACTION A: ADD PACT (Daily Pact or Dated Pact)
        if (action === 'add_pact' || action === 'pact') {
            const pactData = body.pact || body;
            const text = pactData.text || pactData.name || pactData.title;
            if (!text || typeof text !== 'string') {
                return NextResponse.json({ error: 'Pact text is required.' }, { status: 400 });
            }

            const cleanText = text.trim();
            const pactDate = pactData.date || todayStr;
            const isRecurring = pactData.isRecurring || pactData.recurring || false;
            const subTasks = Array.isArray(pactData.subTasks) ? pactData.subTasks : [];

            const formattedSubTasks = subTasks.map((st: any) => ({
                id: crypto.randomUUID(),
                text: typeof st === 'string' ? st.trim() : String(st.text || '').trim(),
                isCompleted: false
            })).filter((st: any) => st.text.length > 0);

            // Insert into pacts table (fallback without sub_tasks if column doesn't exist yet)
            let { data: newPact, error: pactError } = await supabase.from('pacts').insert({
                user_id: userId,
                text: cleanText,
                date: pactDate,
                is_completed: false,
                sub_tasks: formattedSubTasks
            }).select().single();

            if (pactError && /sub_tasks|schema cache|column/i.test(pactError.message || '')) {
                const retry = await supabase.from('pacts').insert({
                    user_id: userId,
                    text: cleanText,
                    date: pactDate,
                    is_completed: false
                }).select().single();
                newPact = retry.data;
                pactError = retry.error;
            }

            if (pactError) throw pactError;

            // If recurring, also insert into daily_pacts
            if (isRecurring) {
                try {
                    await supabase.from('daily_pacts').insert({
                        user_id: userId,
                        text: cleanText
                    });
                } catch {
                    // ignore duplicates
                }
            }

            return NextResponse.json({
                success: true,
                message: `Pact "${cleanText}" successfully added to your account for ${pactDate}!`,
                pact: newPact
            });
        }

        // ACTION B: ADD HABIT TRACKER (Task)
        if (action === 'add_tracker' || action === 'add_task' || action === 'tracker') {
            const trackerData = body.tracker || body;
            const name = trackerData.name || trackerData.title || trackerData.text;
            if (!name || typeof name !== 'string') {
                return NextResponse.json({ error: 'Tracker name is required.' }, { status: 400 });
            }

            const cleanName = name.trim();
            const color = trackerData.color || '#3b82f6';

            const { data: newTask, error: taskError } = await supabase.from('tasks').insert({
                user_id: userId,
                name: cleanName,
                color,
                is_archived: false
            }).select().single();

            if (taskError) throw taskError;

            return NextResponse.json({
                success: true,
                message: `Habit tracker "${cleanName}" successfully created!`,
                task: newTask
            });
        }

        // ACTION C: ADD GOAL / LIFE EVENT
        if (action === 'add_goal' || action === 'goal') {
            const goalData = body.goal || body;
            const title = goalData.title || goalData.name || goalData.text;
            if (!title || typeof title !== 'string') {
                return NextResponse.json({ error: 'Goal title is required.' }, { status: 400 });
            }

            const cleanTitle = title.trim();
            const description = goalData.description || 'Added via Claude AI Assistant';

            const { data: newGoal, error: goalError } = await supabase.from('life_events').insert({
                user_id: userId,
                event_date: todayStr,
                title: cleanTitle,
                description,
                type: 'GOAL'
            }).select().single();

            if (goalError) throw goalError;

            return NextResponse.json({
                success: true,
                message: `Goal "${cleanTitle}" successfully created!`,
                goal: newGoal
            });
        }

        // ACTION D: ADD NOTE
        if (action === 'add_note' || action === 'note') {
            const noteData = body.note || body;
            const title = noteData.title || 'AI Timetable Note';
            const content = noteData.content || noteData.text || '';

            const { data: newNote, error: noteError } = await supabase.from('notes').insert({
                user_id: userId,
                title,
                content
            }).select().single();

            if (noteError) throw noteError;

            return NextResponse.json({
                success: true,
                message: `Note "${title}" successfully created!`,
                note: newNote
            });
        }

        // ACTION E: GET SUMMARY
        if (action === 'get_summary' || action === 'summary') {
            const { data: pacts } = await supabase.from('pacts').select('*').eq('user_id', userId).eq('date', todayStr);
            const { data: tasks } = await supabase.from('tasks').select('*').eq('user_id', userId).eq('is_archived', false);

            return NextResponse.json({
                success: true,
                date: todayStr,
                pacts: pacts || [],
                trackers: tasks || []
            });
        }

        return NextResponse.json({
            error: `Unsupported action: '${action}'. Supported actions: 'add_pact', 'add_tracker', 'add_goal', 'add_note', 'get_summary'`
        }, { status: 400 });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
        console.error('[API V1 Action Error]:', err);
        return NextResponse.json({ error: err.message || 'Server error processing action.' }, { status: 500 });
    }
}
