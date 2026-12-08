import { GoogleGenAI, type Content, type Part } from '@google/genai';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import { AppError } from '../../models/base/app-error.js';
import type { GeminiConfig } from '../../models/base/app.config.js';
import type {
  HistoryTurnDto,
  ImageAttachmentDto,
} from '../../models/chat/chat.dtos.js';
import type { IGeminiService } from '../../application/interfaces/gemini-service.interface.js';

const MODEL_ALIASES: Record<string, string> = {
  neon: 'gemini-3.5-flash-lite',
  'gemini-4-neon': 'gemini-3.5-flash-lite',
  flash: 'gemini-3.5-flash',
  'flash-lite': 'gemini-3.5-flash-lite',
  'gemini-3.5-flash': 'gemini-3.5-flash',
  'gemini-3.5-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-3.6-flash': 'gemini-3.6-flash',
  pro: 'gemini-3.6-flash',
  'gemini-pro-latest': 'gemini-pro-latest',
};

const SYSTEM_INSTRUCTION =
  'You are Gemini, a helpful, accurate, and friendly general-purpose AI assistant. ' +
  'Answer clearly using clean Markdown formatting when helpful, and analyze any attached images carefully.';

function buildContentParts(text: string, images: ImageAttachmentDto[] = []): Part[] {
  const parts: Part[] = [];
  for (const img of images) {
    if (img?.dataBase64 && img?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.dataBase64,
        },
      });
    }
  }
  if (text && text.trim().length > 0) {
    parts.push({ text: text.trim() });
  }
  return parts;
}

function buildContents(input: {
  history?: HistoryTurnDto[];
  message: string;
  images?: ImageAttachmentDto[];
}): Content[] {
  const contents: Content[] = [];
  if (Array.isArray(input.history)) {
    for (const turn of input.history) {
      if (!turn || !turn.role) continue;
      const role = turn.role === 'model' ? 'model' : 'user';
      const parts = buildContentParts(turn.text || '', turn.images || []);
      if (parts.length > 0) {
        contents.push({ role, parts });
      }
    }
  }

  const currentParts = buildContentParts(input.message, input.images || []);
  if (currentParts.length === 0) {
    throw new AppError(
      'Message text or at least one image is required',
      400,
      'VALIDATION_ERROR',
    );
  }
  contents.push({ role: 'user', parts: currentParts });
  return contents;
}

function extractFriendlyGeminiError(err: unknown): string {
  const raw =
    err instanceof Error ? err.message : 'Failed to get response from Gemini API';
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    const msg = parsed?.error?.message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg.split('\n')[0].trim();
    }
  } catch {
    // Non-JSON message
  }
  return raw;
}

const FALLBACK_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
] as const;

function buildCandidateModels(requestedTarget: string, defaultModel: string): string[] {
  const candidates: string[] = [];
  for (const model of [requestedTarget, defaultModel, ...FALLBACK_MODELS]) {
    if (model && !candidates.includes(model)) {
      candidates.push(model);
    }
  }
  return candidates;
}

@injectable()
export class GeminiService implements IGeminiService {
  private cachedClient: GoogleGenAI | null = null;

  constructor(
    @inject(DiTokens.GeminiConfig) private readonly config: GeminiConfig,
  ) {}

  private getClient(): GoogleGenAI {
    if (!this.cachedClient) {
      this.cachedClient = new GoogleGenAI({ apiKey: this.config.apiKey });
    }
    return this.cachedClient;
  }

  resolveModel(requestedModel?: string): string {
    if (!requestedModel || typeof requestedModel !== 'string') {
      return this.config.defaultModel;
    }
    const normalized = requestedModel.trim().toLowerCase();
    return MODEL_ALIASES[normalized] || this.config.defaultModel;
  }

  deriveChatTitle(message: string, images: ImageAttachmentDto[] = []): string {
    const cleaned = (message || '').replace(/\s+/g, ' ').trim();
    if (cleaned.length > 0) {
      return cleaned.length > 48 ? `${cleaned.slice(0, 48)}...` : cleaned;
    }
    if (images.length > 0) {
      return 'Image conversation';
    }
    return 'New chat';
  }

  async generateReply(input: {
    history?: HistoryTurnDto[];
    message: string;
    images?: ImageAttachmentDto[];
    model?: string;
  }): Promise<{ text: string; model: string }> {
    const requestedTarget = this.resolveModel(input.model);
    const contents = buildContents(input);
    const ai = this.getClient();

    const candidates = buildCandidateModels(
      requestedTarget,
      this.config.defaultModel,
    );

    let lastError: unknown = null;
    for (let i = 0; i < candidates.length; i++) {
      const candidateModel = candidates[i];
      try {
        const response = await ai.models.generateContent({
          model: candidateModel,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            abortSignal: AbortSignal.timeout(30000),
          },
        });

        const replyText = response?.text?.trim();
        if (!replyText) {
          throw new AppError(
            'Gemini returned an empty response',
            502,
            'GEMINI_EMPTY_RESPONSE',
          );
        }

        return { text: replyText, model: candidateModel };
      } catch (err) {
        if (err instanceof AppError) throw err;
        lastError = err;
        const status = (err as { status?: number; statusCode?: number })?.status ??
          (err as { statusCode?: number })?.statusCode;
        const errName = err instanceof Error ? err.name : '';
        const isTransientOrFallbackable =
          status === 503 ||
          status === 502 ||
          status === 500 ||
          status === 429 ||
          status === 404 ||
          errName === 'TimeoutError' ||
          errName === 'AbortError';
        if (isTransientOrFallbackable && i < candidates.length - 1) {
          if (status === 503 || status === 500) {
            await new Promise((resolve) => setTimeout(resolve, 400));
          }
          continue;
        }
        break;
      }
    }

    const status =
      (lastError as { status?: number; statusCode?: number })?.status ??
      (lastError as { statusCode?: number })?.statusCode ??
      502;
    const friendly = extractFriendlyGeminiError(lastError);
    throw new AppError(
      friendly,
      status >= 400 && status < 600 ? status : 502,
      status === 429 ? 'GEMINI_RATE_LIMIT' : 'GEMINI_API_ERROR',
    );
  }
}
