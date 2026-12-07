import { GoogleGenerativeAI } from '@google/generative-ai';
import { generateContentWithFallback } from '@/lib/gemini';

export type AIProvider = 'gemini' | 'claude' | 'openai' | 'openrouter';

export interface AIProviderOptions {
    provider?: AIProvider;
    apiKey?: string;
    model?: string;
    text?: string;
    fileBase64?: string;
    fileMimeType?: string;
}

export const SYSTEM_INSTRUCTION = `You are Gyral's Routine Intelligence Engine. You read and extract EXACTLY what is written in the user's plan/document — nothing more, nothing less.

RETURN ONLY valid raw JSON. No markdown, no code fences, no commentary.

JSON SCHEMA:
{
  "title": "Short descriptive title taken from the document",
  "duration": "Total timeframe if mentioned (e.g. '3 Months', '12 Weeks'), or omit",
  "phases": ["Phase 1: Foundation", "Phase 2: Overload", "Phase 3: Peak"],
  "pacts": [
    {
      "text": "Morning workout",
      "phase": "Phase 1 (optional)",
      "startDate": "2026-09-21 (optional, ISO format YYYY-MM-DD)",
      "endDate": "2026-09-21 (optional, ISO format YYYY-MM-DD)",
      "subTasks": ["Push-ups 3×max", "Squats 3×20", "Plank 2×max hold", "Run 20 mins"]
    }
  ],
  "tasks": [],
  "goals": [],
  "fullTimetableNote": "Short executive summary under 80 words."
}

════════════ ABSOLUTELY CRITICAL RULES ════════════

RULE 1 — EXTRACT ONLY WHAT IS LITERALLY WRITTEN:
• ONLY extract pacts, tasks, and goals that are EXPLICITLY present in the document.
• NEVER invent, infer, or hallucinate pacts, tasks, or goals not written in the source.
• If a section heading (like "Morning workout", "Drink water", "Eat right", "Evening activity", "Read", "Skincare") is followed by sub-items, the HEADING becomes the pact text and the sub-items become its subTasks array.

RULE 2 — PRESERVE QUANTITIES EXACTLY:
• NEVER strip numbers, quantities, units from activity text.
• "500ml on wake" → keep as "500ml on wake"
• "50 jumping jacks" → keep as "50 jumping jacks"
• "3 eggs morning" → keep as "3 eggs morning"
• "15 pages — Art of Seduction" → keep as "15 pages — Art of Seduction"
• "Push-ups 3×max" → keep as "Push-ups 3×max"
• NEVER remove leading numbers unless they are pure list numbering like "1. " or "2. "

RULE 3 — DATES ARE SCHEDULING CONTEXT:
• Lines like "21 Sep — Mon" or "12 Sept to 25 Sept" are date headers.
• Use dates to set startDate and endDate on the pacts under that header (e.g. "2026-09-21" for "21 Sep", "2026-09-12" to "2026-09-25" for "12 Sept to 25 Sept").
• Strip date header lines from the pact text itself.

RULE 4 — STRUCTURE PACTS CORRECTLY:
• Section headings with children → pact + subTasks
• "Drink water" with 500ml items → pact text = "Drink water", subTasks = ["500ml on wake", "500ml pre-lunch", ...]
• "Eat right" with food items → pact text = "Eat right", subTasks = ["3 eggs morning", "Dal before rice", ...]
`;

