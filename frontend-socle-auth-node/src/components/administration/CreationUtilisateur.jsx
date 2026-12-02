import { useRef, useState } from 'react';
import { createUserRequest } from '../../services/api.js';
import { normalizeEmail, validateName, validateEmail, validatePassword, validatePasswordConfirmation } from '../../utils/validation.js';
import BoutonIcone from '../commun/BoutonIcone.jsx';
import '../commun/GestionCours.css';

const valeursInitiales = { name: '', email: '', password: '', password_confirmation: '', role: 'learner', is_active: true, email_verified: false };

function CreationUtilisateur({ onCreation, onSessionMiseAJour }) {
  const dialogRef = useRef(null);
  const nameRef = useRef(null);
  const [form, setForm] = useState(valeursInitiales);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function changer(champ, valeur) {
    setForm(prev => ({ ...prev, [champ]: valeur }));
    setMessage('');
  }

  function ouvrir() {
    setForm({ ...valeursInitiales });
    setMessage('');
    dialogRef.current.showModal();
    nameRef.current.focus();
  }

  async function creer(event) {
    event.preventDefault();
    if (saving) return;
    const erreur = [validateName(form.name), validateEmail(form.email), validatePassword(form.password, { isRegistration: true }), validatePasswordConfirmation(form.password_confirmation, form.password)].find(Boolean);
    if (erreur) { setMessage(erreur); return; }
    setSaving(true);
    setMessage('');
    try {
      const created = await createUserRequest({ ...form, name: form.name.trim(), email: normalizeEmail(form.email) }, onSessionMiseAJour);
      dialogRef.current.close();
      onCreation(created);
    } catch (error) {
      setMessage(error.message || 'Impossible de créer cet utilisateur.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <BoutonIcone icone="ajouter" label="Créer un utilisateur" className="gestion-bouton-ajouter" onClick={ouvrir} />
      <dialog ref={dialogRef} className="dialogue-gestion-cours" aria-labelledby="creation-utilisateur-titre" onCancel={event => { if (saving) event.preventDefault(); }}>
        <form onSubmit={creer}>
          <div className="gestion-fenetre-entete">
            <h2 id="creation-utilisateur-titre">Créer un utilisateur</h2>
            <BoutonIcone icone="fermer" label="Fermer la création de l’utilisateur" disabled={saving} onClick={() => dialogRef.current.close()} />
          </div>
          <div className="field">
            <label htmlFor="admin-nom">Nom complet</label>
            <input ref={nameRef} id="admin-nom" value={form.name} onChange={event => changer('name', event.target.value)} placeholder="Prénom et nom" autoComplete="name" minLength={2} maxLength={120} required disabled={saving} />
          </div>
          <div className="field">
            <label htmlFor="admin-email">Adresse e-mail</label>
            <input id="admin-email" type="email" value={form.email} onChange={event => changer('email', event.target.value)} placeholder="utilisateur@exemple.com" autoComplete="email" maxLength={190} required disabled={saving} />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Mot de passe</label>
            <input id="admin-password" type="password" value={form.password} onChange={event => changer('password', event.target.value)} placeholder="8 caractères minimum" autoComplete="new-password" minLength={8} maxLength={128} required disabled={saving} />
          </div>
          <div className="field">
            <label htmlFor="admin-confirmation">Confirmer le mot de passe</label>
            <input id="admin-confirmation" type="password" value={form.password_confirmation} onChange={event => changer('password_confirmation', event.target.value)} placeholder="Saisissez-le à nouveau" autoComplete="new-password" maxLength={128} required disabled={saving} />
          </div>
          <div className="field">
            <label htmlFor="admin-role">Rôle</label>
            <select id="admin-role" value={form.role} onChange={event => changer('role', event.target.value)} disabled={saving}>
              <option value="learner">Apprenant</option><option value="teacher">Enseignant</option><option value="admin">Administrateur</option>
            </select>
          </div>
          <div className="gestion-options">
            <label><input type="checkbox" checked={form.is_active} onChange={event => changer('is_active', event.target.checked)} disabled={saving} />Compte actif</label>
            <label><input type="checkbox" checked={form.email_verified} onChange={event => changer('email_verified', event.target.checked)} disabled={saving} />Adresse e-mail vérifiée</label>
          </div>
          {message && <p className="gestion-feedback erreur" role="alert">{message}</p>}
          <div className="gestion-fenetre-actions">
            <button className="g-btn" type="button" disabled={saving} onClick={() => dialogRef.current.close()}>Annuler</button>
            <button className="g-btn principal" type="submit" disabled={saving}>{saving ? 'Création…' : 'Créer le compte'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default CreationUtilisateur;
