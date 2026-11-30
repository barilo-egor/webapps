import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import HistoryFilters, { EMPTY_FILTER } from './HistoryFilters.jsx';
import { ErrorBanner, Loading } from './ui.jsx';

const PAGE_SIZE = 30;
const REFRESH_INTERVAL = 30000;
const ATTEMPTS = 4;

function buildBody(filter, page) {
  const body = { page, size: PAGE_SIZE };
  if (filter.dealId) body.dealId = Number(filter.dealId);
  if (filter.chatId) body.initiatorChatId = Number(filter.chatId);
  if (filter.bot.trim()) body.bot = filter.bot.trim();
  if (filter.hash.trim()) body.hash = filter.hash.trim();
  const from = filter.isRange ? filter.dateFrom : filter.date;
  const to = filter.isRange ? filter.dateTo : filter.date;
  if (from) body.createdAtFrom = `${from}T00:00:00.000Z`;
  if (to) body.createdAtTo = `${to}T23:59:59.999Z`;
  return body;
}

async function fetchPage({ filter, page }) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await api.history(buildBody(filter, page));
    } catch (e) {
      if (e.unauthorized || attempt >= ATTEMPTS) throw e;
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
}

export default function History({ active, showToast }) {
  const [query, setQuery] = useState({ filter: EMPTY_FILTER, page: 0 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const isBusy = useRef(false);

  const load = useCallback(
    async (silent = false) => {
      const current = ++sequence.current;
      if (!silent) {
        isBusy.current = true;
        setBusy(true);
        setError(null);
      }
      try {
        const data = await fetchPage(query);
        if (current !== sequence.current) return;
        setResult(data);
        setError(null);
      } catch (e) {
        if (current === sequence.current && !silent) {
          setError(e.unauthorized ? e.message : 'Не удалось получить историю выводов');
        }
      } finally {
        if (current === sequence.current) {
          isBusy.current = false;
          setBusy(false);
        }
      }
    },
    [query],
  );

  useEffect(() => {
    if (!active) return undefined;
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden && !isBusy.current) load(true);
    }, REFRESH_INTERVAL);
    return () => window.clearInterval(timer);
  }, [active, load]);

  const copy = async (hash) => {
    try {
      await navigator.clipboard.writeText(hash);
      showToast('Hash скопирован', 'success');
    } catch {
      showToast('Не удалось скопировать hash', 'error');
    }
  };

  const pageCount = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;
  const goTo = (page) => setQuery((current) => ({ ...current, page }));

  return (
    <div className="section">
      <HistoryFilters onSearch={(filter) => setQuery({ filter, page: 0 })} busy={busy} />

      <div className="list-head">
        <span className="hint">{result && !error ? `Всего записей: ${result.total}` : ''}</span>
        <button type="button" className="btn" onClick={() => load()} disabled={busy}>
          <i className={`fa-solid fa-rotate ${busy ? 'fa-spin' : ''}`} />
          Обновить
        </button>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={() => load()} />
      ) : !result ? (
        <Loading />
      ) : result.items.length === 0 ? (
        <div className="card state-box">
          <i className="fa-solid fa-inbox" />
          <span>Записей не найдено</span>
        </div>
      ) : (
        <div className={`card ${busy ? 'loading' : ''}`}>
          <table className="history">
            <thead>
              <tr>
                <th>Сделка</th>
                <th>Дата и время</th>
                <th>Бот</th>
                <th>Hash транзакции</th>
                <th>Chat ID</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((item) => (
                <tr key={`${item.bot}|${item.dealId}|${item.hash}`}>
                  <td data-label="Сделка">{item.dealId}</td>
                  <td data-label="Дата и время">{item.createdAt}</td>
                  <td data-label="Бот">{item.bot || '—'}</td>
                  <td data-label="Hash">
                    {item.hash ? (
                      <button type="button" className="hash" onClick={() => copy(item.hash)} title={item.hash}>
                        <span>{item.hash}</span>
                        <i className="fa-regular fa-copy" />
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td data-label="Chat ID">{item.initiatorChatId ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && !error && pageCount > 1 && (
        <div className="pagination">
          <button type="button" className="btn btn-square" onClick={() => goTo(0)} disabled={busy || query.page === 0} aria-label="Первая страница">
            <i className="fa-solid fa-angles-left" />
          </button>
          <button type="button" className="btn btn-square" onClick={() => goTo(query.page - 1)} disabled={busy || query.page === 0} aria-label="Назад">
            <i className="fa-solid fa-chevron-left" />
          </button>
          <span className="page-current">
            {query.page + 1} / {pageCount}
          </span>
          <button type="button" className="btn btn-square" onClick={() => goTo(query.page + 1)} disabled={busy || query.page >= pageCount - 1} aria-label="Вперёд">
            <i className="fa-solid fa-chevron-right" />
          </button>
          <button type="button" className="btn btn-square" onClick={() => goTo(pageCount - 1)} disabled={busy || query.page >= pageCount - 1} aria-label="Последняя страница">
            <i className="fa-solid fa-angles-right" />
          </button>
        </div>
      )}
    </div>
  );
}
