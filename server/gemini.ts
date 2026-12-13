import { GoogleGenAI, Type } from '@google/genai';
import { SYSTEM_INSTRUCTION, buildPrompt, type GenerateRequest } from './aiTheme';

/** Produces the raw JSON text of a generated theme. Injected so tests can stub the model. */
export type ThemeGenerator = (request: GenerateRequest, signal: AbortSignal) => Promise<string>;

const hexField = (description: string) => ({ type: Type.STRING, description: `${description} (#RRGGBB).` });

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'Short polished theme name (2-4 words).' },
    isDark: { type: Type.BOOLEAN, description: 'Whether this is a dark mode dashboard theme.' },
    primary: hexField('Primary accent hex color'),
    secondary: hexField('Secondary accent hex color'),
    accent: hexField('Highlight accent hex color'),
    background: hexField('Outer workspace background hex'),
    canvas: hexField('Dashboard canvas background hex'),
    card: hexField('Primary card surface hex'),
    cardSecondary: hexField('Secondary card surface hex'),
    text: hexField('Primary heading and KPI text hex'),
    textSecondary: hexField('Secondary body text hex'),
    muted: hexField('Muted axis/caption text hex'),
    border: hexField('Subtle card border hex'),
    good: hexField('Positive indicator hex'),
    neutral: hexField('Neutral indicator hex'),
    bad: hexField('Negative indicator hex'),
    dataColors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '8 harmonious hex colors for Power BI charts.',
    },
  },
  required: [
    'name',
    'isDark',
    'primary',
    'secondary',
    'accent',
    'background',
    'canvas',
    'card',
    'cardSecondary',
    'text',
    'textSecondary',
    'muted',
    'border',
    'good',
    'neutral',
    'bad',
    'dataColors',
  ],
};

export function createGeminiGenerator(apiKey: string, model: string): ThemeGenerator {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  return async (request, signal) => {
    const response = await ai.models.generateContent({
      model,
      contents: buildPrompt(request),
      config: {
        abortSignal: signal,
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    });
    return (response.text ?? '').trim();
  };
}
