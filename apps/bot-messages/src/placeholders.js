const SPECIFIER = /%(?:(\d+)\$)?([-#+ 0,(<]*)(\d*)(?:\.(\d+))?([a-zA-Z%])?/g;

export function validateText(text, allowed) {
  if (allowed === 0) return null;
  let sequential = 0;
  let maxIndex = 0;
  for (const match of text.matchAll(SPECIFIER)) {
    const conversion = match[5];
    if (conversion === undefined) {
      return 'Знак % нужно писать как %%, подстановки пишутся как %s.';
    }
    if (conversion === '%' || conversion === 'n') continue;
    if (conversion !== 's' && conversion !== 'S') {
      return `Допустимы только подстановки %s, а в тексте есть ${match[0]}.`;
    }
    if (match[1] === undefined) sequential += 1;
    else maxIndex = Math.max(maxIndex, Number(match[1]));
  }
  const used = Math.max(sequential, maxIndex);
  return used > allowed ? `В тексте подстановок ${used}, а бот передаёт только ${allowed}.` : null;
}

export function countPlaceholders(text) {
  let sequential = 0;
  let maxIndex = 0;
  for (const match of text.matchAll(SPECIFIER)) {
    const conversion = match[5];
    if (conversion !== 's' && conversion !== 'S') continue;
    if (match[1] === undefined) sequential += 1;
    else maxIndex = Math.max(maxIndex, Number(match[1]));
  }
  return Math.max(sequential, maxIndex);
}
