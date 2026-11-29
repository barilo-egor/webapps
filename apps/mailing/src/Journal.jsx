import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../../shared/request.js';
import { API, formatDateTime, receiversTitle } from './format.js';
import { plainText } from './markup.js';
import Preview from './Preview.jsx';
import { Modal } from './ui.jsx';

const PAGE_SIZE = 15;

const PREVIEW_LENGTH = 80;

const COLUMNS = [
  { sort: 'status', title: 'Статус' },
  { sort: 'publishDate', title: 'Дата и время' },
  { sort: 'receiveCondition', title: 'Получатели' },
  { sort: 'text', title: 'Сообщение' },
];

const STATUS_STYLE = {
  PENDING: { color: 'blue', icon: 'fa-clock' },
  DAILY: { color: 'purple', icon: 'fa-repeat' },
  SENT: { color: 'green', icon: 'fa-circle-check' },
  FAILED: { color: 'red', icon: 'fa-circle-exclamation' },
};

function shorten(text) {
  const plain = plainText(text);
  return plain.length > PREVIEW_LENGTH ? `${plain.slice(0, PREVIEW_LENGTH)}…` : plain;
}

function pageNumbers(current, total) {
  const pages = [...new Set([0, current - 1, current, current + 1, total - 1])]
    .filter((page) => page >= 0 && page < total)
    .sort((a, b) => a - b);
  return pages.flatMap((page, index) => (index > 0 && page - pages[index - 1] > 1 ? [`gap${page}`, page] : [page]));
}

function ViewDialog({ mailing, onClose }) {
  const [imageUrl, setImageUrl] = useState(null);
  const [imageError, setImageError] = useState(null);

  useEffect(() => {
    if (!mailing.hasImage) return undefined;
    let url = null;
    let alive = true;
    request(`${API}/${mailing.pid}/image`, { raw: true })
      .then((response) => response.blob())
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setImageUrl(url);
      })
      .catch(() => {
        if (alive) setImageError('Не удалось загрузить картинку');
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [mailing]);

  return (
    <Modal
      title="Просмотр сообщения"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-soft" onClick={onClose}>
          Закрыть
        </button>
      }
    >
      {mailing.hasImage && !imageUrl && (
        <div className={imageError ? 'field-error' : 'hint'}>{imageError || 'Загрузка картинки…'}</div>
      )}
      <Preview text={mailing.text} imageUrl={imageUrl} buttons={mailing.buttons} />
    </Modal>
  );
}

