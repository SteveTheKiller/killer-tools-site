/// <reference lib="es2022.intl" />

// One entry per sentence, in any language, so a page can put each on its own line and no translation needs a mark for it.
export function sentences(text: string, language: string): string[] {
  if (typeof Intl.Segmenter !== 'function') {
    return [text];
  }
  const parts: string[] = [];
  for (const { segment } of new Intl.Segmenter(language, { granularity: 'sentence' }).segment(text)) {
    // The dot of .NET ends no sentence: nothing stands between it and the next word.
    if (parts.length && /\.$/.test(parts[parts.length - 1])) {
      parts[parts.length - 1] += segment;
    }
    else {
      parts.push(segment);
    }
  }
  // A sentence can start with a number, a sign, or a dot: "17 tools", "--everyone", ".NET". U+200E keeps such a start in order in right-to-left text.
  return parts.join('\n')
    .replace(/([.।۔。]\s*)(\u200E?)\n/g, '$1\n$2')
    .replace(/([.।۔]\s|。)(?=\u200E?(?:--|\.\p{L}|\d))/gu, '$1\n')
    .split('\n')
    // Thai ends its sentences with a space. The period in the text only says where to split.
    .map(part => language === 'th' ? part.trim().replace(/\.$/, '') : part.trim())
    .filter(Boolean);
}