export async function parseTimetableWithLLM(options: AIProviderOptions): Promise<string> {
    const {
        provider = 'gemini',
        apiKey,
        model,
        text,
        fileBase64,
        fileMimeType
    } = options;

    const rawFile = fileBase64;
    const isPdf = fileMimeType === 'application/pdf';

    // 1. ANTHROPIC CLAUDE PROVIDER
    if (provider === 'claude') {
        const keyToUse = apiKey || process.env.ANTHROPIC_API_KEY;
        if (!keyToUse) {
            throw new Error("Anthropic Claude API key is missing. Please provide your ANTHROPIC_API_KEY.");
        }

        const modelToUse = model || 'claude-3-5-sonnet-20241022';
        const userPrompt = text
            ? `Extract ONLY what is literally written in this routine/document below. Follow all rules strictly:\n\n${text}`
            : `Extract ONLY what is literally written in this routine document.`;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const contentBlocks: any[] = [];
        if (rawFile) {
            const base64Clean = rawFile.replace(/^data:[^;]+;base64,/, '');
            if (isPdf) {
                contentBlocks.push({
                    type: 'document',
                    source: {
                        type: 'base64',
                        media_type: 'application/pdf',
                        data: base64Clean
                    }
                });
            } else {
                contentBlocks.push({
                    type: 'image',
                    source: {
                        type: 'base64',
                        media_type: fileMimeType || 'image/png',
                        data: base64Clean
                    }
                });
            }
        }
        contentBlocks.push({ type: 'text', text: userPrompt });

        const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': keyToUse,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: modelToUse,
                max_tokens: 8192,
                system: SYSTEM_INSTRUCTION,
                messages: [{ role: 'user', content: contentBlocks }]
            })
        });

        const data = await res.json();
        if (!res.ok || data.error) {
            throw new Error(data.error?.message || `Claude API error: ${res.statusText}`);
        }

        const replyText = data.content?.[0]?.text || '';
        return replyText;
    }

    // 2. OPENAI (ChatGPT) / OPENROUTER PROVIDER
    if (provider === 'openai' || provider === 'openrouter') {
        const isOR = provider === 'openrouter';
        const keyToUse = apiKey || (isOR ? process.env.OPENROUTER_API_KEY : process.env.OPENAI_API_KEY);
        const endpoint = isOR
            ? 'https://openrouter.ai/api/v1/chat/completions'
            : 'https://api.openai.com/v1/chat/completions';

        if (!keyToUse) {
            throw new Error(`${isOR ? 'OpenRouter' : 'OpenAI'} API key is missing. Please provide your API key.`);
        }

        const defaultModel = isOR ? 'anthropic/claude-3.5-sonnet' : 'gpt-4o';
        const modelToUse = model || defaultModel;

        const userPrompt = text
            ? `Extract ONLY what is literally written in this routine/document below. Follow all rules strictly:\n\n${text}`
            : `Extract ONLY what is literally written in this attached image/document.`;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const contentParts: any[] = [{ type: 'text', text: userPrompt }];

        if (rawFile && !isPdf) {
            contentParts.push({
                type: 'image_url',
                image_url: { url: rawFile }
            });
        }

        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${keyToUse}`,
                ...(isOR ? { 'HTTP-Referer': 'https://gyral.app', 'X-Title': 'Gyral Routine Engine' } : {})
            },
            body: JSON.stringify({
                model: modelToUse,
                messages: [
                    { role: 'system', content: SYSTEM_INSTRUCTION },
                    { role: 'user', content: contentParts }
                ],
                response_format: { type: 'json_object' }
            })
        });

        const data = await res.json();
        if (!res.ok || data.error) {
            throw new Error(data.error?.message || `${isOR ? 'OpenRouter' : 'OpenAI'} API error: ${res.statusText}`);
        }

        const replyText = data.choices?.[0]?.message?.content || '';
        return replyText;
    }

    // 3. GOOGLE GEMINI (DEFAULT)
    const keyToUse = apiKey || process.env.GEMINI_API_KEY;
    if (!keyToUse) {
        throw new Error("GEMINI_API_KEY is missing on server.");
    }

    const genAI = new GoogleGenerativeAI(keyToUse);
    let contents;

    if (rawFile) {
        const base64Data = rawFile.replace(/^data:[^;]+;base64,/, '');
        const mimeType = fileMimeType || rawFile.match(/^data:([^;]+);base64,/)?.[1] || 'image/png';

        const filePart = {
            inlineData: {
                data: base64Data,
                mimeType: mimeType
            }
        };

        const userPrompt = text
            ? `Extract ONLY what is literally written in this ${isPdf ? 'PDF document' : 'image'}. Preserve all quantities (500ml, 50 jumping jacks, 3 eggs, 15 pages, etc.):\n\n${text}`
            : `Extract ONLY what is literally written in this ${isPdf ? 'PDF document' : 'image'}. Preserve all quantities (500ml, 50 jumping jacks, 3 eggs, 15 pages, etc.).`;

        contents = [SYSTEM_INSTRUCTION, userPrompt, filePart];
    } else {
        contents = [
            SYSTEM_INSTRUCTION,
            `Extract ONLY what is literally written in the user's routine below. Preserve all quantities (500ml, 50 jumping jacks, etc.):\n\n${text}`
        ];
    }

    const { result } = await generateContentWithFallback(genAI, contents, {
        generationConfig: {
            responseMimeType: "application/json",
            maxOutputTokens: 8192,
        },
        candidateModels: model ? [model] : undefined
    });

    return result.response.text();
}
