import { useState } from 'react';
import PanneauBienvenue from './PanneauBienvenue.jsx';
import Connexion from './Connexion.jsx';
import Inscription from './Inscription.jsx';

function DecorationFormulaire() {
  return (
    <div className="form-decoration" aria-hidden="true">
      <span className="decor-orbit"></span>
      <span className="decor-grid"></span>
      <span className="decor-leaf"></span>
      <span className="study-badge study-js">JS</span>
      <span className="study-badge study-ts">TS</span>
      <span className="study-badge study-react">
        <svg viewBox="0 0 100 90" fill="none" stroke="currentColor" strokeWidth="4">
          <ellipse cx="50" cy="45" rx="41" ry="16" />
          <ellipse cx="50" cy="45" rx="41" ry="16" transform="rotate(60 50 45)" />
          <ellipse cx="50" cy="45" rx="41" ry="16" transform="rotate(120 50 45)" />
          <circle cx="50" cy="45" r="6" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <div className="study-books"><span>JS</span><span>TS</span><span>React</span></div>
    </div>
  );
}

function EspaceAuthVue({ page, pendingCourseId, onConnexion, onChangerPage, onRetourAccueil }) {
  const [message, setMessage] = useState('');

  function gererInscriptionReussie() {
    setMessage('Inscription réussie ! Vérifiez votre e-mail puis connectez-vous pour accéder aux cours.');
    onChangerPage('connexion');
  }

  function changerPage(nouvellePage) {
    setMessage('');
    onChangerPage(nouvellePage);
  }

  return (
    <main className={page === 'inscription' ? 'auth-shell signup' : 'auth-shell'}>
      <PanneauBienvenue />
      <section className="form-panel" aria-label="Authentification">
        <DecorationFormulaire />
        <div className="form-topbar">
          <button type="button" className="back-home-button" onClick={onRetourAccueil}>
            ← Catalogue
          </button>
          <nav className="auth-tabs" aria-label="Authentification">
            <button
              type="button"
              className={page === 'connexion' ? 'is-active' : ''}
              aria-pressed={page === 'connexion'}
              onClick={() => changerPage('connexion')}
            >
              Connexion
            </button>
            <button
              type="button"
              className={page === 'inscription' ? 'is-active' : ''}
              aria-pressed={page === 'inscription'}
              onClick={() => changerPage('inscription')}
            >
              Inscription
            </button>
          </nav>
        </div>
        {page === 'connexion' ? (
          <Connexion
            onConnexion={onConnexion}
            message={message}
            setMessage={setMessage}
            infoContexte={pendingCourseId ? 'Connectez-vous pour accéder au contenu de ce cours.' : ''}
          />
        ) : (
          <Inscription onInscription={gererInscriptionReussie} />
        )}
      </section>
    </main>
  );
}

export default EspaceAuthVue;
