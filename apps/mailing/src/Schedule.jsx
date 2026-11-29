import { useState } from 'react';
import { firstDailySend, formatDateTime, isFarEnough } from './format.js';
import { Section } from './ui.jsx';

export default function Schedule({ dates, dailyTimes, onChange, showToast }) {
  const [daily, setDaily] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [invalid, setInvalid] = useState(false);

  const switchMode = (next) => {
    setDaily(next);
    setInvalid(false);
  };

  const add = () => {
    if (daily) {
      if (!time) {
        setInvalid(true);
        showToast('Укажите время', 'error');
        return;
      }
      if (!dailyTimes.includes(time)) onChange({ dailyTimes: [...dailyTimes, time].sort() });
      setTime('');
      return;
    }
    if (!date || !isFarEnough(date)) {
      setInvalid(true);
      showToast('Дата и время должны быть не ранее, чем через 5 минут от текущего момента', 'error');
      return;
    }
    if (!dates.includes(date)) onChange({ dates: [...dates, date].sort() });
    setDate('');
  };

  const entries = [
    ...dates.map((value) => ({
      key: value,
      icon: 'fa-clock',
      label: formatDateTime(value),
      remove: () => onChange({ dates: dates.filter((item) => item !== value) }),
    })),
    ...dailyTimes.map((value) => ({
      key: value,
      icon: 'fa-repeat',
      label: `Каждый день в ${value}`,
      remove: () => onChange({ dailyTimes: dailyTimes.filter((item) => item !== value) }),
    })),
  ];

  return (
    <Section icon="fa-calendar-days" title="Время публикации" hint="Время московское (МСК). Можно добавить несколько.">
      <div className="switch">
        <button type="button" className={daily ? '' : 'active'} onClick={() => switchMode(false)}>
          Один раз
        </button>
        <button type="button" className={daily ? 'active' : ''} onClick={() => switchMode(true)}>
          Каждый день
        </button>
      </div>
      <div className="date-row">
        <input
          key={daily ? 'time' : 'date'}
          type={daily ? 'time' : 'datetime-local'}
          className={`input${invalid ? ' invalid' : ''}`}
          aria-label={daily ? 'Время' : 'Дата и время'}
          value={daily ? time : date}
          onChange={(e) => {
            setInvalid(false);
            (daily ? setTime : setDate)(e.target.value);
          }}
        />
        <button type="button" className="btn btn-primary btn-square" onClick={add} aria-label="Добавить">
          <i className="fa-solid fa-plus" />
        </button>
      </div>
      {daily && time && <div className="hint">Первая отправка {firstDailySend(time)}</div>}
      {entries.length === 0 ? (
        <div className="empty">Даты не добавлены</div>
      ) : (
        <ul className="dates">
          {entries.map((entry) => (
            <li key={entry.key}>
              <i className={`fa-solid ${entry.icon}`} />
              <span>{entry.label}</span>
              <button type="button" className="icon-btn danger" aria-label="Удалить дату" onClick={entry.remove}>
                <i className="fa-regular fa-trash-can" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
