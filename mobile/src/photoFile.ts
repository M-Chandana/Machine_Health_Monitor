import { File } from 'expo-file-system';

/** Uploads on a phone need a file object. A plain address is not accepted. */
export async function photoFile(uri: string) {
  return new File(uri) as unknown as Blob;
}
