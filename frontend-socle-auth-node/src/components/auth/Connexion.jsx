import { useRef, useState } from 'react';
import { loginRequest, saveStoredSession } from '../../services/api.js';
import { normalizeEmail, validateEmail, validatePassword } from '../../utils/validation.js';
import { ChampEmail, ChampMotDePasse } from './ChampsFormulaire.jsx';
import MotDePasseOublie from './MotDePasseOublie.jsx';

function Connexion({ onConnexion, message, setMessage, infoContexte }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [submitted, setSubmitted] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  function verifierChamp(champ, valeur) {
    if (champ === 'email') return validateEmail(valeur);
    if (champ === 'password') return validatePassword(valeur, { isRegistration: false });
    return '';
  }

  function gererBlur(champ, valeur) {
    if (valeur || submitted) {
      setErrors((prev) => ({ ...prev, [champ]: verifierChamp(champ, valeur) }));
    }
  }

  function gererChangement(champ, valeur) {
    if (champ === 'email') setEmail(valeur);
    if (champ === 'password') setPassword(valeur);
    if (message) setMessage('');
    if (submitted || errors[champ]) {
      setErrors((prev) => ({ ...prev, [champ]: verifierChamp(champ, valeur) }));
    }
  }

  async function gererConnexion(event) {
    event.preventDefault();
    if (chargement) return;
    setSubmitted(true);
    const emailError = verifierChamp('email', email);
    const passwordError = verifierChamp('password', password);
    setErrors({ email: emailError, password: passwordError });
    if (emailError) { setMessage(''); emailInputRef.current?.focus(); return; }
    if (passwordError) { setMessage(''); passwordInputRef.current?.focus(); return; }

    const cleanEmail = normalizeEmail(email);
    setEmail(cleanEmail);
    setMessage('Connexion en cours...');
    setChargement(true);
    try {
      const sessionData = await loginRequest({ email: cleanEmail, password });
      saveStoredSession(sessionData);
      setMessage('');
      onConnexion(sessionData);
    } catch (erreur) {
      setMessage(erreur.message || 'La connexion n’a pas pu aboutir.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <>
      <div className="form-content">
        <header className="form-heading">
          <h1>Connexion</h1>
          {infoContexte && <p>{infoContexte}</p>}
        </header>
        <form className="auth-form" onSubmit={gererConnexion} noValidate>
          <ChampEmail
            value={email}
            error={errors.email}
            inputRef={emailInputRef}
            onChange={(e) => gererChangement('email', e.target.value)}
            onBlur={(e) => gererBlur('email', e.target.value)}
          />
          <ChampMotDePasse
            value={password}
            error={errors.password}
            inputRef={passwordInputRef}
            onChange={(e) => gererChangement('password', e.target.value)}
            onBlur={(e) => gererBlur('password', e.target.value)}
          />
          <div className="forgot-row">
            <button className="text-button" type="button" onClick={() => setRecoveryOpen(true)}>
              Mot de passe oublié ?
            </button>
          </div>
          <button className="primary-button" type="submit" disabled={chargement}>
            {chargement ? 'Connexion...' : 'Se connecter'}
          </button>
          {message && <p role="status">{message}</p>}
        </form>
      </div>
      {recoveryOpen && (
        <MotDePasseOublie emailInitial={email} onFermer={() => setRecoveryOpen(false)} />
      )}
    </>
  );
}

export default Connexion;
