// Sends a visitor's idea for a new attachment or charm to the server, which
// saves it in the database. Read them with:  python dev.py ideas  (in Server).
import { api } from './api';

/** `email` is optional: where to tell them if the shop makes it. */
export async function saveIdea(text: string, email?: string): Promise<void> {
  await api('/api/ideas', { body: email ? { text, email } : { text } });
}
