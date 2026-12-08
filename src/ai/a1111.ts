import type { ImageProvider } from './types';

/** Automatic1111 / stable-diffusion-webui, запущенный с флагом --api. */
export function a1111(baseUrl: string): ImageProvider {
  return {
    id: 'a1111',
    async generate({ prompt, negative = '', width = 512, height = 512, seed = -1 }) {
      const res = await fetch(`${baseUrl}/sdapi/v1/txt2img`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, negative_prompt: negative, width, height, seed, steps: 25 }),
      });
      if (!res.ok) throw new Error(`image provider ${res.status}`);
      const data = await res.json();
      return `data:image/png;base64,${data.images[0]}`;
    },
  };
}
