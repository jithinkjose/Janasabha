import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink } from 'fs/promises';
import path from 'path';
import os from 'os';
import { getOpenAI } from '@/lib/openai';
import { getMockTranscript, isMockOpenAI, normalizeLanguage } from '@/lib/mock-openai';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File;
    const language = normalizeLanguage(formData.get('language'));

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    if (isMockOpenAI()) {
      await new Promise((r) => setTimeout(r, 600));
      return NextResponse.json({
        transcript: getMockTranscript(language),
        language,
        mock: true,
      });
    }

    const buffer = Buffer.from(await audioFile.arrayBuffer());
    const tempPath = path.join(os.tmpdir(), `audio_${Date.now()}.webm`);
    await writeFile(tempPath, buffer);

    const { createReadStream } = await import('fs');
    const transcription = await getOpenAI().audio.transcriptions.create({
      file: createReadStream(tempPath) as unknown as File,
      model: 'whisper-1',
      language, // ml | en | hi
    });

    await unlink(tempPath).catch(() => {});

    return NextResponse.json({ transcript: transcription.text, language });
  } catch (err: unknown) {
    console.error('Transcription error:', err);
    const message = err instanceof Error ? err.message : 'Transcription failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
