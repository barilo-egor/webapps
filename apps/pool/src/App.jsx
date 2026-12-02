import { useCallback, useEffect, useState } from 'react';
import { api, plural } from './api.js';
import FeeRateModal from './FeeRateModal.jsx';
import ManualWithdrawalModal from './ManualWithdrawalModal.jsx';
import { ErrorBanner, FormModal, Loading, useToast } from './ui.jsx';

const dealsWord = (count) => plural(count, 'сделка', 'сделки', 'сделок');

export default function App() {
  const [pool, setPool] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const { show, node: toastNode } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPool(await api.pool());
    } catch (e) {
      setError(e.message || 'Не удалось загрузить пул');
    } finally {
      setLoading(false);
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

  const close = () => setModal(null);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      close();
      show(successMessage, 'success');
    } catch (e) {
      show(e.message, 'error');
    } finally {
      setBusy(false);
      load();
    }
  };

  const deals = pool?.deals ?? [];
  const isEmpty = deals.length === 0;

  return (
    <div className="app">
      <header className="header">
        <span className="header-icon">
          <i className="fa-solid fa-layer-group" />
        </span>
        <h1>Пул BTC</h1>
        <button type="button" className="icon-btn header-action" onClick={load} disabled={loading} aria-label="Обновить">
          <i className={`fa-solid fa-rotate ${loading ? 'fa-spin' : ''}`} />
        </button>
      </header>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {pool ? (
        <>
          <section className="card summary">
            <div className="summary-cell">
              <span className="label">Баланс кошелька</span>
              <span className="summary-value">
                {pool.balance} <small>BTC</small>
              </span>
            </div>
            <div className="summary-cell">
              <span className="label">Сделок в пуле</span>
              <span className="summary-value">{deals.length}</span>
            </div>
            <div className="summary-cell">
              <span className="label">Общая сумма</span>
              <span className="summary-value">
                {pool.totalAmount} <small>BTC</small>
              </span>
            </div>
            <div className="summary-cell fee">
              <div>
                <span className="label">Комиссия вывода</span>
                <span className="row-value">
                  {pool.feeRate === null || pool.feeRate === undefined ? 'Авто' : `${pool.feeRate} sat/vB`}
                </span>
              </div>
              <button type="button" className="btn btn-soft" onClick={() => setModal({ type: 'fee' })}>
                Изменить
              </button>
            </div>
          </section>

          <section className="actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isEmpty || busy}
              onClick={() => setModal({ type: 'auto' })}
            >
              <i className="fa-solid fa-bolt" />
              Автовывод
            </button>
            <button type="button" className="btn" disabled={isEmpty || busy} onClick={() => setModal({ type: 'manual' })}>
              <i className="fa-solid fa-hand" />
              Ручной вывод
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={isEmpty || busy}
              onClick={() => setModal({ type: 'clear' })}
            >
              <i className="fa-solid fa-trash" />
              Очистить пул
            </button>
          </section>

          {isEmpty ? (
            <div className="state-box">
              <i className="fa-solid fa-inbox" />
              <span>Сделки отсутствуют</span>
            </div>
          ) : (
            <ul className="deals">
              {deals.map((deal) => (
                <li key={deal.id} className="card deal">
                  <div className="deal-main">
                    <div className="deal-top">
                      <b>№ {deal.pid}</b>
                      <span className="badge neutral">{deal.bot}</span>
                    </div>
                    <div className="deal-address long">{deal.address}</div>
                  </div>
                  <div className="deal-side">
                    <span className="deal-amount">
                      {deal.amount} <small>BTC</small>
                    </span>
                    <button
                      type="button"
                      className="icon-btn danger"
                      disabled={busy}
                      onClick={() => setModal({ type: 'remove', deal })}
                      aria-label={`Удалить сделку ${deal.pid} из пула`}
                    >
                      <i className="fa-solid fa-circle-xmark" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        !error && <Loading />
      )}

      {modal?.type === 'fee' && (
        <FeeRateModal
          feeRate={pool?.feeRate}
          onClose={close}
          onSaved={() => {
            close();
            show('Комиссия BTC сохранена', 'success');
            load();
          }}
          showToast={show}
        />
      )}

      {modal?.type === 'remove' && (
        <FormModal
          title="Удаление сделки"
          onClose={close}
          onSubmit={() => run(() => api.removeDeal(modal.deal.id), `Сделка ${modal.deal.pid} удалена из пула`)}
          busy={busy}
          submitText="Удалить"
          danger
        >
          Вы уверены, что хотите удалить сделку <b>№ {modal.deal.pid}</b> из пула?
        </FormModal>
      )}

      {modal?.type === 'clear' && (
        <FormModal
          title="Очистка пула"
          onClose={close}
          onSubmit={() => run(() => api.clear(), 'Пул очищен')}
          busy={busy}
          submitText="Очистить"
          danger
        >
          Вы собираетесь удалить все <b>{deals.length}</b> {dealsWord(deals.length)} из BTC пула. Продолжить?
        </FormModal>
      )}

      {modal?.type === 'auto' && (
        <FormModal
          title="Автовывод"
          onClose={close}
          onSubmit={() => run(() => api.complete(true), 'Сделки успешно выведены')}
          busy={busy}
          submitText="Вывести"
        >
          Вы собираетесь подтвердить и вывести все <b>{deals.length}</b> {dealsWord(deals.length)} из пула на общую сумму{' '}
          <b>{pool.totalAmount} BTC</b>. Продолжить?
        </FormModal>
      )}

      {modal?.type === 'manual' && (
        <ManualWithdrawalModal
          deals={deals}
          totalAmount={pool.totalAmount}
          busy={busy}
          onClose={close}
          onSubmit={() => run(() => api.complete(false), 'Сделки успешно выведены')}
          showToast={show}
        />
      )}

      {toastNode}
    </div>
  );
}
