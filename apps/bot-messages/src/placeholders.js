const SPECIFIER = /%(?:(\d+)\$)?([-#+ 0,(<]*)(\d*)(?:\.(\d+))?([a-zA-Z%])?/g;

export function validateText(text, allowed) {
  if (allowed === 0) return null;
  let sequential = 0;
  let numbered = 0;
  let maxIndex = 0;
  for (const match of text.matchAll(SPECIFIER)) {
    const conversion = match[5];
    if (conversion === undefined) {
      return 'Знак % нужно писать как %%, подстановки пишутся как %1$s, %2$s и так далее.';
    }
    if (conversion === '%' || conversion === 'n') continue;
    if (conversion !== 's' && conversion !== 'S') {
      return `Допустимы только подстановки %s, а в тексте есть ${match[0]}.`;
    }
    if (match[1] === undefined) {
      sequential += 1;
    } else {
      const index = Number(match[1]);
      if (index === 0) return `Номера подстановок начинаются с 1, а в тексте есть ${match[0]}.`;
      numbered += 1;
      maxIndex = Math.max(maxIndex, index);
    }
  }
  if (sequential > 0 && numbered > 0) {
    return 'Нельзя смешивать подстановки с номером (%1$s) и без номера (%s): значения подставятся не туда.';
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

export function hasSequentialPlaceholders(text) {
  for (const match of text.matchAll(SPECIFIER)) {
    if ((match[5] === 's' || match[5] === 'S') && match[1] === undefined) return true;
  }
  return false;
}
