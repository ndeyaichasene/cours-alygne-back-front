import { useRef, useState } from 'react';
import { registerRequest } from '../../services/api.js';
import {
  getPasswordRuleChecks,
  normalizeEmail,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
} from '../../utils/validation.js';
import { ChampNom, ChampEmail, ChampsMotDePasseInscription } from './ChampsFormulaire.jsx';

function Inscription({ onInscription }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState({ name: '', email: '', password: '', password_confirmation: '' });
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [chargement, setChargement] = useState(false);

  const refs = {
    name: useRef(null),
    email: useRef(null),
    password: useRef(null),
    password_confirmation: useRef(null),
  };

  function verifierChamp(champ, valeur, currentPassword = password) {
    if (champ === 'name') return validateName(valeur);
    if (champ === 'email') return validateEmail(valeur);
    if (champ === 'password') return validatePassword(valeur, { isRegistration: true });
    if (champ === 'password_confirmation') return validatePasswordConfirmation(valeur, currentPassword);
    return '';
  }

  function gererBlur(champ, valeur) {
    if (valeur || submitted) {
      setErrors((prev) => ({ ...prev, [champ]: verifierChamp(champ, valeur) }));
    }
  }

  function gererChangement(champ, valeur) {
    if (champ === 'name') setName(valeur);
    if (champ === 'email') setEmail(valeur);
    if (champ === 'password') setPassword(valeur);
    if (champ === 'password_confirmation') setPasswordConfirmation(valeur);
    if (message) setMessage('');

    setErrors((prev) => {
      const next = { ...prev };
      if (submitted || prev[champ]) {
        next[champ] = verifierChamp(champ, valeur, champ === 'password' ? valeur : password);
      }
      if (champ === 'password' && passwordConfirmation) {
        next.password_confirmation = validatePasswordConfirmation(passwordConfirmation, valeur);
      }
      return next;
    });
  }

  async function gererInscription(event) {
    event.preventDefault();
    if (chargement) return;
    setSubmitted(true);
    const newErrors = {
      name: verifierChamp('name', name),
      email: verifierChamp('email', email),
      password: verifierChamp('password', password),
      password_confirmation: verifierChamp('password_confirmation', passwordConfirmation),
    };
    setErrors(newErrors);

    const firstInvalid = ['name', 'email', 'password', 'password_confirmation'].find((c) => newErrors[c]);
    if (firstInvalid) { setMessage(''); refs[firstInvalid].current?.focus(); return; }

    const cleanName = name.trim();
    const cleanEmail = normalizeEmail(email);
    setName(cleanName);
    setEmail(cleanEmail);
    setMessage('Inscription en cours...');
    setChargement(true);
    try {
      await registerRequest({
        name: cleanName,
        email: cleanEmail,
        password,
        password_confirmation: passwordConfirmation,
      });
      onInscription();
    } catch (erreur) {
      setMessage(erreur.message || 'L’inscription n’a pas pu aboutir.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <>
      <div className="form-content">
        <header className="form-heading">
          <h1>Inscription</h1>
        </header>
        <form className="auth-form" onSubmit={gererInscription} noValidate>
          <ChampNom
            value={name}
            error={errors.name}
            inputRef={refs.name}
            onChange={(e) => gererChangement('name', e.target.value)}
            onBlur={(e) => gererBlur('name', e.target.value)}
          />
          <ChampEmail
            value={email}
            error={errors.email}
            inputRef={refs.email}
            onChange={(e) => gererChangement('email', e.target.value)}
            onBlur={(e) => gererBlur('email', e.target.value)}
          />
          <ChampsMotDePasseInscription
            password={password}
            passwordConfirmation={passwordConfirmation}
            errors={errors}
            rules={getPasswordRuleChecks(password)}
            passwordRef={refs.password}
            confirmationRef={refs.password_confirmation}
            onChange={gererChangement}
            onBlur={gererBlur}
          />
          <button className="primary-button" type="submit" disabled={chargement}>
            {chargement ? 'Création en cours...' : 'Créer mon compte'}
          </button>
        </form>
      </div>
      <p id="form-feedback" className="feedback" role="status" hidden={!message}>{message}</p>
    </>
  );
}

export default Inscription;
