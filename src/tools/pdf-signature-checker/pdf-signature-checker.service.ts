/** A signature covers the PDF up to a certain byte. Whatever comes after the last one was added later. */
export function isChangedAfterLastSignature(pdf: Uint8Array): boolean {
  const text = new TextDecoder('latin1').decode(pdf);
  const ends = [...text.matchAll(/\/ByteRange\s*\[\s*\d+\s+\d+\s+(\d+)\s+(\d+)\s*\]/g)]
    .map(([, offset, length]) => Number(offset) + Number(length));
  return ends.length > 0 && Math.max(...ends) !== pdf.length;
}
