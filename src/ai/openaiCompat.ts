import type { TextProvider } from './types';

/** Работает с Ollama, LM Studio, OpenRouter и любым OpenAI-совместимым сервером. */
export function openaiCompat(baseUrl: string, model: string, apiKey = ''): TextProvider {
  return {
    id: 'openai-compat',
    async generate({ system, prompt, maxTokens = 400, temperature = 0.9 }) {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
        body: JSON.stringify({
          model, temperature, max_tokens: maxTokens,
          messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`text provider ${res.status}`);
      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? '';
    },
  };
}
