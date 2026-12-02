import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import MessageMenu from './MessageMenu.jsx';
import MessageView from './MessageView.jsx';
import { useToast } from './ui.jsx';

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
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

  const showError = useCallback((message) => toast.show(message, 'error'), [toast.show]);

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
        <button type="button" className="btn" onClick={load} disabled={loading}>
          <i className={`fa-solid fa-rotate${loading ? ' fa-spin' : ''}`} />
          <span>Обновить</span>
        </button>
      </header>

      {error && <div className="card error-card">{error}</div>}

      {!error && (
        <div className={`layout${selected ? ' has-selection' : ''}`}>
          <MessageMenu items={items} selected={selected} onSelect={setSelected} />
          <MessageView code={selected} onBack={() => setSelected(null)} onError={showError} />
        </div>
      )}
      {toast.node}
    </div>
  );
}
