export const API = '/api/mailings';

const MSK_OFFSET_MS = 3 * 60 * 60 * 1000;
const MIN_DELAY_MS = 5 * 60 * 1000;

export const RECEIVERS = {
  ALL: { option: 'Все пользователи', title: 'Все пользователи' },
  TOP_DEALS_COUNT: { option: 'Топ пользователей по сделкам', title: 'Топ по сделкам' },
};

export function receiversTitle(mailing) {
  const title = RECEIVERS[mailing.receiveCondition]?.title || mailing.receiveCondition || '—';
  return mailing.usersCount ? `${title} (${mailing.usersCount})` : title;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const [date, time = ''] = String(value).split('T');
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year} ${time.slice(0, 5)}`;
}

export function isFarEnough(value) {
  return Date.parse(`${value}:00+03:00`) - Date.now() >= MIN_DELAY_MS;
}

export function firstDailySend(time) {
  const now = new Date(Date.now() + MSK_OFFSET_MS).toISOString().slice(11, 16);
  return time > now ? `сегодня в ${time}` : `завтра в ${time}`;
}
