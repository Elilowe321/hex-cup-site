// Sends a visitor's idea for a new attachment or charm to the server, which
// saves it in the database. Read them with:  python dev.py ideas  (in Server).
import { api } from './api';

export async function saveIdea(text: string): Promise<void> {
  await api('/api/ideas', { body: { text } });
}
