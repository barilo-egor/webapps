import { useEffect, useState } from 'react';
import { api } from './api.js';
import { AssignDialog, IgnoreDialog, UnassignDialog } from './Dialogs.jsx';
import { groupName, typeLabel } from './format.js';
import GroupTable from './GroupTable.jsx';
import { useToast } from './ui.jsx';

const TABS = [
  {
    key: 'groups',
    label: 'Группы',
    tables: [
      { filter: 'ASSIGNED', title: 'Привязанные', emptyText: 'Привязанных групп нет' },
      { filter: 'FREE', title: 'Непривязанные', emptyText: 'Непривязанных групп нет' },
    ],
  },
  {
    key: 'ignored',
    label: 'Игнор',
    tables: [{ filter: 'IGNORED', title: 'Игнорируемые', emptyText: 'В игноре нет групп' }],
  },
];

export default function App() {
  const [tabKey, setTabKey] = useState(TABS[0].key);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const tab = TABS.find((item) => item.key === tabKey);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
  }, []);

  const reload = () => setReloadToken((token) => token + 1);

  const run = async (operation, message) => {
    setBusy(true);
    try {
      await operation();
      toast.show(message, 'success');
      setDialog(null);
    } catch (err) {
      toast.show(err.message || 'Не удалось выполнить действие', 'error');
    } finally {
      setBusy(false);
      reload();
    }
  };

  const actions = {
    assign: (group) => setDialog({ kind: 'assign', group }),
    unassign: (group) => setDialog({ kind: 'unassign', group }),
    ignore: (groups) => setDialog({ kind: 'ignore', groups }),
    restore: (group) => run(() => api.restore(group.pid), `«${groupName(group)}» возвращена из игнора`),
  };

  const closeDialog = () => setDialog(null);

  const submit = (e) => {
    e.preventDefault();
    setSearch(draft.trim());
    reload();
  };

  const reset = () => {
    setDraft('');
    setSearch('');
  };

  return (
    <div className="groups">
      <header className="header">
        <div className="header-title">
          <span className="icon">
            <i className="fa-solid fa-user-group" />
          </span>
          <h1>Группы</h1>
        </div>
        <button type="button" className="btn" onClick={reload}>
          <i className="fa-solid fa-rotate" />
          <span>Обновить</span>
        </button>
      </header>

      <nav className="tabs">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`tab-btn${item.key === tabKey ? ' active' : ''}`}
            onClick={() => setTabKey(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <form className="card filters" onSubmit={submit}>
        <input
          className="control"
          placeholder="Название или chat ID"
          aria-label="Название или chat ID"
          maxLength={255}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          <i className="fa-solid fa-magnifying-glass" />
          <span>Поиск</span>
        </button>
        {search && (
          <button type="button" className="btn" onClick={reset}>
            Сбросить
          </button>
        )}
      </form>

      {tab.tables.map((table) => (
        <GroupTable
          key={table.filter}
          {...table}
          search={search}
          reloadToken={reloadToken}
          busy={busy}
          actions={actions}
        />
      ))}

      {dialog?.kind === 'assign' && (
        <AssignDialog
          group={dialog.group}
          busy={busy}
          onClose={closeDialog}
          onSubmit={(type) =>
            run(() => api.assign(type, dialog.group.pid), `Назначено: ${typeLabel(type)}`)
          }
        />
      )}
      {dialog?.kind === 'unassign' && (
        <UnassignDialog
          group={dialog.group}
          busy={busy}
          onClose={closeDialog}
          onSubmit={() => run(() => api.unassign(dialog.group.type), 'Назначение снято')}
        />
      )}
      {dialog?.kind === 'ignore' && (
        <IgnoreDialog
          groups={dialog.groups}
          busy={busy}
          onClose={closeDialog}
          onSubmit={() =>
            run(() => api.ignore(dialog.groups.map((group) => group.pid)), 'Добавлено в игнор')
          }
        />
      )}
      {toast.node}
    </div>
  );
}
