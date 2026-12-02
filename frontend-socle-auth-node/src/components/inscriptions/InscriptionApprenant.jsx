import { useEffect, useState } from 'react';
import { enrollStudentRequest, getPublishedCourses } from '../../services/api.js';

function InscriptionApprenant({ course, apprenant, onSessionMiseAJour, onFermer, onEnCoursChange, afficherTitre = true }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [email, setEmail] = useState(apprenant?.email || '');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(!course);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    if (course) return;
    let actif = true;

    async function chargerCours() {
      try {
        const first = await getPublishedCourses({ page: 1, perPage: 100 });
        const liste = [...(first.data || [])];
        for (let page = 2; page <= (first.meta?.total_pages || 1); page++) {
          if (!actif) return;
          const result = await getPublishedCourses({ page, perPage: 100 });
          liste.push(...(result.data || []));
        }
        if (actif) setCourses(liste);
      } catch (error) {
        if (actif) setMessage(error.message || 'Impossible de charger les cours.');
      } finally {
        if (actif) setLoading(false);
      }
    }

    chargerCours();
    return () => { actif = false; };
  }, [course]);

  async function inscrire(event) {
    event.preventDefault();
    if (enCours) return;
    setEnCours(true);
    onEnCoursChange?.(true);
    setMessage('');

    try {
      await enrollStudentRequest(
        course?.id || courseId,
        email.trim().toLowerCase(),
        onSessionMiseAJour
      );
      if (!apprenant) setEmail('');
      setMessage('Apprenant inscrit au cours.');
    } catch (error) {
      setMessage(error.message || 'L’inscription a échoué.');
    } finally {
      setEnCours(false);
      onEnCoursChange?.(false);
    }
  }

  return (
    <form className="inscription-apprenant" onSubmit={inscrire}>
      {afficherTitre && <h3>Inscrire un apprenant</h3>}
      {apprenant && <p>{apprenant.name}</p>}
      {course ? (
        <p>{course.title}</p>
      ) : (
        <div className="field">
          <label htmlFor="enrollment-course">Cours publié</label>
          <select
            id="enrollment-course"
            value={courseId}
            onChange={event => { setCourseId(event.target.value); setMessage(''); }}
            disabled={loading || enCours}
            required
          >
            <option value="">
              {loading ? 'Chargement…' : 'Choisir un cours'}
            </option>
            {courses.map(item => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor={`enrollment-email-${course?.id || 'admin'}`}>
          Adresse e-mail de l’apprenant
        </label>
        <input
          id={`enrollment-email-${course?.id || 'admin'}`}
          type="email"
          placeholder="apprenant@exemple.com"
          value={email}
          onChange={event => { setEmail(event.target.value); setMessage(''); }}
          maxLength={190}
          disabled={enCours}
          readOnly={Boolean(apprenant)}
          required
        />
      </div>
      <div className="gestion-fenetre-actions">
        <button
          type="submit"
          className="g-btn principal"
          disabled={enCours || loading || !(course?.id || courseId)}
        >
          {enCours ? 'Inscription…' : 'Inscrire l’apprenant'}
        </button>
        {onFermer && (
          <button type="button" className="g-btn" onClick={onFermer} disabled={enCours}>
            Annuler
          </button>
        )}
      </div>
      {message && <p className="status-msg" role="status">{message}</p>}
    </form>
  );
}

export default InscriptionApprenant;
