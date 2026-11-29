import { useCallback, useEffect, useMemo, useState } from 'react';
import { request } from '../../shared/request.js';
import UserProfile from '../../shared/UserProfile.jsx';
import AuditList from './AuditList.jsx';
import { TABS } from './tabs.jsx';

function toMap(entries) {
  return new Map((entries || []).map((entry) => [entry.name, entry]));
}

export default function App() {
  const [tabKey, setTabKey] = useState(TABS[0].key);
  const [dictionary, setDictionary] = useState(null);
  const [dictionaryError, setDictionaryError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loading, setLoading] = useState(false);
  const [profileChatId, setProfileChatId] = useState(null);

  const tab = TABS.find((t) => t.key === tabKey);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
  }, []);

  const loadDictionary = useCallback(async () => {
    setDictionaryError(null);
    try {
      setDictionary(await request('/api/dictionary'));
    } catch (err) {
      setDictionaryError(err.message || 'Не удалось загрузить справочники');
    }
  }, []);

  useEffect(() => {
    loadDictionary();
  }, [loadDictionary]);

  const context = useMemo(() => ({
    balanceTypes: toMap(dictionary?.BalanceAuditType),
    roles: toMap(dictionary?.UserRole),
    openProfile: setProfileChatId,
  }), [dictionary]);

  const reload = () => setReloadToken((token) => token + 1);

  return (
    <>
      <div className="audits">
        <header className="header">
          <div className="header-title">
            <span className="icon">
              <i className="fa-solid fa-clipboard-list" />
            </span>
            <h1>Аудиты</h1>
          </div>
          <button type="button" className="btn" onClick={reload} disabled={!dictionary || loading}>
            <i className={`fa-solid fa-rotate${loading ? ' fa-spin' : ''}`} />
            <span>Обновить</span>
          </button>
        </header>

        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`tab-btn${t.key === tabKey ? ' active' : ''}`}
              onClick={() => setTabKey(t.key)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {dictionaryError ? (
          <div className="error-banner">
            <span>{dictionaryError}</span>
            <button type="button" className="btn" onClick={loadDictionary}>
              Повторить
            </button>
          </div>
        ) : !dictionary ? (
          <div className="card state-box">
            <i className="fa-solid fa-spinner fa-spin" />
            <span>Загрузка…</span>
          </div>
        ) : (
          <AuditList
            key={tab.key}
            tab={tab}
            context={context}
            reloadToken={reloadToken}
            onLoadingChange={setLoading}
          />
        )}
      </div>

      {profileChatId != null && (
        <UserProfile chatId={profileChatId} onClose={() => setProfileChatId(null)} onUpdated={reload} />
      )}
    </>
  );
}
