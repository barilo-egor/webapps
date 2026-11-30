import { useState } from 'react';
import FeeRateModal from './FeeRateModal.jsx';
import WalletModal from './WalletModal.jsx';

const CURRENCIES = {
  BITCOIN: { name: 'Bitcoin', code: 'BTC', icon: 'fa-brands fa-bitcoin' },
  LITECOIN: { name: 'Litecoin', code: 'LTC', icon: 'fa-solid fa-litecoin-sign' },
};

export default function CurrencyCard({ currency, balance, isAdmin, onReloadBalance, onFeeSaved, showToast }) {
  const [modal, setModal] = useState(null);
  const { cryptoCurrency, enabled, feeRate } = currency;
  const meta = CURRENCIES[cryptoCurrency] || { name: cryptoCurrency, code: cryptoCurrency, icon: 'fa-solid fa-coins' };
  const close = () => setModal(null);

  return (
    <article className={`card currency ${cryptoCurrency.toLowerCase()}`}>
      <div className="currency-head">
        <span className="coin">
          <i className={meta.icon} />
        </span>
        <h2>{meta.name}</h2>
        <span className={`badge ${enabled ? 'green' : 'red'}`}>{enabled ? 'Включён' : 'Выключен'}</span>
      </div>

      {isAdmin && (
        <div className="balance">
          <div className="balance-text">
            <span className="label">Баланс</span>
            {!enabled ? (
              <span className="hint">Автовывод выключен в сервисе</span>
            ) : balance?.error ? (
              <span className="field-error">{balance.error}</span>
            ) : (
              <span className="balance-value">
                {balance?.value ?? '—'} <small>{meta.code}</small>
              </span>
            )}
          </div>
          {enabled && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => onReloadBalance(cryptoCurrency)}
              disabled={balance?.loading}
              aria-label={`Обновить баланс ${meta.code}`}
            >
              <i className={`fa-solid fa-rotate ${balance?.loading ? 'fa-spin' : ''}`} />
            </button>
          )}
        </div>
      )}

      <div className="row">
        <div>
          <span className="label">Комиссия вывода</span>
          <span className="row-value">{feeRate === null || feeRate === undefined ? 'Авто' : `${feeRate} sat/vB`}</span>
        </div>
        <button type="button" className="btn btn-soft" onClick={() => setModal('fee')}>
          Изменить
        </button>
      </div>

      {isAdmin && (
        <div className="currency-foot">
          <button type="button" className="btn btn-block-slim" onClick={() => setModal('wallet')}>
            <i className="fa-solid fa-wallet" />
            Заменить кошелёк
          </button>
        </div>
      )}

      {modal === 'fee' && (
        <FeeRateModal
          currency={currency}
          code={meta.code}
          onClose={close}
          onSaved={() => {
            close();
            showToast(`Комиссия ${meta.code} сохранена`, 'success');
            onFeeSaved();
          }}
          showToast={showToast}
        />
      )}

      {modal === 'wallet' && (
        <WalletModal
          cryptoCurrency={cryptoCurrency}
          code={meta.code}
          onClose={close}
          onReplaced={() => {
            close();
            showToast(`Кошелёк ${meta.code} заменён`, 'success');
            if (enabled) onReloadBalance(cryptoCurrency);
          }}
          showToast={showToast}
        />
      )}
    </article>
  );
}
