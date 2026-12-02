import { useEffect, useState } from 'react';

import EnTeteAccueil from './EnTeteAccueil.jsx';
import BanniereVerificationEmail from '../auth/BanniereVerificationEmail.jsx';
import SectionCatalogue from '../cours/SectionCatalogue.jsx';
import SectionMesInscriptions from '../inscriptions/SectionMesInscriptions.jsx';
import PageProfil from '../profil/PageProfil.jsx';
import PageEnseignant from '../enseignant/PageEnseignant.jsx';
import PageAdmin from '../administration/PageAdmin.jsx';

import {
  getMyEnrollments,
  getPublishedCourses,
  resendVerificationRequest,
  saveStoredSession,
  verifyEmailRequest,
} from '../../services/api.js';

function PageAccueil({
  ongletInitial = 'catalogue',
  session,
  onOuvrirConnexion,
  onOuvrirInscription,
  onDeconnexion,
  onSelectionnerCours,
  onSessionMiseAJour,
  onOuvrirLives,
  darkMode,
  onToggleDarkMode,
}) {
  const [onglet, setOnglet] = useState(ongletInitial);

  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    per_page: 9,
    total: 0,
    total_pages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categorie, setCategorie] = useState('');

  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState('');

  const [enrollments, setEnrollments] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [erreurInscriptions, setErreurInscriptions] = useState('');

  const [verifyToken, setVerifyToken] = useState('');
  const [verifyMessage, setVerifyMessage] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);

  const estApprenantVerifie =
    Boolean(session?.user?.email_verified) &&
    session?.user?.role === 'learner';

  // Charger les cours du catalogue.
  useEffect(() => {
    let actif = true;

    async function chargerCatalogue() {
      setLoading(true);
      setErreur('');

      try {
        const result = await getPublishedCourses({
          page: meta.page,
          perPage: 9,
          search: searchQuery.trim() || categorie,
        });

        if (!actif) return;

        setCourses(result.data || []);

        if (result.meta) {
          setMeta(result.meta);
        }
      } catch (error) {
        if (actif) {
          setErreur(
            error.message ||
            'Impossible de charger le catalogue des cours.'
          );
        }
      } finally {
        if (actif) {
          setLoading(false);
        }
      }
    }

    chargerCatalogue();

    return () => {
      actif = false;
    };
  }, [meta.page, searchQuery, categorie]);

  // Charger les inscriptions des apprenants vérifiés.
  useEffect(() => {
    if (!estApprenantVerifie) {
      setEnrollments([]);
      setLoadingEnrollments(false);
      setErreurInscriptions('');
      return;
    }

    let actif = true;

    async function chargerInscriptions() {
      setLoadingEnrollments(true);
      setErreurInscriptions('');

      try {
        const result = await getMyEnrollments(
          { page: 1, perPage: 100 },
          onSessionMiseAJour
        );

        if (actif) {
          setEnrollments(result.data || []);
        }
      } catch (error) {
        if (actif) {
          setEnrollments([]);
          setErreurInscriptions(
            error.message ||
            'Impossible de charger vos inscriptions.'
          );
        }
      } finally {
        if (actif) {
          setLoadingEnrollments(false);
        }
      }
    }

    chargerInscriptions();

    return () => {
      actif = false;
    };
  }, [
    session?.user?.id,
    estApprenantVerifie,
    onSessionMiseAJour,
  ]);

  function rechercher(event) {
    event.preventDefault();

    setCategorie('');
    setMeta(prev => ({
      ...prev,
      page: 1,
    }));
    setSearchQuery(searchInput);
  }

  function choisirCategorie(cat) {
    setSearchInput('');
    setSearchQuery('');
    setCategorie(cat);

    setMeta(prev => ({
      ...prev,
      page: 1,
    }));
  }

  function gererClicCours(courseId) {
    onSelectionnerCours(courseId);
  }

  async function renvoyerVerification() {
    if (verifyLoading) return;

    setVerifyLoading(true);
    setVerifyMessage('');

    try {
      const result = await resendVerificationRequest(
        onSessionMiseAJour
      );

      const debugToken = result?.debug?.verification_token;

      if (debugToken) {
        setVerifyToken(debugToken);
        setVerifyMessage(
          `E-mail envoyé. Jeton dev : ${debugToken}`
        );
      } else {
        setVerifyMessage(
          result?.message || 'E-mail envoyé.'
        );
      }
    } catch (error) {
      setVerifyMessage(
        error.message ||
        'Impossible d’envoyer la vérification.'
      );
    } finally {
      setVerifyLoading(false);
    }
  }

  async function confirmerEmail(event) {
    event.preventDefault();

    if (verifyLoading || !verifyToken.trim()) return;

    setVerifyLoading(true);
    setVerifyMessage('');

    try {
      await verifyEmailRequest(verifyToken.trim());

      const updated = {
        ...session,
        user: {
          ...session.user,
          email_verified: true,
          email_verified_at: new Date().toISOString(),
        },
      };

      saveStoredSession(updated);
      onSessionMiseAJour(updated);

      setVerifyToken('');
      setVerifyMessage(
        'Adresse e-mail vérifiée ! Vous pouvez maintenant vous inscrire aux cours.'
      );
    } catch (error) {
      setVerifyMessage(
        error.message || 'Jeton de vérification invalide.'
      );
    } finally {
      setVerifyLoading(false);
    }
  }

  const enrollmentByCourseId = new Map(
    enrollments.map(item => [item.courseId, item])
  );

  return (
    <div className="home-shell">
      <EnTeteAccueil
        session={session}
        onOuvrirLives={onOuvrirLives}
        onglet={onglet}
        setOnglet={setOnglet}
        estApprenantVerifie={estApprenantVerifie}
        enrollmentsCount={enrollments.length}
        onOuvrirConnexion={onOuvrirConnexion}
        onOuvrirInscription={onOuvrirInscription}
        onDeconnexion={onDeconnexion}
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
      />

      <main className="home-content">
        {session && !session.user.email_verified && (
          <BanniereVerificationEmail
            verifyToken={verifyToken}
            setVerifyToken={setVerifyToken}
            verifyMessage={verifyMessage}
            verifyLoading={verifyLoading}
            onRenvoyer={renvoyerVerification}
            onConfirmer={confirmerEmail}
          />
        )}

        {onglet === 'enseignant' && session ? (
          <PageEnseignant
            session={session}
            onSessionMiseAJour={onSessionMiseAJour}
            onSelectionnerCours={onSelectionnerCours}
          />
        ) : onglet === 'admin' && session ? (
          <PageAdmin
            session={session}
            onSessionMiseAJour={onSessionMiseAJour}
          />
        ) : onglet === 'profil' && session ? (
          <PageProfil
            session={session}
            onSessionMiseAJour={onSessionMiseAJour}
            onOuvrirConnexion={onOuvrirConnexion}
          />
        ) : onglet === 'mes-cours' && estApprenantVerifie ? (
          erreurInscriptions ? (
            <p className="glass-alert" role="alert">
              {erreurInscriptions}
            </p>
          ) : (
            <SectionMesInscriptions
              enrollments={enrollments}
              loadingEnrollments={loadingEnrollments}
              onVoirCatalogue={() => setOnglet('catalogue')}
              onSelectionnerCours={onSelectionnerCours}
            />
          )
        ) : (
          <SectionCatalogue
            session={session}
            courses={courses}
            meta={meta}
            setMeta={setMeta}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            searchQuery={searchQuery}
            categorie={categorie}
            loading={loading}
            erreur={erreur}
            enrollmentByCourseId={enrollmentByCourseId}
            onRechercher={rechercher}
            onChoisirCategorie={choisirCategorie}
            onClicCours={gererClicCours}
          />
        )}
      </main>
    </div>
  );
}

export default PageAccueil;