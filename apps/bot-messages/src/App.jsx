import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import MessageMenu from './MessageMenu.jsx';
import MessageView from './MessageView.jsx';
import { ConfirmModal, useToast } from './ui.jsx';

const NARROW = '(max-width: 860px)';

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [menuOpen, setMenuOpen] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(null);
  const toast = useToast();

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .list()
      .then((list) => setItems(Array.isArray(list) ? list : []))
      .catch((err) => setError(err.message || 'Не удалось загрузить сообщения'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const notify = useCallback((message, type) => toast.show(message, type), [toast.show]);

  const open = (code) => {
    setSelected(code);
    if (window.matchMedia(NARROW).matches) setMenuOpen(false);
  };

  const select = (code) => {
    if (code === selected) {
      if (window.matchMedia(NARROW).matches) setMenuOpen(false);
      return;
    }
    if (dirty) setPending(code);
    else open(code);
  };

  const saved = useCallback((code, custom) => {
    setItems((prev) => prev.map((item) => (item.name === code ? { ...item, custom } : item)));
  }, []);

  const toggleMenu = () => setMenuOpen((value) => !value);

  return (
    <div className="bm">
      <header className="header">
        <div className="header-title">
          <span className="icon">
            <i className="fa-regular fa-comment-dots" />
          </span>
          <div>
            <h1>Сообщения бота</h1>
            {items.length > 0 && <div className="subtitle">{items.length} сообщений</div>}
          </div>
        </div>
        <div className="header-actions">
          <button type="button" className="btn menu-toggle" onClick={toggleMenu} aria-expanded={menuOpen}>
            <i className={`fa-solid fa-${menuOpen ? 'xmark' : 'bars'}`} />
            <span>Меню</span>
          </button>
          <button type="button" className="btn" onClick={load} disabled={loading}>
            <i className={`fa-solid fa-rotate${loading ? ' fa-spin' : ''}`} />
            <span>Обновить</span>
          </button>
        </div>
      </header>

      {error && <div className="card error-card">{error}</div>}

      {!error && (
        <div className={`layout${menuOpen ? ' menu-open' : ''}${selected ? ' has-selection' : ''}`}>
          <MessageMenu items={items} selected={selected} onSelect={select} />
          <MessageView code={selected} onNotify={notify} onSaved={saved} onDirtyChange={setDirty} />
        </div>
      )}

      {pending && (
        <ConfirmModal
          title="Отбросить изменения?"
          text="В тексте есть несохранённые изменения. Если открыть другое сообщение, они пропадут."
          confirmText="Отбросить"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            open(pending);
            setPending(null);
          }}
        />
      )}
      {toast.node}
    </div>
  );
}
