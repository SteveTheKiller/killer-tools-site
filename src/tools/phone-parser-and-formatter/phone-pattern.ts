// Digits with the usual separators, and an extension at the end, such as "ext. 5" or "x5".
export const phonePattern = /^[\d\s+\-()./]+(?:(?:ext\.?|x|#)\s*\d{1,7}\s*)?$/i;
