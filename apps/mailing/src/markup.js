const TAG = /<(?:(b|i|u|s|code|blockquote)|a href="([^"<>]*)"|\/(b|i|u|s|a|code|blockquote))>/g;

const LINK = /^(https?:\/\/[^\s"<>]+|tg:[^\s"<>]+)$/i;

export const isTextLink = (value) => LINK.test(value);

function decode(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

export function parseMarkup(text) {
  const root = { children: [] };
  const stack = [root];
  const current = () => stack[stack.length - 1];
  const addText = (value) => {
    if (value) current().children.push(decode(value));
  };
  let position = 0;
  for (const match of text.matchAll(TAG)) {
    const [source, open, href, close] = match;
    addText(text.slice(position, match.index));
    position = match.index + source.length;
    if (!close) {
      const node = { tag: open || 'a', href, children: [] };
      current().children.push(node);
      stack.push(node);
    } else if (current().tag === close) {
      stack.pop();
    } else {
      addText(source);
    }
  }
  addText(text.slice(position));
  return root.children;
}

export function plainText(text) {
  const join = (nodes) => nodes.map((node) => (typeof node === 'string' ? node : join(node.children))).join('');
  return join(parseMarkup(text || ''));
}
