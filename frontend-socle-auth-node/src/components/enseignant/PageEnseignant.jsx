import { useEffect, useState } from 'react';
import FenetreInscription from '../inscriptions/FenetreInscription.jsx';
import GestionCours from './GestionCours.jsx';
import CreationCours from './CreationCours.jsx';
import BoutonIcone from '../commun/BoutonIcone.jsx';
import { deleteCourseRequest, getAllCoursesRequest, publishCourseRequest } from '../../services/api.js';
import '../commun/GestionCours.css';

const CATEGORY_LABELS = { dev: 'Développement', data: 'Data', other: 'Autre' };

function PageEnseignant({ session, onSessionMiseAJour, onSelectionnerCours }) {
  const [courses, setCourses] = useState([]);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionCours, setActionCours] = useState(null);
  const estAdmin = session?.user?.role === 'admin';

  const estAutorise = Boolean(
    session?.access_token && session?.user?.email_verified &&
    ['teacher', 'admin'].includes(session?.user?.role)
  );

  useEffect(() => {
    if (!estAutorise) return;
    let actif = true;

    async function charger() {
      setLoading(true);
      setErreur('');
      try {
        const result = await getAllCoursesRequest(onSessionMiseAJour);
        if (actif) setCourses(result.data || []);
      } catch (error) {
        if (actif) setErreur(error.message || 'Impossible de charger les cours.');
      } finally {
        if (actif) setLoading(false);
      }
    }

    charger();
    return () => { actif = false; };
  }, [estAutorise, session?.user?.id, onSessionMiseAJour]);

  function coursCree(course) {
    setCourses(prev => [course, ...prev]);
    setErreur('');
    setMessage('Cours créé en brouillon.');
  }

  async function publier(courseId) {
    if (actionCours) return;
    setActionCours(courseId);
    setMessage('');
    setErreur('');
    try {
      const updated = await publishCourseRequest(courseId, onSessionMiseAJour);
      setCourses(prev => prev.map(course => course.id === courseId ? { ...course, ...updated } : course));
      setMessage('Cours publié.');
    } catch (error) {
      setErreur(error.message || 'Impossible de publier ce cours.');
    } finally {
      setActionCours(null);
    }
  }

  async function supprimer(courseId) {
    if (actionCours) return;
    setActionCours(courseId);
    setMessage('');
    setErreur('');
    try {
      await deleteCourseRequest(courseId, onSessionMiseAJour);
      setCourses(prev => prev.filter(course => course.id !== courseId));
      setMessage('Cours supprimé de votre liste.');
    } catch (error) {
      setErreur(error.message || 'Impossible de supprimer ce cours.');
    } finally {
      setActionCours(null);
    }
  }

  if (!estAutorise) {
    return <p className="glass-alert">Accès réservé aux enseignants et administrateurs avec e-mail vérifié.</p>;
  }

  return (
    <section className="espace-gestion gestion-page gestion-cours">
      <header className="gestion-cours-entete">
        <div>
          <h1>{estAdmin ? 'Tous les cours' : 'Gestion des cours'}</h1>
          {!loading && <p>{courses.length} cours</p>}
        </div>
        <CreationCours onCreation={coursCree} onSessionMiseAJour={onSessionMiseAJour} />
      </header>

      {message && <p className="gestion-feedback succes" role="status">{message}</p>}
      {erreur && <p className="gestion-feedback erreur" role="alert">{erreur}</p>}

      {loading ? (
        <div className="catalog-empty" role="status">Chargement des cours…</div>
      ) : courses.length === 0 ? (
        <div className="catalog-empty">Aucun cours pour le moment. Utilisez le bouton + pour en créer un.</div>
      ) : (
        <div className="gestion-liste-cours">
          {courses.map(course => {
            const peutGerer = estAdmin || course.teacherId === session.user.id;
            const occupe = Boolean(actionCours);
            return (
              <article key={course.id} className="g-carte gestion-carte-cours" aria-busy={actionCours === course.id}>
                <div className="catalog-card-head">
                  <span className="category-badge">{CATEGORY_LABELS[course.category] || 'Formation'}</span>
                  <span className={`gestion-statut ${course.status === 'PUBLIE' ? 'est-publie' : 'est-brouillon'}`}>
                    {course.status === 'PUBLIE' ? 'Publié' : 'Brouillon'}
                  </span>
                </div>
                <h2>{course.title}</h2>
                <p className="gestion-cours-description">{course.description || 'Aucune description.'}</p>

                <div className="gestion-actions-cours" role="group" aria-label={`Actions pour ${course.title}`}>
                  <BoutonIcone icone="voir" label="Consulter le cours" disabled={occupe} onClick={() => onSelectionnerCours(course.id)} />
                  <GestionCours course={course} session={session} disabled={occupe} onSessionMiseAJour={onSessionMiseAJour} onCourseUpdated={updated => setCourses(prev => prev.map(item => item.id === updated.id ? { ...item, ...updated } : item))} />
                  {course.status === 'PUBLIE' && (
                    <FenetreInscription course={course} onSessionMiseAJour={onSessionMiseAJour} disabled={occupe} />
                  )}
                  {peutGerer && course.status === 'BROUILLON' && (
                    <BoutonIcone icone="publier" label="Publier le cours" disabled={occupe} onClick={() => publier(course.id)} />
                  )}
                  {peutGerer && course.status !== 'ARCHIVE' && (
                    <BoutonIcone icone="supprimer" label="Supprimer le cours" className="gestion-bouton-danger" disabled={occupe} onClick={() => supprimer(course.id)} />
                  )}
                </div>

              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default PageEnseignant;
