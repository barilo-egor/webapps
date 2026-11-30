import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import CurrencyCard from './CurrencyCard.jsx';
import History from './History.jsx';
import PoolVariables from './PoolVariables.jsx';
import { ErrorBanner, Loading, useToast } from './ui.jsx';

const TABS = [
  { key: 'settings', label: 'Настройки' },
  { key: 'history', label: 'История' },
];

function useResource(load) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const result = await load();
      setData(result);
      return result;
    } catch (e) {
      setError(e.message || 'Не удалось загрузить данные');
      return null;
    }
  }, [load]);

  return { data, error, reload };
}

export default function App() {
  const currencies = useResource(api.currencies);
  const variables = useResource(api.variables);
  const [balances, setBalances] = useState({});
  const [isAdmin, setAdmin] = useState(false);
  const [tab, setTab] = useState(TABS[0].key);
  const { show, node: toastNode } = useToast();

  const loadBalance = useCallback(async (cryptoCurrency) => {
    const update = (state) => setBalances((current) => ({ ...current, [cryptoCurrency]: state }));
    setBalances((current) => ({
      ...current,
      [cryptoCurrency]: { ...current[cryptoCurrency], loading: true, error: null },
    }));
    try {
      const { balance } = await api.balance(cryptoCurrency);
      setAdmin(true);
      update({ value: balance });
    } catch (e) {
      if (e.status === 403 || e.unauthorized) {
        setAdmin(false);
      } else if (e.status) {
        setAdmin(true);
      }
      update({ error: e.message });
    }
  }, []);

  const loadAll = useCallback(async () => {
    variables.reload();
    const list = await currencies.reload();
    if (!list) return;
    const enabled = list.filter((currency) => currency.enabled);
    const targets = enabled.length ? enabled : list.slice(0, 1);
    targets.forEach((currency) => loadBalance(currency.cryptoCurrency));
  }, [currencies.reload, variables.reload, loadBalance]);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
    loadAll();
  }, [loadAll]);

  return (
    <div className="app">
      <header className="header">
        <span className="header-icon">
          <i className="fa-solid fa-money-bill-transfer" />
        </span>
        <h1>Автовывод</h1>
        {tab === 'settings' && (
          <button type="button" className="icon-btn header-action" onClick={loadAll} aria-label="Обновить всё">
            <i className="fa-solid fa-rotate" />
          </button>
        )}
      </header>

      {isAdmin && (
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
      )}

      <div className="tab" hidden={tab !== 'settings'}>
        <section className="section">
          {currencies.error && <ErrorBanner message={currencies.error} onRetry={loadAll} />}
          {currencies.data ? (
            <div className="currencies">
              {currencies.data.map((currency) => (
                <CurrencyCard
                  key={currency.cryptoCurrency}
                  currency={currency}
                  balance={balances[currency.cryptoCurrency]}
                  isAdmin={isAdmin}
                  onReloadBalance={loadBalance}
                  onFeeSaved={currencies.reload}
                  showToast={show}
                />
              ))}
            </div>
          ) : (
            !currencies.error && <Loading />
          )}
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <h2>
                <i className="fa-solid fa-layer-group" />
                Автовывод пула BTC
              </h2>
              <div className="hint">Настройки общие для всех обменников</div>
            </div>
          </div>
          {variables.error && <ErrorBanner message={variables.error} onRetry={variables.reload} />}
          {variables.data ? (
            <PoolVariables variables={variables.data} onSaved={variables.reload} showToast={show} />
          ) : (
            !variables.error && <Loading />
          )}
        </section>
      </div>

      {isAdmin && (
        <div className="tab" hidden={tab !== 'history'}>
          <History active={tab === 'history'} showToast={show} />
        </div>
      )}

      {toastNode}
    </div>
  );
}
