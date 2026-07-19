import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI } from '@/lib/openai';
import {
  isMockOpenAI,
  MOCK_CATEGORY,
  mockApplyCorrection,
  getMockPetitionDraft,
  normalizeLanguage,
  LANGUAGE_LABELS,
} from '@/lib/mock-openai';

export async function POST(req: NextRequest) {
  try {
    const { transcript, correction, originalDraft, fromNotes, language: rawLanguage } =
      await req.json();
    const language = normalizeLanguage(rawLanguage);
    const languageName = LANGUAGE_LABELS[language];

    if (!transcript && !correction) {
      return NextResponse.json({ error: 'No input provided' }, { status: 400 });
    }

    if (isMockOpenAI()) {
      await new Promise((r) => setTimeout(r, 500));

      if (correction && originalDraft) {
        return NextResponse.json({
          draft: mockApplyCorrection(originalDraft, correction),
          category: MOCK_CATEGORY,
          language,
          mock: true,
        });
      }

      return NextResponse.json({
        draft: getMockPetitionDraft(language),
        category: MOCK_CATEGORY,
        language,
        mock: true,
      });
    }

    let prompt: string;

    if (correction && originalDraft) {
      prompt = `You are a petition editor. The user has reviewed an existing petition draft and requested changes.

Original draft:
${originalDraft}

User's change requests (spoken or typed; may include marked passages):
${correction}

Apply all requested changes and return the complete updated petition written in ${languageName}.
- If a marked passage is quoted, revise that part specifically according to the note.
- Keep the formal tone and petition structure.
- Do not invent facts the user did not ask for.
Return only the updated petition text, nothing else.`;
    } else if (fromNotes) {
      prompt = `You are a petition writer helping citizens of India.
The citizen has shared rough notes and informal details (not a polished statement). Expand them into a well-structured formal petition addressed to an elected local representative.

Citizen's rough notes:
${transcript}

Write the entire petition in ${languageName} only.
Infer a clear narrative from fragmented points, but do not invent facts the citizen did not mention.
Structure it with:
- Subject line
- Respectful salutation
- Clear description of the problem or request (place, impact, urgency if mentioned)
- Any suggested solution mentioned by the user
- Polite closing with a request for action

Return only the petition text, nothing else.`;
    } else {
      prompt = `You are a petition writer helping citizens of India.
Convert the following raw spoken input into a well-structured formal petition addressed to an elected local representative.

Raw spoken input:
${transcript}

Write the entire petition in ${languageName} only.
Structure it with:
- Subject line
- Respectful salutation
- Clear description of the problem or request
- Any suggested solution mentioned by the user
- Polite closing

Return only the petition text, nothing else.`;
    }

    const openai = getOpenAI();

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
    });

    const draft = completion.choices[0].message.content ?? '';

    let category = 'General';
    try {
      const catCompletion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: `Classify this petition into exactly one category from this list:
Roads, Water, Electricity, Health, Education, Sanitation, Housing, Agriculture, Employment, General

Petition:
${draft}

Reply with only the category name, nothing else.`,
          },
        ],
        temperature: 0,
      });
      category = catCompletion.choices[0].message.content?.trim() ?? 'General';
    } catch {
      // categorization is best-effort
    }

    return NextResponse.json({ draft, category, language });
  } catch (err: unknown) {
    console.error('Draft generation error:', err);
    const message = err instanceof Error ? err.message : 'Draft generation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
