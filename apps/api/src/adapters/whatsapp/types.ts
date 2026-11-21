/** WhatsApp Business notifications (ADM-04, Phase 4). Click-to-chat links are built in the web app. */
export interface WhatsAppMessage {
  to: string;
  template: string;
  language?: string;
  params: string[];
}

export interface WhatsAppProvider {
  id: string;
  sendTemplate(message: WhatsAppMessage): Promise<{ messageId: string }>;
}
