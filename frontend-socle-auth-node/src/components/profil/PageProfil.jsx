import { useState } from 'react';
import {
  changePasswordRequest,
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
  updateProfileRequest,
} from '../../services/api.js';

function PageProfil({ session, onSessionMiseAJour ,onOuvrirConnexion }) {
  const [name, setName] = useState(session?.user?.name || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!session?.access_token || !session?.user) {
    return <p className="glass-alert">Veuillez vous connecter pour accéder à votre profil.</p>;
  }

async function gererProfil(event) {
  event.preventDefault();

  if (loading) return;

  setLoading(true);
  setProfileMsg('');

  try {
    const updatedUser = await updateProfileRequest(
      name.trim(),
      onSessionMiseAJour
    );

    const current = getStoredSession();

    if (!current || current.user.id !== session.user.id) {
      return;
    }

    const nextSession = {
      ...current,
      user: {
        ...current.user,
        ...updatedUser,
      },
    };

    saveStoredSession(nextSession);
    onSessionMiseAJour(nextSession);
    setProfileMsg('Profil mis à jour.');
  } catch (error) {
    setProfileMsg(
      error.message || 'Erreur lors de la mise à jour.'
    );
  } finally {
    setLoading(false);
  }
}

async function gererMotDePasse(event) {
  event.preventDefault();

  if (loading) return;

  setLoading(true);
  setPwdMsg('');

  try {
    await changePasswordRequest(
      {
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      },
      onSessionMiseAJour
    );

    setCurrentPassword('');
    setPassword('');
    setPasswordConfirmation('');

    const current = getStoredSession();

    if (current?.user.id !== session.user.id) {
      return;
    }

    clearStoredSession();
    onSessionMiseAJour(null);
    onOuvrirConnexion(null);
  } catch (error) {
    setPwdMsg(
      error.message ||
      'Erreur lors du changement de mot de passe.'
    );
  } finally {
    setLoading(false);
  }
}

  return (
    <section className="panel-grid">
      <form className="panel-card panel-form" onSubmit={gererProfil}>
        <h2>Mon profil</h2>
        <p>E-mail : <strong>{session.user.email}</strong> ({session.user.email_verified ? 'Vérifié' : 'Non vérifié'})</p>
        <div className="field">
          <label htmlFor="profile-name">Nom complet</label>
          <input id="profile-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        </div>
        <div className="panel-actions">
          <button type="submit" className="primary-button" disabled={loading}>Enregistrer</button>
        </div>
        {profileMsg && <p className="status-msg" role="status">{profileMsg}</p>}
      </form>

      <form className="panel-card panel-form" onSubmit={gererMotDePasse}>
        <h2>Changer le mot de passe</h2>
        <div className="field">
          <label htmlFor="cur-pwd">Mot de passe actuel</label>
          <input id="cur-pwd" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="new-pwd">Nouveau mot de passe</label>
          <input id="new-pwd" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        </div>
        <div className="field">
          <label htmlFor="conf-pwd">Confirmer</label>
          <input id="conf-pwd" type="password" value={passwordConfirmation} onChange={(e) => setPasswordConfirmation(e.target.value)} required minLength={8} />
        </div>
        <div className="panel-actions">
          <button type="submit" className="primary-button" disabled={loading}>Modifier</button>
        </div>
        {pwdMsg && <p className="status-msg" role="status">{pwdMsg}</p>}
      </form>
    </section>
  );
}

export default PageProfil;
