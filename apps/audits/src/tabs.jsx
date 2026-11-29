const dash = <span className="dim">—</span>;

function dateTime(value) {
  if (!value) return dash;
  const [date, time] = value.split('T');
  const [year, month, day] = date.split('-');
  return <span className="mono nowrap">{`${day}.${month}.${year} ${time.slice(0, 5)}`}</span>;
}

function number(value) {
  return value == null ? dash : <span className="mono nowrap">{value.toLocaleString('ru-RU')}</span>;
}

function text(value) {
  return value == null || value === '' ? dash : <span className="long">{value}</span>;
}

function user(chatId, username, context) {
  if (chatId == null) return dash;
  return (
    <button type="button" className="user" onClick={() => context.openProfile(chatId)}>
      <span className="mono">{chatId}</span>
      {username && <span className="username">@{username}</span>}
    </button>
  );
}

function role(name, context) {
  return name ? context.roles.get(name)?.description || name : dash;
}

function balanceType(row, context) {
  return context.balanceTypes.get(row.type)?.description || text(row.type);
}

function balanceAmount(row, context) {
  if (row.amount == null) return dash;
  const sign = context.balanceTypes.get(row.type)?.sign || 0;
  if (sign === 0) return number(row.amount);
  const value = Math.abs(row.amount).toLocaleString('ru-RU');
  return (
    <span className={`mono nowrap ${sign > 0 ? 'plus' : 'minus'}`}>
      {sign > 0 ? '+' : '−'}
      {value}
    </span>
  );
}

function dealNumber(row) {
  if (row.dealPid == null) return dash;
  return (
    <span className="mono nowrap">
      {row.dealPid}
      {row.createId != null && <span className="dim"> ({row.createId})</span>}
    </span>
  );
}

export const TABS = [
  {
    key: 'balance',
    label: 'Реферальные балансы',
    url: '/api/audits/balance',
    notFound: 'Ничего не найдено',
    filters: [
      { name: 'chatId', label: 'Chat ID' },
      { name: 'initiatorChatId', label: 'Chat ID инициатора' },
      { name: 'type', label: 'Все типы изменения', options: (context) => [...context.balanceTypes.values()] },
    ],
    columns: [
      { title: 'Дата, время', render: (row) => dateTime(row.dateTime) },
      { title: 'Chat ID', render: (row, context) => user(row.chatId, row.username, context) },
      { title: 'Тип изменения', render: balanceType },
      { title: 'Сумма изменения', render: balanceAmount },
      { title: 'Новое значение баланса', render: (row) => number(row.newBalance) },
      {
        title: 'Chat ID инициатора',
        render: (row, context) => (row.initiatorChatId == null
          ? 'Система'
          : user(row.initiatorChatId, row.initiatorUsername, context)),
      },
      { title: 'Роль инициатора', render: (row, context) => role(row.initiatorRole, context) },
    ],
  },
  {
    key: 'deals',
    label: 'Изменения сделок',
    url: '/api/audits/deals',
    notFound: 'Изменений по сделке не найдено',
    filters: [{ name: 'dealPid', label: 'Номер сделки' }],
    columns: [
      { title: 'Дата, время', render: (row) => dateTime(row.dateTime) },
      { title: 'Chat ID', render: (row, context) => user(row.chatId, row.username, context) },
      { title: 'Номер сделки', render: dealNumber },
      { title: 'Название поля', render: (row) => text(row.field) },
      { title: 'Старое значение', render: (row) => text(row.oldValue) },
      { title: 'Новое значение', render: (row) => text(row.newValue) },
    ],
  },
  {
    key: 'mailings',
    label: 'Рассылка промокодов',
    url: '/api/audits/mailings',
    filters: [],
    columns: [
      { title: 'Дата, время публикации', render: (row) => dateTime(row.publishDate) },
      { title: 'Количество пользователей', render: (row) => number(row.usersCount) },
      { title: 'Сумма', render: (row) => number(row.amount) },
      { title: 'Увеличили баланс', render: (row) => number(row.appliedUsersCount) },
      { title: 'Списание неиспользованных', render: (row) => dateTime(row.withdrawalDate) },
    ],
  },
  {
    key: 'deleted-deals',
    label: 'Удалённые сделки',
    url: '/api/audits/deleted-deals',
    filters: [],
    columns: [
      { title: 'Дата, время', render: (row) => dateTime(row.dateTime) },
      { title: 'Номер сделки', render: dealNumber },
      { title: 'Кто удалил', render: (row, context) => user(row.initiatorChatId, row.initiatorUsername, context) },
      { title: 'Роль', render: (row, context) => role(row.initiatorRole, context) },
      { title: 'Владелец сделки', render: (row, context) => user(row.targetChatId, row.targetUsername, context) },
    ],
  },
];
