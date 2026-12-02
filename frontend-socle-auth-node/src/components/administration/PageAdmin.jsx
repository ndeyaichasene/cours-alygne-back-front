import { useEffect, useState } from 'react';
import CreationUtilisateur from './CreationUtilisateur.jsx';
import RoleUtilisateur from './RoleUtilisateur.jsx';
import FenetreInscription from '../inscriptions/FenetreInscription.jsx';
import BoutonIcone from '../commun/BoutonIcone.jsx';
import { clearStoredSession, getUsersRequest, revokeUserSessionsRequest, updateUserActiveRequest } from '../../services/api.js';
import '../commun/GestionCours.css';

const ROLE_LABELS = { learner: 'Apprenant', teacher: 'Enseignant', admin: 'Administrateur' };

function PageAdmin({ session, onSessionMiseAJour }) {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ total: 0, total_pages: 1 });
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionUser, setActionUser] = useState(null);
  const estAdmin = Boolean(session?.access_token && session?.user?.email_verified && session?.user?.role === 'admin');

  useEffect(() => {
    if (!estAdmin) return;
    let actif = true;
    async function charger() {
      setLoading(true);
      try {
        const result = await getUsersRequest(onSessionMiseAJour, { page, perPage: 12, role, search });
        if (!actif) return;
        setUsers(result.data || []);
        setMeta(result.meta || { total: result.data?.length || 0, total_pages: 1 });
      } catch (error) {
        if (actif) {
          setUsers([]);
          setMeta({ total: 0, total_pages: 1 });
          setErreur(error.message || 'Impossible de charger les utilisateurs.');
        }
      } finally {
        if (actif) setLoading(false);
      }
    }
    charger();
    return () => { actif = false; };
  }, [estAdmin, session?.user?.id, onSessionMiseAJour, page, role, search, revision]);

  function utilisateurCree() {
    setErreur('');
    setMessage('Compte créé.');
    setPage(1);
    setRevision(prev => prev + 1);
  }

  function roleModifie(updated) {
    setUsers(prev => prev.map(user => user.id === updated.id ? { ...user, ...updated } : user));
    setErreur('');
    setMessage('Rôle mis à jour.');
    setRevision(prev => prev + 1);
  }

  async function basculerActif(user) {
    if (actionUser) return;
    setActionUser(user.id);
    setMessage('');
    setErreur('');
    try {
      const updated = await updateUserActiveRequest(user.id, !user.is_active, onSessionMiseAJour);
      setUsers(prev => prev.map(item => item.id === user.id ? { ...item, ...updated } : item));
      setMessage(user.is_active ? 'Compte désactivé.' : 'Compte activé.');
    } catch (error) {
      setErreur(error.message || 'Impossible de changer le statut.');
    } finally {
      setActionUser(null);
    }
  }

  async function revoquerSessions(user) {
    if (actionUser) return;
    setActionUser(user.id);
    setMessage('');
    setErreur('');
    try {
      await revokeUserSessionsRequest(user.id, onSessionMiseAJour);
      if (user.id === session.user.id) {
        clearStoredSession();
        onSessionMiseAJour(null);
        return;
      }
      setMessage(`Sessions de ${user.name} révoquées.`);
    } catch (error) {
      setErreur(error.message || 'Impossible de révoquer les sessions.');
    } finally {
      setActionUser(null);
    }
  }

  function rechercher(event) {
    event.preventDefault();
    setErreur('');
    setMessage('');
    setSearch(searchInput.trim());
    setPage(1);
  }

  if (!estAdmin) return <p className="glass-alert">Accès réservé aux administrateurs avec e-mail vérifié.</p>;

  return (
    <section className="espace-gestion gestion-page gestion-utilisateurs">
      <header className="gestion-cours-entete">
        <div><h1>Utilisateurs</h1>{!loading && <p>{meta.total} utilisateur{meta.total > 1 ? 's' : ''}</p>}</div>
        <CreationUtilisateur onCreation={utilisateurCree} onSessionMiseAJour={onSessionMiseAJour} />
      </header>

      <form className="gestion-filtres" onSubmit={rechercher}>
        <label className="gestion-label-masque" htmlFor="recherche-utilisateur">Rechercher un utilisateur</label>
        <input id="recherche-utilisateur" type="search" placeholder="Rechercher par nom ou e-mail…" value={searchInput} onChange={event => setSearchInput(event.target.value)} maxLength={100} />
        <label className="gestion-label-masque" htmlFor="filtre-role">Filtrer par rôle</label>
        <select id="filtre-role" value={role} onChange={event => { setRole(event.target.value); setPage(1); setErreur(''); setMessage(''); }}>
          <option value="">Tous les rôles</option><option value="learner">Apprenants</option><option value="teacher">Enseignants</option><option value="admin">Administrateurs</option>
        </select>
        <button type="submit" className="g-btn">Rechercher</button>
      </form>

      {message && <p className="gestion-feedback succes" role="status">{message}</p>}
      {erreur && <p className="gestion-feedback erreur" role="alert">{erreur}</p>}
      {loading ? <div className="catalog-empty" role="status">Chargement des utilisateurs…</div> : users.length === 0 ? <div className="catalog-empty">Aucun utilisateur trouvé.</div> : (
        <div className="gestion-liste-utilisateurs">
          {users.map(user => {
            const soi = user.id === session.user.id;
            const occupe = Boolean(actionUser);
            return (
              <article key={user.id} className="g-carte gestion-carte-utilisateur" aria-busy={actionUser === user.id}>
                <div className="catalog-card-head">
                  <span className="category-badge">{ROLE_LABELS[user.role] || user.role}</span>
                  <span className={`gestion-statut ${user.is_active ? 'est-actif' : 'est-inactif'}`}>{user.is_active ? 'Actif' : 'Inactif'}</span>
                </div>
                <div className="gestion-utilisateur-identite">
                  <span className="gestion-avatar" aria-hidden="true">{user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span>
                  <h2>{user.name}{soi && <small>Vous</small>}</h2>
                </div>
                <p className="gestion-utilisateur-email">{user.email}</p>
                <p className="gestion-utilisateur-verification">{user.email_verified ? 'E-mail vérifié' : 'E-mail non vérifié'}</p>
                <div className="gestion-actions-cours" role="group" aria-label={`Actions pour ${user.name}`}>
                  <RoleUtilisateur user={user} disabled={occupe || soi} onModifie={roleModifie} onSessionMiseAJour={onSessionMiseAJour} />
                  <BoutonIcone icone="actif" label={`${user.is_active ? 'Désactiver' : 'Activer'} le compte de ${user.name}`} className={user.is_active ? 'gestion-bouton-danger' : ''} disabled={occupe || soi} onClick={() => basculerActif(user)} />
                  <BoutonIcone icone="sessions" label={`Révoquer les sessions de ${user.name}`} disabled={occupe} onClick={() => revoquerSessions(user)} />
                  {user.role === 'learner' && <FenetreInscription apprenant={user} onSessionMiseAJour={onSessionMiseAJour} disabled={occupe || !user.is_active} />}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {!loading && meta.total_pages > 1 && <nav className="pagination-bar" aria-label="Pages des utilisateurs">
        <button className="g-btn" type="button" disabled={page <= 1} onClick={() => setPage(prev => prev - 1)}>Précédent</button>
        <span>Page {page} sur {meta.total_pages}</span>
        <button className="g-btn" type="button" disabled={page >= meta.total_pages} onClick={() => setPage(prev => prev + 1)}>Suivant</button>
      </nav>}
    </section>
  );
}

export default PageAdmin;
