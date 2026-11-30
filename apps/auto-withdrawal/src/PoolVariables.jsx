import { useState } from 'react';
import { api, isInteger } from './api.js';
import { FormModal } from './ui.jsx';

const plural = (number, one, few, many) => {
  const tail = number % 100;
  if (tail > 10 && tail < 20) return many;
  if (number % 10 === 1) return one;
  if (number % 10 >= 2 && number % 10 <= 4) return few;
  return many;
};

const VARIABLES = {
  AUTO_CONFIRM_MINUTES: {
    title: 'По времени',
    label: 'Минут',
    hint: 'Через сколько минут после первой сделки в пуле вывести его. 0 — выключено.',
    format: (value) => (Number(value) > 0 ? `Через ${value} мин` : 'Выключено'),
  },
  AUTO_CONFIRM_DEAL_COUNT: {
    title: 'По количеству сделок',
    label: 'Сделок',
    hint: 'При скольких сделках в пуле вывести его. 0 — выключено.',
    format: (value) =>
      Number(value) > 0 ? `${value} ${plural(Number(value), 'сделка', 'сделки', 'сделок')}` : 'Выключено',
  },
  AUTO_CONFIRM_FEE: {
    title: 'Комиссия автовывода пула',
    label: 'Комиссия, sat/vB',
    hint: 'Для автоматического вывода пула по времени и количеству. Пусто или 0 — «Авто».',
    format: (value) => (value ? `${value} sat/vB` : 'Авто'),
    optional: true,
  },
};

export default function PoolVariables({ variables, onSaved, showToast }) {
  const [editing, setEditing] = useState(null);

  return (
    <div className="card">
      {variables.map((variable) => {
        const meta = VARIABLES[variable.type];
        return (
          <div className="row" key={variable.type}>
            <div>
              <span className="label">{meta?.title || variable.description}</span>
              <span className="row-value">{meta ? meta.format(variable.value) : variable.value}</span>
              {meta && <span className="hint">{meta.hint}</span>}
            </div>
            {meta && (
              <button type="button" className="btn btn-soft" onClick={() => setEditing(variable)}>
                Изменить
              </button>
            )}
          </div>
        );
      })}

      {editing && (
        <VariableModal
          variable={editing}
          meta={VARIABLES[editing.type]}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            showToast('Переменная сохранена', 'success');
            onSaved();
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function VariableModal({ variable, meta, onClose, onSaved, showToast }) {
  const [value, setValue] = useState(variable.value ?? '');
  const [busy, setBusy] = useState(false);
  const isEmpty = value === '';
  const isValid = isEmpty ? Boolean(meta.optional) : isInteger(value);

  const save = async () => {
    setBusy(true);
    try {
      await api.saveVariable(variable.type, isEmpty ? null : Number(value));
      onSaved();
    } catch (e) {
      showToast(e.message, 'error');
      setBusy(false);
    }
  };

  return (
    <FormModal
      title={meta.title}
      onClose={onClose}
      onSubmit={save}
      busy={busy}
      submitText="Сохранить"
      submitDisabled={!isValid}
    >
      <label className="field">
        <span>{meta.label}</span>
        <input
          className={`input ${!isEmpty && !isValid ? 'invalid' : ''}`}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.trim())}
          autoFocus
        />
        {!isEmpty && !isValid && <div className="field-error">Нужно целое число от 0</div>}
      </label>
      <div className="hint">{meta.hint}</div>
      <div className="hint">Значение общее для всех обменников.</div>
    </FormModal>
  );
}
