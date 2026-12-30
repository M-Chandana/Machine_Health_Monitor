export async function photoFile(uri: string) {
  return (await fetch(uri)).blob();
}
