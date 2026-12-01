import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { ASSIGNABLE_TYPES, formatDateTime, groupName, typeLabel } from './format.js';

const PAGE_SIZE = 25;

const NAME_COLUMN = {
  title: 'Группа',
  className: 'c-name',
  render: (group) => (
    <span className="group-name">
      <span className="long">{groupName(group)}</span>
      {!group.canSendMessages && <span className="badge badge-warning">Бот не может писать</span>}
    </span>
  ),
};

const TYPE_COLUMN = {
  title: 'Назначение',
  render: (group) => <span className="badge">{typeLabel(group.type)}</span>,
};

const CHAT_ID_COLUMN = {
  title: 'Chat ID',
  render: (group) => <span className="mono nowrap">{group.chatId}</span>,
};

const DATE_COLUMN = {
  title: 'Добавлен',
  render: (group) => <span className="mono nowrap">{formatDateTime(group.registerDateTime)}</span>,
};

function RowActions({ filter, group, busy, actions }) {
  if (filter === 'IGNORED') {
    return (
      <button type="button" className="btn" disabled={busy} onClick={() => actions.restore(group)}>
        <i className="fa-solid fa-rotate-left" />
        <span>Вернуть</span>
      </button>
    );
  }
  if (filter === 'FREE') {
    return (
      <>
        <button type="button" className="btn" disabled={busy} onClick={() => actions.assign(group)}>
          <i className="fa-solid fa-thumbtack" />
          <span>Назначить</span>
        </button>
        <button type="button" className="btn" disabled={busy} onClick={() => actions.ignore([group])}>
          <i className="fa-solid fa-eye-slash" />
          <span>В игнор</span>
        </button>
      </>
    );
  }
  if (ASSIGNABLE_TYPES.includes(group.type)) {
    return (
      <button type="button" className="btn" disabled={busy} onClick={() => actions.unassign(group)}>
        <i className="fa-solid fa-link-slash" />
        <span>Снять</span>
      </button>
    );
  }
  return <span className="dim">Настраивается в «Мерчантах»</span>;
}

export default function GroupTable({ title, filter, search, emptyText, reloadToken, busy, actions }) {
  const [query, setQuery] = useState({ search, page: 0 });
  const [data, setData] = useState({ items: [], total: 0 });
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  if (query.search !== search) {
    setQuery({ search, page: 0 });
    setData({ items: [], total: 0 });
    setSelected([]);
  }

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setSelected([]);
    try {
      const result = await api.page({ filter, search: query.search, page: query.page, size: PAGE_SIZE });
      if (id !== requestId.current) return;
      if (result.items.length === 0 && query.page > 0) {
        setQuery((current) => ({ ...current, page: current.page - 1 }));
        return;
      }
      setData(result);
    } catch (err) {
      if (id !== requestId.current) return;
      setData({ items: [], total: 0 });
      setError(err.message || 'Не удалось загрузить группы');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [filter, query]);

  useEffect(() => {
    load();
  }, [load, reloadToken]);

  const selectable = filter === 'FREE';
  const columns = [NAME_COLUMN, ...(filter === 'ASSIGNED' ? [TYPE_COLUMN] : []), CHAT_ID_COLUMN, DATE_COLUMN];
  const span = columns.length + (selectable ? 2 : 1);
  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const goTo = (page) => setQuery((current) => ({ ...current, page }));
  const chosen = data.items.filter((group) => selected.includes(group.pid));
  const allChosen = data.items.length > 0 && chosen.length === data.items.length;

  const toggle = (pid) => setSelected((current) =>
    current.includes(pid) ? current.filter((item) => item !== pid) : [...current, pid]);
  const toggleAll = () => setSelected(allChosen ? [] : data.items.map((group) => group.pid));

  return (
    <section className="section">
      <div className="section-head">
        <h2>
          {title}
          {!error && !loading && <span className="count mono">{data.total}</span>}
        </h2>
        {chosen.length > 0 && (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => actions.ignore(chosen)}>
            <i className="fa-solid fa-eye-slash" />
            <span>В игнор выбранные: {chosen.length}</span>
          </button>
        )}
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
        <table>
          <thead>
            <tr>
              {selectable && (
                <th className="c-check">
                  <input type="checkbox" checked={allChosen} onChange={toggleAll} aria-label="Выбрать все" />
                </th>
              )}
              {columns.map((column) => (
                <th key={column.title} className={column.className}>
                  {column.title}
                </th>
              ))}
              <th className="c-actions" />
            </tr>
          </thead>
          <tbody>
            {data.items.map((group) => (
              <tr key={group.pid}>
                {selectable && (
                  <td className="c-check" data-label="Выбрать">
                    <input
                      type="checkbox"
                      checked={selected.includes(group.pid)}
                      onChange={() => toggle(group.pid)}
                      aria-label={`Выбрать «${groupName(group)}»`}
                    />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.title} data-label={column.title}>
                    <div className="value">{column.render(group)}</div>
                  </td>
                ))}
                <td className="c-actions">
                  <div className="row-actions">
                    <RowActions filter={filter} group={group} busy={busy} actions={actions} />
                  </div>
                </td>
              </tr>
            ))}
            {data.items.length === 0 && !error && (
              <tr className="empty-row">
                <td colSpan={span}>
                  <div className="state-box">
                    <i className={loading ? 'fa-solid fa-spinner fa-spin' : 'fa-regular fa-folder-open'} />
                    <span>{loading ? 'Загрузка…' : query.search ? 'Группы не найдены' : emptyText}</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {data.total > PAGE_SIZE && (
          <div className="pagination">
            <span className="mono">
              Страница {query.page + 1} из {totalPages}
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
    </section>
  );
}
