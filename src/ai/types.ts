export interface TextRequest { system?: string; prompt: string; maxTokens?: number; temperature?: number; }
export interface ImageRequest { prompt: string; negative?: string; width?: number; height?: number; seed?: number; }

export interface TextProvider { id: string; generate(req: TextRequest): Promise<string>; }
/** Возвращает URL или data:-URL картинки */
export interface ImageProvider { id: string; generate(req: ImageRequest): Promise<string>; }
