import { useState } from 'react';
import { api, isInteger } from './api.js';
import { FormModal } from './ui.jsx';

export default function FeeRateModal({ feeRate, onClose, onSaved, showToast }) {
  const initial = feeRate ?? null;
  const [isAuto, setAuto] = useState(initial === null);
  const [value, setValue] = useState(initial === null ? '' : String(initial));
  const [busy, setBusy] = useState(false);
  const isValid = isAuto || (isInteger(value) && Number(value) >= 1);

  const save = async () => {
    setBusy(true);
    try {
      await api.saveFeeRate(isAuto ? null : Number(value));
      onSaved();
    } catch (e) {
      showToast(e.message, 'error');
      setBusy(false);
    }
  };

  return (
    <FormModal
      title="Комиссия BTC"
      onClose={onClose}
      onSubmit={save}
      busy={busy}
      submitText="Сохранить"
      submitDisabled={!isValid}
    >
      <div className="switch">
        <button type="button" className={isAuto ? 'active' : ''} onClick={() => setAuto(true)}>
          Авто
        </button>
        <button type="button" className={isAuto ? '' : 'active'} onClick={() => setAuto(false)}>
          Своя
        </button>
      </div>
      {isAuto ? (
        <div className="hint">Комиссию подберёт кошелёк в момент вывода.</div>
      ) : (
        <label className="field">
          <span>Комиссия, sat/vB</span>
          <input
            className={`input ${value && !isValid ? 'invalid' : ''}`}
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.trim())}
            placeholder="Целое число от 1"
            autoFocus
          />
          {value && !isValid && <div className="field-error">Нужно целое число от 1</div>}
        </label>
      )}
      <div className="hint">Комиссия применяется при выводе пула и общая для автовывода сделок этого обменника.</div>
    </FormModal>
  );
}
