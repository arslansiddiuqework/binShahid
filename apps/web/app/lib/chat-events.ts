/** Lets any page open the assistant (e.g. the "Ask our assistant" button where prices are hidden). */
export const OPEN_CHAT_EVENT = "bsn:open-chat";

export function openChat(): void {
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
}
