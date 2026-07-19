/**
 * Mock OpenAI responses for local testing without API credits.
 * Enable with MOCK_OPENAI=true (default). Set MOCK_OPENAI=false to use real OpenAI.
 */

export type PetitionLanguage = 'ml' | 'en' | 'hi';

export function isMockOpenAI(): boolean {
  const value = process.env.MOCK_OPENAI;
  if (value === undefined || value === '') return true;
  return !['false', '0', 'no', 'off'].includes(value.toLowerCase());
}

export function normalizeLanguage(raw: unknown): PetitionLanguage {
  const v = String(raw || '').toLowerCase();
  if (v === 'ml' || v === 'malayalam') return 'ml';
  if (v === 'hi' || v === 'hindi') return 'hi';
  return 'en';
}

export const LANGUAGE_LABELS: Record<PetitionLanguage, string> = {
  ml: 'Malayalam',
  en: 'English',
  hi: 'Hindi',
};

const MOCK_TRANSCRIPTS: Record<PetitionLanguage, string> = {
  en: 'The road near our panchayat office has many big potholes since the monsoon. School children and ambulances find it very difficult. Please repair the panchayat road urgently.',
  ml: 'മഴക്കാലം മുതൽ പഞ്ചായത്ത് ഓഫീസിനടുത്തുള്ള റോഡിൽ വലിയ കുഴികളുണ്ട്. സ്കൂൾ കുട്ടികൾക്കും ആംബുലൻസുകൾക്കും വളരെ ബുദ്ധിമുട്ടാണ്. ദയവായി പഞ്ചായത്ത് റോഡ് അടിയന്തരമായി നന്നാക്കണം.',
  hi: 'मानसून के बाद से पंचायत कार्यालय के पास सड़क में बड़े गड्ढे हैं। स्कूल के बच्चों और एम्बुलेंस को बहुत कठिनाई होती है। कृपया पंचायत सड़क की तुरंत मरम्मत करें।',
};

const MOCK_PETITION_DRAFTS: Record<PetitionLanguage, string> = {
  en: `Subject: Urgent request for repair of potholes on the panchayat road

Respected Ward Councillor,

I am writing to bring to your kind attention the poor condition of the road near the panchayat office. Since the monsoon, several large potholes have formed on this stretch, making it unsafe and difficult for daily travel.

School children walking to school and ambulances responding to emergencies are especially affected. The situation has become urgent and needs immediate attention from the local body.

I kindly request that the panchayat road be repaired at the earliest, with proper filling of the potholes and restoration of a safe surface for public use.

Thanking you,
Yours faithfully,
A concerned citizen`,

  ml: `വിഷയം: പഞ്ചായത്ത് റോഡിലെ കുഴികൾ നന്നാക്കുന്നതിനുള്ള അടിയന്തര അപേക്ഷ

ബഹുമാനപ്പെട്ട വാർഡ് കൗൺസിലർ,

പഞ്ചായത്ത് ഓഫീസിനടുത്തുള്ള റോഡിന്റെ മോശം അവസ്ഥ താങ്കളുടെ ശ്രദ്ധയിൽപ്പെടുത്തുവാൻ ഞാൻ എഴുതുന്നു. മഴക്കാലം മുതൽ ഈ ഭാഗത്ത് വലിയ കുഴികൾ രൂപപ്പെട്ടിട്ടുണ്ട്. ഇത് യാത്ര അപകടകരവും ബുദ്ധിമുട്ടുള്ളതുമാക്കുന്നു.

സ്കൂളിലേക്ക് നടക്കുന്ന കുട്ടികളെയും അടിയന്തര സേവനത്തിന് വരുന്ന ആംബുലൻസുകളെയും ഇത് പ്രത്യേകിച്ച് ബാധിക്കുന്നു. ഈ അവസ്ഥ അടിയന്തര ശ്രദ്ധ അർഹിക്കുന്നു.

കുഴികൾ നികത്തി സുരക്ഷിതമായ റോഡ് ഉടൻ പുനഃസ്ഥാപിക്കണമെന്ന് അഭ്യർത്ഥിക്കുന്നു.

നന്ദിയോടെ,
ഒരു പൗരൻ`,

  hi: `विषय: पंचायत सड़क पर गड्ढों की मरम्मत हेतु अत्यावश्यक अनुरोध

माननीय वार्ड पार्षद जी,

मैं पंचायत कार्यालय के निकट सड़क की खराब स्थिति आपकी कृपा दृष्टि में लाने हेतु लिख रहा/रही हूँ। मानसून के बाद इस मार्ग पर कई बड़े गड्ढे बन गए हैं, जिससे दैनिक आवागमन असुरक्षित और कठिन हो गया है।

विद्यालय जाने वाले बच्चों तथा आपात सेवा में आने वाली एम्बुलेंसों को विशेष कठिनाई हो रही है। स्थिति गंभीर है और स्थानीय निकाय से तुरंत ध्यान अपेक्षित है।

कृपया गड्ढे भरकर पंचायत सड़क को शीघ्र सुरक्षित बनाया जाए।

धन्यवाद,
एक चिंतित नागरिक`,
};

/** @deprecated use getMockTranscript(language) */
export const MOCK_TRANSCRIPT = MOCK_TRANSCRIPTS.en;
/** @deprecated use getMockPetitionDraft(language) */
export const MOCK_PETITION_DRAFT = MOCK_PETITION_DRAFTS.en;

export const MOCK_CATEGORY = 'Roads';

export function getMockTranscript(language: PetitionLanguage = 'en'): string {
  return MOCK_TRANSCRIPTS[language] ?? MOCK_TRANSCRIPTS.en;
}

export function getMockPetitionDraft(language: PetitionLanguage = 'en'): string {
  return MOCK_PETITION_DRAFTS[language] ?? MOCK_PETITION_DRAFTS.en;
}

/** Apply a simple mock “edit” so review/correction still feels interactive. */
export function mockApplyCorrection(originalDraft: string, correction: string): string {
  const note = correction.trim().slice(0, 280) || 'Requested updates applied.';
  const marker = '\n\n[Review note applied in mock mode]\n';
  if (originalDraft.includes('[Review note applied in mock mode]')) {
    return originalDraft.replace(
      /\[Review note applied in mock mode\][\s\S]*$/,
      `[Review note applied in mock mode]\n${note}`,
    );
  }
  return `${originalDraft.trim()}${marker}${note}`;
}

/**
 * Minimal valid silent MP3 (~0.1s) so the Listen button does not call OpenAI.
 */
export function mockSilentMp3(): Buffer {
  const base64 =
    '//uQxAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAACcQCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA//////////////////////////////////////////////////////////////////8AAAA5TEFNRTMuMTAwAa8AAAAAAAAAABUgJAUHQQAB9gAAAnEt8xvNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  return Buffer.from(base64, 'base64');
}
