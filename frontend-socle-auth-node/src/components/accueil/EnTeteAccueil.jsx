const ROLE_LABELS = {
  learner: 'Apprenant',
  teacher: 'Enseignant',
  admin: 'Administrateur',
};

function EnTeteAccueil({
  session,
  onglet,
  setOnglet,
  estApprenantVerifie,
  enrollmentsCount,
  onOuvrirConnexion,
  onOuvrirInscription,
  onDeconnexion,
  onOuvrirLives,
  darkMode,
  onToggleDarkMode,
}) {
  return (
    <header className="home-navbar">
      <div className="brand">
        <span className="brand-symbol">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 5.5c3-1 5-.5 8 1.5v13c-3-2-5-2.5-8-1.5z" />
            <path d="M20 5.5c-3-1-5-.5-8 1.5v13c3-2 5-2.5 8-1.5z" />
          </svg>
        </span>
        <span>
          Cours-Alygne
          <span className="brand-tag">Catalogue des formations</span>
        </span>
      </div>

      {session && (
        <nav className="auth-tabs" aria-label="Navigation principale">
          <button
            type="button"
            className={onglet === 'catalogue' ? 'is-active' : ''}
            onClick={() => setOnglet('catalogue')}
          >
            Catalogue
          </button>
          <button type="button" onClick={onOuvrirLives}>Lives</button>
          {estApprenantVerifie && (
            <button
              type="button"
              className={onglet === 'mes-cours' ? 'is-active' : ''}
              onClick={() => setOnglet('mes-cours')}
            >
              Mes cours ({enrollmentsCount})
            </button>
          )}
          {session.user.email_verified && (session.user.role === 'teacher' || session.user.role === 'admin') && (
            <button
              type="button"
              className={onglet === 'enseignant' ? 'is-active' : ''}
              onClick={() => setOnglet('enseignant')}
            >
              Gestion cours
            </button>
          )}
          {session.user.email_verified && session.user.role === 'admin' && (
            <button
              type="button"
              className={onglet === 'admin' ? 'is-active' : ''}
              onClick={() => setOnglet('admin')}
            >
              Utilisateurs
            </button>
          )}
          <button
            type="button"
            className={onglet === 'profil' ? 'is-active' : ''}
            onClick={() => setOnglet('profil')}
          >
            Profil
          </button>
        </nav>
      )}

      <div className="nav-actions">
        <button
          type="button"
          className="glass-button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
          title={darkMode ? 'Mode clair' : 'Mode sombre'}
        >
          {darkMode ? '☀️ ' : '🌙 '}
        </button>
        {session ? (
          <>
            <div className="user-pill">
              <strong>{session.user.name}</strong>
              <span>{ROLE_LABELS[session.user.role] || session.user.role}</span>
            </div>
            <button type="button" className="glass-button" onClick={onDeconnexion}>
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <button type="button" className="glass-button" onClick={() => onOuvrirConnexion(null)}>
              Connexion
            </button>
            <button type="button" className="primary-button nav-cta" onClick={onOuvrirInscription}>
              Inscription
            </button>
          </>
        )}
      </div>
    </header>
  );
}

export default EnTeteAccueil;
