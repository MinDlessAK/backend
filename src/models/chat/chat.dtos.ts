export interface ImageAttachmentDto {
  mimeType: string;
  dataBase64: string;
}

export interface HistoryTurnDto {
  role: 'user' | 'model';
  text: string;
  images?: ImageAttachmentDto[];
}

export interface ChatSummaryDto {
  id: string;
  title: string;
  model: string;
  updatedAt: Date;
  createdAt?: Date;
}

export interface ChatMessageDto {
  id: string;
  role: 'user' | 'model';
  text: string;
  images: ImageAttachmentDto[];
  createdAt: Date;
}

export interface SendMessageRequestDto {
  chatId?: string;
  message: string;
  images?: ImageAttachmentDto[];
  history?: HistoryTurnDto[];
  model?: string;
  isTemporary?: boolean;
}

export interface SendMessageResponseDto {
  success: true;
  isTemporary: boolean;
  model: string;
  reply: string;
  chat?: ChatSummaryDto;
  userMessage?: ChatMessageDto;
  assistantMessage?: ChatMessageDto;
}
