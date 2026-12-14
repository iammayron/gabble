// Chat never puts an unread count in the document title and never calls the
// Badging API, but its sidebar Home shortcut carries the total in its label:
// "Home shortcut, 2 unread messages" (or just "Home shortcut" when there are none).
// English UI only; another language yields no match, which reads as zero.

export const HOME_SHORTCUT_SELECTOR = '[aria-label^="Home shortcut"]';

export function parseHomeUnreadCount(label: string | null | undefined): number {
  const match = label?.match(/(\d+)\s+unread/i);
  return match ? parseInt(match[1], 10) : 0;
}
