import IconeLive from "./IconeLive.jsx";

export default function CadreLives({
  session,
  darkMode,
  onTheme,
  onAccueil,
  onCours,
  onProfil,
  onDeconnexion,
  recherche,
  onRechercher,
  children,
}) {
  const user = session.user;
  return (
    <div className="lives-layout">
      <aside className="lives-sidebar" aria-label="Navigation des lives">
        <button className="lives-brand" type="button" onClick={onAccueil}>
          <span>
            <IconeLive nom="livre" taille={25} />
          </span>
          <strong>
            Cours-Alygne<small>Apprendre, ensemble.</small>
          </strong>
        </button>
        <span className="lives-nav-label">VOTRE ESPACE</span>
        <nav>
          <button type="button" onClick={onAccueil}>
            <IconeLive nom="accueil" />
            Catalogue public
          </button>
          <button type="button" onClick={onCours}>
            <IconeLive nom="livre" />
            {user.role === "teacher" ? "Mes formations" : "Mes cours"}
          </button>
          <button type="button" className="is-active" aria-current="page">
            <IconeLive nom="video" />
            {user.role === "teacher" ? "Gérer les directs" : "Les directs"}
          </button>
        </nav>
        <div className="lives-sidebar-note">
          <IconeLive nom="personnes" taille={27} />
          <strong>Votre classe, partout.</strong>
          <p>Le savoir se partage aussi en direct.</p>
        </div>
        <nav className="lives-sidebar-bottom">
          <button type="button" onClick={onProfil}>
            <IconeLive nom="profil" />
            Mon profil
          </button>
          <button type="button" onClick={onDeconnexion}>
            <IconeLive nom="quitter" />
            Se déconnecter
          </button>
        </nav>
      </aside>
      <div className="lives-workspace">
        <header className="lives-topbar">
          <label className="lives-search">
            <IconeLive nom="calendrier" taille={19} />
            <span className="live-sr-only">Rechercher une séance</span>
            <input
              type="search"
              value={recherche}
              onChange={(event) => onRechercher(event.target.value)}
              placeholder="Rechercher une séance…"
            />
          </label>
          <div className="lives-account">
            <button
              className="live-action-icon"
              type="button"
              onClick={onTheme}
              aria-label={
                darkMode ? "Activer le thème clair" : "Activer le thème sombre"
              }
            >
              <IconeLive nom="soleil" taille={19} />
            </button>
            <span className="live-avatar">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{user.name}</strong>
              <small>
                {user.role === "teacher"
                  ? "Formateur"
                  : user.role === "admin"
                    ? "Administrateur"
                    : "Apprenant"}
              </small>
            </div>
          </div>
        </header>
        <main className="lives-main">{children}</main>
      </div>
    </div>
  );
}
