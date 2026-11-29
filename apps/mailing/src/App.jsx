import { useCallback, useEffect, useMemo, useState } from 'react';
import { request } from '../../shared/request.js';
import CreateForm from './CreateForm.jsx';
import Journal from './Journal.jsx';
import { useToast } from './ui.jsx';

const TABS = [
  { key: 'create', label: 'Создание' },
  { key: 'journal', label: 'Журнал' },
];

export default function App() {
  const [tab, setTab] = useState(TABS[0].key);
  const [dictionary, setDictionary] = useState(null);
  const [error, setError] = useState(null);
  const { show, node: toastNode } = useToast();

  const load = useCallback(async () => {
    setError(null);
    try {
      setDictionary(await request('/api/dictionary'));
    } catch (e) {
      setError(e.message || 'Не удалось загрузить справочники');
    }
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
    load();
  }, [load]);

  const statuses = useMemo(
    () => new Map((dictionary?.MailingMessageStatus || []).map((item) => [item.name, item.description])),
    [dictionary],
  );

  return (
    <div className="app">
      <header className="header">
        <span className="header-icon">
          <i className="fa-solid fa-paper-plane" />
        </span>
        <h1>Рассылка</h1>
      </header>

      <nav className="tabs">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={item.key === tab ? 'active' : ''}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {error ? (
        <div className="error-banner">
          <span>{error}</span>
          <button type="button" className="btn" onClick={load}>
            Повторить
          </button>
        </div>
      ) : !dictionary ? (
        <div className="state-box">
          <i className="fa-solid fa-spinner fa-spin" />
          <span>Загрузка…</span>
        </div>
      ) : (
        <>
          <div hidden={tab !== 'create'}>
            <CreateForm buttonTypes={dictionary.MailingMessageButtonType || []} showToast={show} />
          </div>
          {tab === 'journal' && <Journal statuses={statuses} showToast={show} />}
        </>
      )}

      {toastNode}
    </div>
  );
}
