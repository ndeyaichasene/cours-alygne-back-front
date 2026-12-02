import { useEffect, useState } from 'react';
import EnTeteCours from './EnTeteCours.jsx';
import ListeModulesCours from './ListeModulesCours.jsx';
import {
  getCourseModules,
  getModuleLessons,
  getMyEnrollments,
  getCourseForDisplay,
  selfEnrollCourse,
  updateLessonProgress,
} from '../../services/api.js';

function DetailCours({ courseId, session, onRetour, onOuvrirConnexion, onSessionMiseAJour }) {
  const [course, setCourse] = useState(null);
  const [modulesWithLessons, setModulesWithLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [erreur, setErreur] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const estApprenant = session?.user?.role === 'learner';
  const emailVerifie = Boolean(session?.user?.email_verified);

  useEffect(() => {
    if (!courseId) return;
    let actif = true;

    async function chargerCours() {
      setLoading(true);
      setErreur('');
      try {
        const [courseData, modulesRes] = await Promise.all([
          getCourseForDisplay(courseId, onSessionMiseAJour),
          getCourseModules(courseId, 1, 100, onSessionMiseAJour),
        ]);
        const sortedModules = [...(modulesRes.data || [])].sort((a, b) => a.position - b.position);
        const lessonsList = await Promise.all(
          sortedModules.map(async (mod) => {
            const lessons = mod.locked ? [] : await getModuleLessons(mod.id, onSessionMiseAJour);
            return { ...mod, lessons: [...(lessons || [])].sort((a, b) => a.position - b.position) };
          })
        );
        let currentEnrollment = null;
        if (estApprenant && emailVerifie) {
            const myEnrollments = await getMyEnrollments({ page: 1, perPage: 100 }, onSessionMiseAJour);
            currentEnrollment = (myEnrollments.data || []).find((e) => e.courseId === courseId) || null;
        }
        if (!actif) return;
        setCourse(courseData);
        setModulesWithLessons(lessonsList);
        setEnrollment(currentEnrollment);
      } catch (err) {
        if (!actif) return;
        setErreur(err.message || 'Impossible de charger ce cours.');
      } finally {
        if (actif) setLoading(false);
      }
    }

    chargerCours();
    return () => { actif = false; };
  }, [courseId, session?.user?.id, session?.user?.role, emailVerifie, reloadKey, onSessionMiseAJour]);

  async function gererInscriptionCours() {
    if (!session) { onOuvrirConnexion(); return; }
    if (!estApprenant || !emailVerifie || actionLoading) return;
    setActionLoading(true);
    setStatusMsg('');
    try {
      await selfEnrollCourse(courseId, onSessionMiseAJour);
      const refreshed = await getMyEnrollments({ page: 1, perPage: 100 }, onSessionMiseAJour);
      setEnrollment((refreshed.data || []).find((e) => e.courseId === courseId) || null);
      setStatusMsg('Vous êtes maintenant enrôlé à ce cours !');
      setReloadKey(value => value + 1);
    } catch (err) {
      setStatusMsg(err.message || "L'enrôlement au cours a échoué.");
    } finally {
      setActionLoading(false);
    }
  }

  async function basculerLecon(lessonId, currentlyCompleted) {
    if (!enrollment) return;
    setStatusMsg('');
    try {
      await updateLessonProgress(enrollment.id, lessonId, !currentlyCompleted, onSessionMiseAJour);
      const refreshed = await getMyEnrollments({ page: 1, perPage: 100 }, onSessionMiseAJour);
      setEnrollment((refreshed.data || []).find((e) => e.courseId === courseId) || null);
    } catch (err) {
      setStatusMsg(err.message || 'Impossible de mettre à jour la progression.');
    }
  }

  const completedSet = new Set(
    (enrollment?.lessonProgress || []).filter((p) => p.completed).map((p) => p.lessonId)
  );

  return (
    <div className="home-shell">
      <header className="home-navbar">
        <button type="button" className="glass-button" onClick={onRetour}>
          ← Retour au catalogue
        </button>
        {session ? (
          <div className="user-pill">
            <strong>{session.user.name}</strong>
            <span>{session.user.email}</span>
          </div>
        ) : (
          <button type="button" className="primary-button nav-cta" onClick={onOuvrirConnexion}>
            Se connecter
          </button>
        )}
      </header>
      <main className="home-content detail-content">
        {loading ? (
          <div className="catalog-empty">Chargement du contenu du cours...</div>
        ) : erreur ? (
          <div className="glass-alert" role="alert">{erreur}</div>
        ) : (
          <>
            <EnTeteCours
              course={course}
              session={session}
              estApprenant={estApprenant}
              emailVerifie={emailVerifie}
              enrollment={enrollment}
              actionLoading={actionLoading}
              statusMsg={statusMsg}
              onInscrire={gererInscriptionCours}
              onOuvrirConnexion={onOuvrirConnexion}
            />
            <ListeModulesCours
              modulesWithLessons={modulesWithLessons}
              completedSet={completedSet}
              enrollment={enrollment}
              session={session}
              estApprenant={estApprenant}
              onBasculerLecon={basculerLecon}
              onInscrire={gererInscriptionCours}
              onOuvrirConnexion={onOuvrirConnexion}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default DetailCours;
