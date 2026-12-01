import React, { useEffect, useState } from 'react';
import App from './App.jsx';
import MerchantHistory from './history/MerchantHistory.jsx';

const TABS = [
  { id: 'merchants', title: 'Мерчанты', icon: 'fa-solid fa-store' },
  { id: 'history', title: 'История', icon: 'fa-solid fa-clock-rotate-left' },
];

const loadRole = async () => {
  const chatId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
  if (chatId == null) return null;
  const res = await fetch('/api/users/role/' + encodeURIComponent(chatId), {
    headers: { 'X-TG-Init-Data': window.Telegram?.WebApp?.initData || '' },
  });
  if (!res.ok) throw new Error('role ' + res.status);
  return res.json();
};

export default function Root() {
  const [role, setRole] = useState(undefined);
  const [tab, setTab] = useState('merchants');

  useEffect(() => {
    loadRole().then(setRole).catch(() => setRole(null));
  }, []);

  if (role === undefined) return null;

  if (role !== 'ADMIN') {
    return <MerchantHistory />;
  }

  return (
    <div className="shell">
      <nav className="shell-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`shell-tab${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <i className={t.icon} aria-hidden="true" />
            {t.title}
          </button>
        ))}
      </nav>
      <div className="shell-body" hidden={tab !== 'merchants'}>
        <App />
      </div>
      <div className="shell-body" hidden={tab !== 'history'}>
        <MerchantHistory />
      </div>
    </div>
  );
}
