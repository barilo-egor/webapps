import { createElement } from 'react';
import { parseMarkup } from './markup.js';

const ELEMENTS = { b: 'strong', i: 'em', u: 'u', s: 's', code: 'code', blockquote: 'blockquote' };

function render(nodes) {
  return nodes.map((node, index) => {
    if (typeof node === 'string') return node;
    if (node.tag === 'a') {
      return (
        <span key={index} className="preview-link" title={node.href}>
          {render(node.children)}
        </span>
      );
    }
    return createElement(ELEMENTS[node.tag], { key: index }, render(node.children));
  });
}

export default function Preview({ text, imageUrl, buttons }) {
  return (
    <div className="preview">
      <div className="bubble">
        {imageUrl && <img src={imageUrl} alt="Вложение" />}
        <div className={`bubble-text${text ? '' : ' dim'}`}>
          {text ? render(parseMarkup(text)) : 'Текст сообщения…'}
        </div>
        {buttons.map((button, index) => (
          <div key={index} className="bubble-button">
            {button.text}
          </div>
        ))}
      </div>
    </div>
  );
}
