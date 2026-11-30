import { useState } from 'react';

export const EMPTY_FILTER = {
  isRange: false,
  date: '',
  dateFrom: '',
  dateTo: '',
  dealId: '',
  bot: '',
  hash: '',
  chatId: '',
};

const digits = (value) => value.replace(/\D/g, '').slice(0, 15);

export default function HistoryFilters({ onSearch, busy }) {
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_FILTER);
  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));

  const text = (key, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input
        className="input"
        value={draft[key]}
        onChange={(e) => set({ [key]: props.inputMode === 'numeric' ? digits(e.target.value) : e.target.value })}
        {...props}
      />
    </label>
  );

  const date = (key, label) => (
    <label className="field">
      <span>{label}</span>
      <input className="input" type="date" value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="card">
      <button type="button" className="filters-toggle" onClick={() => setOpen((value) => !value)} aria-expanded={isOpen}>
        <i className="fa-solid fa-sliders" />
        <span>Фильтры</span>
        <i className={`fa-solid fa-chevron-${isOpen ? 'up' : 'down'}`} />
      </button>
      <form
        className="filters"
        hidden={!isOpen}
        onSubmit={(e) => {
          e.preventDefault();
          onSearch(draft);
        }}
      >
        <div className="switch">
          <button type="button" className={draft.isRange ? '' : 'active'} onClick={() => set({ isRange: false })}>
            Равна
          </button>
          <button type="button" className={draft.isRange ? 'active' : ''} onClick={() => set({ isRange: true })}>
            Диапазон
          </button>
        </div>
        <div className="filter-grid">
          {draft.isRange ? (
            <>
              {date('dateFrom', 'С даты')}
              {date('dateTo', 'По дату')}
            </>
          ) : (
            date('date', 'Дата')
          )}
          {text('dealId', 'Номер сделки', { inputMode: 'numeric' })}
          {text('bot', 'Бот', { autoCapitalize: 'none' })}
          {text('hash', 'Hash транзакции', { autoCapitalize: 'none', spellCheck: false })}
          {text('chatId', 'Chat ID', { inputMode: 'numeric' })}
        </div>
        <div className="filter-actions">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              setDraft(EMPTY_FILTER);
              onSearch(EMPTY_FILTER);
            }}
          >
            Сбросить
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <i className="fa-solid fa-magnifying-glass" />
            Найти
          </button>
        </div>
      </form>
    </div>
  );
}
