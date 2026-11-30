import { useState } from 'react';
import { api } from './api.js';
import { FormModal } from './ui.jsx';

export default function WalletModal({ cryptoCurrency, code, onClose, onReplaced, showToast }) {
  const [seedPhrase, setSeedPhrase] = useState('');
  const [isVisible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  const replace = async () => {
    setBusy(true);
    const phrase = seedPhrase.trim();
    setSeedPhrase('');
    try {
      await api.replaceWallet(cryptoCurrency, phrase);
      onReplaced();
    } catch (e) {
      showToast(e.message, 'error');
      setBusy(false);
    }
  };

  return (
    <FormModal
      title={`Замена кошелька ${code}`}
      onClose={onClose}
      onSubmit={replace}
      busy={busy}
      submitText="Заменить"
      submitDisabled={!seedPhrase.trim()}
      danger
    >
      <div className="warning">
        <i className="fa-solid fa-triangle-exclamation" />
        <span>
          Кошелёк общий для всех обменников. Текущий удаляется до восстановления нового: с неверной фразой автовывод
          останется без кошелька.
        </span>
      </div>
      <label className="field">
        <span>Сид-фраза</span>
        <div className="input-group">
          <input
            className="input"
            type={isVisible ? 'text' : 'password'}
            value={seedPhrase}
            onChange={(e) => setSeedPhrase(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={busy}
          />
          <button
            type="button"
            className="btn btn-square"
            onClick={() => setVisible((current) => !current)}
            aria-label={isVisible ? 'Скрыть фразу' : 'Показать фразу'}
          >
            <i className={`fa-solid ${isVisible ? 'fa-eye-slash' : 'fa-eye'}`} />
          </button>
        </div>
      </label>
    </FormModal>
  );
}
