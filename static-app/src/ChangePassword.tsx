import { useState } from 'react';
import { supabase } from './supabaseClient';

interface Props {
  email: string;
  // 'recovery': the user arrived from the "reset password" email link, so they
  // don't know the current one. 'change': logged in normally; we re-check the
  // current password so an unattended open session can't be used to take over
  // the account.
  mode: 'change' | 'recovery';
  onClose: () => void;
}

export const MIN_PASSWORD_LENGTH = 8;

export function ChangePassword({ email, mode, onClose }: Props) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    if (next.length < MIN_PASSWORD_LENGTH) {
      setMessage(`La nueva contraseña tiene que tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }
    if (next !== confirm) {
      setMessage('Las contraseñas nuevas no coinciden.');
      return;
    }
    if (mode === 'change' && next === current) {
      setMessage('La nueva contraseña tiene que ser distinta de la actual.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'change') {
        const { error } = await supabase!.auth.signInWithPassword({ email, password: current });
        if (error) throw new Error('La contraseña actual no es correcta.');
      }
      const { error } = await supabase!.auth.updateUser({ password: next });
      if (error) throw error;
      setDone(true);
      setMessage('Listo, tu contraseña se cambió. Usala la próxima vez que inicies sesión.');
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modalOverlay" onClick={onClose}>
      <div className="modalCard pwCard" onClick={(e) => e.stopPropagation()}>
        <button className="modalClose" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <h1>🔑 {mode === 'recovery' ? 'Elegí una contraseña nueva' : 'Cambiar contraseña'}</h1>
        <p className="subtitle">{email}</p>
        {!done && (
          <form onSubmit={submit} className="authForm">
            {mode === 'change' && (
              <label>
                Contraseña actual
                <input
                  type="password"
                  required
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
            )}
            <label>
              Contraseña nueva
              <input
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            <label>
              Repetí la contraseña nueva
              <input
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            <button className="fileBtn" type="submit" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        )}
        {message && <p className="message">{message}</p>}
        {done && (
          <button className="fileBtn" onClick={onClose}>
            Cerrar
          </button>
        )}
      </div>
    </div>
  );
}
