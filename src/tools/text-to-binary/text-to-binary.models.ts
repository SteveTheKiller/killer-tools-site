export { convertAsciiBinaryToText, convertTextToAsciiBinary };

function convertTextToAsciiBinary(text: string, { separator = ' ' }: { separator?: string } = {}): string {
  return Array.from(new TextEncoder().encode(text), byte => byte.toString(2).padStart(8, '0'))
    .join(separator);
}

function convertAsciiBinaryToText(binary: string): string {
  const cleanBinary = binary.replace(/[^01]/g, '');

  if (cleanBinary.length % 8) {
    throw new Error('Invalid binary string');
  }

  const bytes = Uint8Array.from(cleanBinary.match(/.{8}/g) ?? [], byte => Number.parseInt(byte, 2));
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  }
  catch {
    // Not UTF-8, so every byte is one letter.
    return String.fromCharCode(...bytes);
  }
}