export default function Journal({ statuses, showToast }) {
  const [query, setQuery] = useState({ page: 0, sort: 'publishDate', direction: 'DESC' });
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewed, setViewed] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await request(API, { params: { ...query, size: PAGE_SIZE }, withTotal: true });
      if (id !== requestId.current) return;
      if (result.items.length === 0 && query.page > 0) {
        setQuery((current) => ({ ...current, page: current.page - 1 }));
        return;
      }
      setData(result);
    } catch (e) {
      if (id !== requestId.current) return;
      setData({ items: [], total: 0 });
      setError(e.message || 'Не удалось загрузить журнал');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const sortBy = (sort) =>
    setQuery((current) => ({
      page: 0,
      sort,
      direction: current.sort === sort && current.direction === 'ASC' ? 'DESC' : 'ASC',
    }));

  const goTo = (page) => setQuery((current) => ({ ...current, page }));

  const remove = async (pid) => {
    setDeleting(pid);
    try {
      await request(`${API}/${pid}`, { method: 'DELETE' });
    } catch (e) {
      showToast(e.message || 'Не удалось удалить рассылку', 'error');
    } finally {
      setDeleting(null);
      load();
    }
  };

  const sortIcon = (sort) => {
    if (query.sort !== sort) return 'fa-sort';
    return query.direction === 'ASC' ? 'fa-arrow-up' : 'fa-arrow-down';
  };

  const totalPages = Math.ceil(data.total / PAGE_SIZE);
  const first = query.page * PAGE_SIZE + 1;

  return (
    <div className="journal">
      <div className="journal-head">
        <div>
          <h2>Журнал рассылок</h2>
          <div className="hint">История запланированных и отправленных сообщений</div>
        </div>
        <button type="button" className="btn" onClick={load} disabled={loading}>
          <i className={`fa-solid fa-rotate${loading ? ' fa-spin' : ''}`} />
          Обновить
        </button>
      </div>

      <div className="sort-chips">
        {COLUMNS.map((column) => (
          <button
            key={column.sort}
            type="button"
            className={`chip${query.sort === column.sort ? ' active' : ''}`}
            onClick={() => sortBy(column.sort)}
          >
            {column.title}
            <i className={`fa-solid ${sortIcon(column.sort)}`} />
          </button>
        ))}
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button type="button" className="btn" onClick={load}>
            Повторить
          </button>
        </div>
      )}

      <div className="card">
        <table className="responsive">
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column.sort}>
                  <button type="button" className="th-btn" onClick={() => sortBy(column.sort)}>
                    {column.title}
                    <i className={`fa-solid ${sortIcon(column.sort)}`} />
                  </button>
                </th>
              ))}
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((mailing) => {
              const style = STATUS_STYLE[mailing.status] || STATUS_STYLE.PENDING;
              return (
                <tr key={mailing.pid}>
                  <td data-label="Статус">
                    <div className="value">
                      <span className={`badge ${style.color}`}>
                        <i className={`fa-solid ${style.icon}`} />
                        {statuses.get(mailing.status) || mailing.status}
                      </span>
                    </div>
                  </td>
                  <td data-label="Дата и время">
                    <div className="value nowrap">{formatDateTime(mailing.publishDate)}</div>
                  </td>
                  <td data-label="Получатели">
                    <div className="value">{receiversTitle(mailing)}</div>
                  </td>
                  <td data-label="Сообщение">
                    <div className="value long">{shorten(mailing.text)}</div>
                  </td>
                  <td data-label="Действия">
                    <div className="value row-actions">
                      <button
                        type="button"
                        className="icon-btn view"
                        aria-label="Просмотр"
                        title="Просмотр"
                        onClick={() => setViewed(mailing)}
                      >
                        <i className="fa-regular fa-eye" />
                      </button>
                      {mailing.status !== 'SENT' && (
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label="Удалить"
                          title="Удалить"
                          disabled={deleting === mailing.pid}
                          onClick={() => remove(mailing.pid)}
                        >
                          <i className="fa-regular fa-trash-can" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {data.items.length === 0 && !error && (
              <tr className="empty-row">
                <td colSpan={COLUMNS.length + 1}>
                  <div className="state-box">
                    <i className={loading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-inbox'} />
                    <strong>{loading ? 'Загрузка…' : 'Журнал пуст'}</strong>
                    {!loading && <span>Создайте первую рассылку во вкладке «Создание»</span>}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data.total > 0 && (
        <div className="pagination">
          <span className="hint">
            Показано {first}–{first + data.items.length - 1} из {data.total} записей
          </span>
          <div className="pages">
            <button type="button" className="btn" disabled={query.page === 0} onClick={() => goTo(query.page - 1)}>
              Назад
            </button>
            {pageNumbers(query.page, totalPages).map((page) =>
              typeof page === 'string' ? (
                <span key={page} className="hint">
                  …
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  className={`btn page${page === query.page ? ' btn-primary' : ''}`}
                  onClick={() => goTo(page)}
                >
                  {page + 1}
                </button>
              ),
            )}
            <button
              type="button"
              className="btn"
              disabled={query.page + 1 >= totalPages}
              onClick={() => goTo(query.page + 1)}
            >
              Вперед
            </button>
          </div>
        </div>
      )}

      {viewed && <ViewDialog mailing={viewed} onClose={() => setViewed(null)} />}
    </div>
  );
}
