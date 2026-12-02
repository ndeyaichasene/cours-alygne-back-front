import { useRef, useState } from 'react';
import { updateUserRoleRequest } from '../../services/api.js';
import BoutonIcone from '../commun/BoutonIcone.jsx';

function RoleUtilisateur({ user, onModifie, onSessionMiseAJour, disabled = false }) {
  const dialogRef = useRef(null);
  const [role, setRole] = useState(user.role);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function ouvrir() {
    setRole(user.role);
    setMessage('');
    dialogRef.current.showModal();
  }

  async function enregistrer(event) {
    event.preventDefault();
    if (saving || role === user.role) return;
    setSaving(true);
    setMessage('');
    try {
      const updated = await updateUserRoleRequest(user.id, role, onSessionMiseAJour);
      dialogRef.current.close();
      onModifie(updated);
    } catch (error) {
      setMessage(error.message || 'Impossible de changer le rôle.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <BoutonIcone icone="role" label={`Modifier le rôle de ${user.name}`} disabled={disabled} onClick={ouvrir} />
      <dialog ref={dialogRef} className="dialogue-gestion-cours" aria-label="Modifier le rôle" onCancel={event => { if (saving) event.preventDefault(); }}>
        <form onSubmit={enregistrer}>
          <div className="gestion-fenetre-entete"><h2>Modifier le rôle</h2><BoutonIcone icone="fermer" label="Fermer la modification du rôle" disabled={saving} onClick={() => dialogRef.current.close()} /></div>
          <p>{user.name}</p>
          <div className="field">
            <label htmlFor={`role-${user.id}`}>Rôle</label>
            <select id={`role-${user.id}`} value={role} onChange={event => setRole(event.target.value)} disabled={saving}>
              <option value="learner">Apprenant</option><option value="teacher">Enseignant</option><option value="admin">Administrateur</option>
            </select>
          </div>
          {message && <p className="gestion-feedback erreur" role="alert">{message}</p>}
          <div className="gestion-fenetre-actions">
            <button className="g-btn" type="button" disabled={saving} onClick={() => dialogRef.current.close()}>Annuler</button>
            <button className="g-btn principal" type="submit" disabled={saving || role === user.role}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default RoleUtilisateur;
