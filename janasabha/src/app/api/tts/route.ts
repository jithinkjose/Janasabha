import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI } from '@/lib/openai';
import { isMockOpenAI, mockSilentMp3 } from '@/lib/mock-openai';

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }

    if (isMockOpenAI()) {
      const audioBuffer = mockSilentMp3();
      const body = new Uint8Array(audioBuffer);
      return new NextResponse(body, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Content-Length': body.byteLength.toString(),
          'X-Mock-OpenAI': 'true',
        },
      });
    }

    const response = await getOpenAI().audio.speech.create({
      model: 'tts-1',
      voice: 'nova',
      input: text,
    });

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    const body = new Uint8Array(audioBuffer);

    return new NextResponse(body, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': body.byteLength.toString(),
      },
    });
  } catch (err: unknown) {
    console.error('TTS error:', err);
    const message = err instanceof Error ? err.message : 'TTS failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
