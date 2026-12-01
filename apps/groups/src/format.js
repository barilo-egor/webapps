export const ASSIGNABLE_TYPES = ['DEAL_REQUEST', 'AUTO_WITHDRAWAL', 'SELL_DEALS'];

const TYPE_LABELS = {
  DEAL_REQUEST: 'Запросы на вывод',
  AUTO_WITHDRAWAL: 'Автовыводы',
  SELL_DEALS: 'Сделки продажи',
  DISPUTE: 'Споры',
};

export const typeLabel = (type) => TYPE_LABELS[type] || type;

export const groupName = (group) => group.title || 'Без названия';

export function formatDateTime(value) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value || '');
  if (!parts) return '—';
  const [, year, month, day, hours, minutes] = parts;
  return `${day}.${month}.${year} ${hours}:${minutes}`;
}
