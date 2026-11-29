import { useRef, useState } from 'react';
import { isTextLink } from './markup.js';
import { Modal } from './ui.jsx';

const MAX_LENGTH = 1024;

const TOOLS = [
  { tag: 'b', icon: 'fa-bold', title: 'Жирный' },
  { tag: 'i', icon: 'fa-italic', title: 'Курсив' },
  { tag: 'u', icon: 'fa-underline', title: 'Подчёркнутый' },
  { tag: 's', icon: 'fa-strikethrough', title: 'Зачёркнутый' },
  { tag: 'code', icon: 'fa-code', title: 'Код' },
  { tag: 'blockquote', icon: 'fa-quote-right', title: 'Цитата' },
];

export default function TextEditor({ value, onChange }) {
  const ref = useRef(null);
  const [link, setLink] = useState(null);

  const select = (from, to) => {
    window.requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(from, to);
    });
  };

  const replace = (start, end, replacement, from, to) => {
    onChange(value.slice(0, start) + replacement + value.slice(end));
    select(from, to);
  };

  const toggle = (tag) => {
    const { selectionStart: start, selectionEnd: end } = ref.current;
    const open = `<${tag}>`;
    const close = `</${tag}>`;
    const selected = value.slice(start, end);
    if (selected.startsWith(open) && selected.endsWith(close)) {
      const inner = selected.slice(open.length, -close.length);
      replace(start, end, inner, start, start + inner.length);
    } else if (value.slice(0, start).endsWith(open) && value.slice(end).startsWith(close)) {
      replace(start - open.length, end + close.length, selected, start - open.length, end - open.length);
    } else {
      replace(start, end, open + selected + close, start + open.length, end + open.length);
    }
  };

  const openLink = () => {
    const { selectionStart: start, selectionEnd: end } = ref.current;
    setLink({ start, end, url: 'https://' });
  };

  const insertLink = (e) => {
    e.preventDefault();
    if (!isTextLink(link.url)) return;
    const open = `<a href="${link.url}">`;
    const inner = value.slice(link.start, link.end) || link.url;
    replace(link.start, link.end, `${open}${inner}</a>`, link.start + open.length, link.start + open.length + inner.length);
    setLink(null);
  };

  return (
    <div className="editor">
      <div className="toolbar">
        {TOOLS.map((tool) => (
          <button
            key={tool.tag}
            type="button"
            className="icon-btn"
            title={tool.title}
            aria-label={tool.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggle(tool.tag)}
          >
            <i className={`fa-solid ${tool.icon}`} />
          </button>
        ))}
        <button
          type="button"
          className="icon-btn"
          title="Ссылка"
          aria-label="Ссылка"
          onMouseDown={(e) => e.preventDefault()}
          onClick={openLink}
        >
          <i className="fa-solid fa-link" />
        </button>
      </div>
      <textarea
        ref={ref}
        rows={7}
        value={value}
        placeholder="Напишите текст вашего сообщения…"
        onChange={(e) => onChange(e.target.value)}
      />
      <div className={`counter${value.length > MAX_LENGTH ? ' over' : ''}`}>
        {value.length} / {MAX_LENGTH}
      </div>

      {link && (
        <Modal
          title="Добавление ссылки"
          onClose={() => setLink(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setLink(null)}>
                Отмена
              </button>
              <button type="submit" form="link-form" className="btn btn-primary" disabled={!isTextLink(link.url)}>
                Добавить
              </button>
            </>
          }
        >
          <form id="link-form" onSubmit={insertLink}>
            <label className="field">
              <span>URL-адрес</span>
              <input
                className="input"
                autoFocus
                value={link.url}
                onChange={(e) => setLink({ ...link, url: e.target.value.trim() })}
              />
            </label>
          </form>
        </Modal>
      )}
    </div>
  );
}
