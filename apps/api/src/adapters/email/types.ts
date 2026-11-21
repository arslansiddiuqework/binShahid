export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
}

export interface EmailProvider {
  id: string;
  send(message: EmailMessage): Promise<{ messageId: string }>;
}
