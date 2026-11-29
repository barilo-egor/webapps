import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../../shared/request.js';

const PAGE_SIZE = 25;

function emptyFilter(fields) {
  return Object.fromEntries(fields.map((field) => [field.name, '']));
}

function FilterField({ field, value, context, onChange }) {
  if (field.options) {
    return (
      <select
        className="control"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={field.label}
      >
        <option value="">{field.label}</option>
        {field.options(context).map((option) => (
          <option key={option.name} value={option.name}>
            {option.description}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      className="control"
      inputMode="numeric"
      maxLength={18}
      placeholder={field.label}
      aria-label={field.label}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
    />
  );
}

export default function AuditList({ tab, context, reloadToken, onLoadingChange }) {
  const [draft, setDraft] = useState(() => emptyFilter(tab.filters));
  const [query, setQuery] = useState(() => ({ filter: emptyFilter(tab.filters), page: 0 }));
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    onLoadingChange(true);
    setError(null);
    try {
      const result = await request(tab.url, {
        params: { ...query.filter, page: query.page, size: PAGE_SIZE },
        withTotal: true,
      });
      if (id !== requestId.current) return;
      if (result.items.length === 0 && query.page > 0) {
        setQuery((current) => ({ ...current, page: current.page - 1 }));
        return;
      }
      setData(result);
    } catch (err) {
      if (id !== requestId.current) return;
      setData({ items: [], total: 0 });
      setError(err.message || 'Не удалось загрузить записи');
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        onLoadingChange(false);
      }
    }
  }, [tab.url, query, onLoadingChange]);

  useEffect(() => {
    load();
  }, [load, reloadToken]);

  const search = (filter) => {
    setData({ items: [], total: 0 });
    setQuery({ filter, page: 0 });
  };

  const submit = (e) => {
    e.preventDefault();
    search(draft);
  };

  const reset = () => {
    const filter = emptyFilter(tab.filters);
    setDraft(filter);
    search(filter);
  };

  const goTo = (page) => setQuery((current) => ({ ...current, page }));

  const filtered = Object.values(query.filter).some(Boolean);
  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const emptyText = filtered ? tab.notFound : 'Записи отсутствуют';

  return (
    <>
      {tab.filters.length > 0 && (
        <form className="card filters" onSubmit={submit}>
          {tab.filters.map((field) => (
            <FilterField
              key={field.name}
              field={field}
              value={draft[field.name]}
              context={context}
              onChange={(value) => setDraft((current) => ({ ...current, [field.name]: value }))}
            />
          ))}
          <button type="submit" className="btn btn-primary">
            <i className="fa-solid fa-magnifying-glass" />
            <span>Поиск</span>
          </button>
          {filtered && (
            <button type="button" className="btn" onClick={reset}>
              Сбросить
            </button>
          )}
        </form>
      )}

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button type="button" className="btn" onClick={load}>
            Повторить
          </button>
        </div>
      )}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {tab.columns.map((column) => (
                  <th key={column.title}>{column.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.pid}>
                  {tab.columns.map((column) => (
                    <td key={column.title} data-label={column.title}>
                      <div className="value">{column.render(row, context)}</div>
                    </td>
                  ))}
                </tr>
              ))}
              {data.items.length === 0 && !error && (
                <tr className="empty-row">
                  <td colSpan={tab.columns.length}>
                    <div className="state-box">
                      <i className={loading ? 'fa-solid fa-spinner fa-spin' : 'fa-regular fa-folder-open'} />
                      <span>{loading ? 'Загрузка…' : emptyText}</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {data.total > 0 && (
          <div className="pagination">
            <span className="mono">
              Всего: {data.total} · Страница {query.page + 1} из {totalPages}
            </span>
            <div className="pagination-controls">
              <button
                type="button"
                className="btn"
                disabled={query.page === 0 || loading}
                onClick={() => goTo(query.page - 1)}
              >
                <i className="fa-solid fa-chevron-left" />
                <span>Назад</span>
              </button>
              <button
                type="button"
                className="btn"
                disabled={query.page + 1 >= totalPages || loading}
                onClick={() => goTo(query.page + 1)}
              >
                <span>Вперёд</span>
                <i className="fa-solid fa-chevron-right" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
