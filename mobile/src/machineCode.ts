/** Read the machine number from a label, or return null for any other QR code. */
export function machineFromCode(code: string) {
  const match = /^machinehealth:\/\/machine\/(\d{1,9})$/.exec(code.trim());
  return match ? Number(match[1]) : null;
}
