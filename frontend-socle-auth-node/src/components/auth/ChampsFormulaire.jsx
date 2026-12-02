import { useState } from 'react';

export function ChampNom({ id = 'name', value, error = '', onChange, onBlur, inputRef }) {
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>Nom complet</label>
      </div>
      <div className="input-wrap">
        <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
        </svg>
        <input ref={inputRef} id={id} name="name" type="text" placeholder="Votre prénom et votre nom" autoComplete="name" minLength={2} maxLength={120} aria-invalid={Boolean(error)} aria-describedby={errorId} required value={value} onChange={onChange} onBlur={onBlur} />
      </div>
      <p id={errorId} className="field-error" aria-live="polite" hidden={!error}>{error}</p>
    </div>
  );
}

export function ChampEmail({ id = 'email', value, error = '', onChange, onBlur, inputRef }) {
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>Adresse e-mail</label>
      </div>
      <div className="input-wrap">
        <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m4 7 8 6 8-6" />
        </svg>
        <input ref={inputRef} id={id} name="email" type="email" placeholder="vous@exemple.com" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={190} aria-invalid={Boolean(error)} aria-describedby={errorId} required value={value} onChange={onChange} onBlur={onBlur} />
      </div>
      <p id={errorId} className="field-error" aria-live="polite" hidden={!error}>{error}</p>
    </div>
  );
}

export function ChampMotDePasse({
  id = 'password',
  label = 'Mot de passe',
  placeholder = 'Votre mot de passe',
  autoComplete = 'current-password',
  minLength,
  descriptionId,
  children,
  value,
  error = '',
  onChange,
  onBlur,
  inputRef,
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className={children ? 'field password-field' : 'field'}>
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
      </div>
      <div className="input-wrap">
        <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5" y="10" width="14" height="11" rx="3" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <path d="M12 14v3" />
        </svg>
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={128}
          data-password=""
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionId ? `${errorId} ${descriptionId}` : errorId}
          required
          value={value}
          onChange={onChange}
          onBlur={onBlur}
        />
        <button
          className="password-toggle"
          type="button"
          aria-label={`${visible ? 'Masquer' : 'Afficher'} le champ « ${label} »`}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {visible ? (
              <path d="m3 3 18 18M9.9 5.2A12 12 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3 3.8M6.4 6.5A20 20 0 0 0 2 12s3.5 7 10 7a12 12 0 0 0 5.5-1.4M10 10a3 3 0 0 0 4 4" />
            ) : (
              <>
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
      {children}
      <p id={errorId} className="field-error" aria-live="polite" hidden={!error}>{error}</p>
    </div>
  );
}

export function ChampsMotDePasseInscription({
  password,
  passwordConfirmation,
  errors,
  rules,
  passwordRef,
  confirmationRef,
  onChange,
  onBlur,
}) {
  return (
    <>
      <ChampMotDePasse
        id="password"
        label="Mot de passe"
        placeholder="Créez un mot de passe"
        autoComplete="new-password"
        minLength={8}
        descriptionId="password-rules"
        value={password}
        error={errors.password}
        inputRef={passwordRef}
        onChange={(e) => onChange('password', e.target.value)}
        onBlur={(e) => onBlur('password', e.target.value)}
      >
        <div id="password-rules" className="password-rules" aria-label="Critères du mot de passe">
          <span data-rule="length" className={rules.length ? 'is-met' : ''}>8 caractères min.</span>
          <span data-rule="upper" className={rules.upper ? 'is-met' : ''}>Une majuscule</span>
          <span data-rule="lower" className={rules.lower ? 'is-met' : ''}>Une minuscule</span>
          <span data-rule="number" className={rules.number ? 'is-met' : ''}>Un chiffre</span>
          <span className="compact-rules">8 caractères min. · A–Z · a–z · 0–9</span>
        </div>
      </ChampMotDePasse>
      <ChampMotDePasse
        id="password_confirmation"
        label="Confirmer le mot de passe"
        placeholder="Saisissez-le à nouveau"
        autoComplete="new-password"
        minLength={8}
        value={passwordConfirmation}
        error={errors.password_confirmation}
        inputRef={confirmationRef}
        onChange={(e) => onChange('password_confirmation', e.target.value)}
        onBlur={(e) => onBlur('password_confirmation', e.target.value)}
      />
    </>
  );
}
