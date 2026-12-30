import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

/** Open the phone's share menu, so the file can be saved or sent. */
export async function shareCsv(name: string, text: string) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
}
