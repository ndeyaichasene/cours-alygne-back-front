import { useEffect, useRef, useState } from "react";
import {
  createLiveRequest,
  getAllCoursesRequest,
  updateLiveRequest,
} from "../../services/api.js";
import IconeLive from "./IconeLive.jsx";
import {
  ajouterMinutes,
  dateHeure,
  dateLocale,
  dureeSeance,
  modesAcces,
  prochainHoraire,
} from "./live-format.js";
const dureesRapides = [60, 90, 120, 180];

export default function CreationLiveModal({
  session,
  onClose,
  onCreated,
  onSessionUpdate,
  onGererCours,
  initialLive = null,
  presentation = "modal",
}) {
  const dialog = useRef(null);
  const courseInput = useRef(null);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [courseError, setCourseError] = useState("");
  const [revision, setRevision] = useState(0);
  const [courseId, setCourseId] = useState(initialLive?.course_id || "");
  const [title, setTitle] = useState(initialLive?.title || "");
  const [description, setDescription] = useState(
    initialLive?.description || "",
  );
  const [accessMode, setAccessMode] = useState(
    initialLive?.access_mode || "enrolled_only",
  );
  const [scheduledAt, setScheduledAt] = useState(
    () => dateLocale(initialLive?.scheduled_at) || prochainHoraire(),
  );
  const [endAt, setEndAt] = useState(
    () =>
      dateLocale(initialLive?.scheduled_end_at) ||
      ajouterMinutes(scheduledAt, 60),
  );
  const [capacity, setCapacity] = useState(
    initialLive ? (initialLive.max_participants ?? 30) : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const duration = Math.round(
    (new Date(endAt) - new Date(scheduledAt)) / 60_000,
  );
  const selectedCourse = courses.find((course) => course.id === courseId);
  const isPage = presentation === "page";
  useEffect(() => {
    if (isPage) return;
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, [isPage]);
  useEffect(() => {
    let active = true;
    setCoursesLoading(true);
    setCourseError("");
    getAllCoursesRequest(onSessionUpdate)
      .then((result) => {
        if (active)
          setCourses(
            (result.data || []).filter(
              (course) =>
                course.teacherId === session.user.id &&
                course.status !== "ARCHIVE",
            ),
          );
      })
      .catch((err) => {
        if (active)
          setCourseError(err.message || "Impossible de charger vos cours.");
      })
      .finally(() => {
        if (active) setCoursesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session.user.id, onSessionUpdate, revision]);
  useEffect(() => {
    if (!coursesLoading) courseInput.current?.focus();
  }, [coursesLoading]);

  async function submit(event) {
    event.preventDefault();

    if (loading || !courseId) return;

    const start = new Date(scheduledAt);
    const end = new Date(endAt);

    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start
    ) {
      setError('La fin de la séance doit être postérieure au début.');
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      setError('Indiquez le nombre de places pour cette séance.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const body = {
        course_id: courseId,
        title: title.trim(),
        description: description.trim() || null,
        access_mode: accessMode,
        scheduled_at: start.toISOString(),
        scheduled_end_at: end.toISOString(),
        max_participants: capacity,
      };

      const data = initialLive
        ? await updateLiveRequest(initialLive.id, body, onSessionUpdate)
        : await createLiveRequest(body, onSessionUpdate);

      onCreated(data.live);
      onClose();
    } catch (err) {
      setError(
        err.message || 'Impossible de sauvegarder cette séance.'
      );
    } finally {
      setLoading(false);
    }
  }
  const content = (
    <>
      <header className="live-page-heading">
        <div>
          <span className="live-eyebrow">CLASSE EN LIGNE</span>
          <h1 id="create-live-title">
            {initialLive ? "Modifier le direct" : "Programmer un direct"}
          </h1>
        </div>
        <button
          className="live-secondary-button"
          type="button"
          onClick={onClose}
          disabled={loading}
        >
          <IconeLive nom="retour" taille={18} />
          Retour aux directs
        </button>
      </header>
      {coursesLoading ? (
        <p className="live-empty" role="status">
          Chargement de vos cours…
        </p>
      ) : courseError ? (
        <div className="live-empty">
          <p className="glass-alert" role="alert">
            {courseError}
          </p>
          <button
            className="live-secondary-button"
            type="button"
            onClick={() => setRevision((value) => value + 1)}
          >
            Réessayer
          </button>
        </div>
      ) : !courses.length ? (
        <div className="live-empty">
          <span className="live-empty-icon">
            <IconeLive nom="livre" taille={32} />
          </span>
          <h2>Créez d’abord votre cours</h2>
          <p>
            Associez chaque direct à l’un de vos cours pour retrouver vos
            apprenants.
          </p>
          {onGererCours && (
            <button
              className="live-main-button"
              type="button"
              onClick={onGererCours}
            >
              Gérer mes cours
            </button>
          )}
        </div>
      ) : (
        <div className="live-creation-grid">
          <form className="live-form live-planning-form" onSubmit={submit}>
            <header className="live-form-banner">
              <span className="live-summary-icon">
                <IconeLive nom="calendrier" taille={27} />
              </span>
              <div>
                <span className="live-eyebrow">LE RENDEZ-VOUS</span>
                <h2>Quand se retrouve la classe ?</h2>
                <p>
                  Vos apprenants inscrits retrouveront cette séance dans leur
                  espace.
                </p>
              </div>
            </header>
            <div className="live-form-body">
              <div className="field">
                <label htmlFor="live-course">Cours concerné</label>
                <select
                  ref={courseInput}
                  id="live-course"
                  required
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                  disabled={loading}
                >
                  <option value="" disabled>
                    Sélectionnez l’un de vos cours
                  </option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                      {course.status === "BROUILLON" ? " · Brouillon" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="live-title">Titre de la séance</label>
                <input
                  id="live-title"
                  required
                  minLength={3}
                  maxLength={160}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Ex. : Atelier pratique sur React"
                  disabled={loading}
                />
              </div>
              <div className="field">
                <label htmlFor="live-description">
                  Consignes ou description{" "}
                  <span className="live-optional">Facultatif</span>
                </label>
                <textarea
                  id="live-description"
                  rows={4}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Ce que vos apprenants doivent préparer avant la séance…"
                  disabled={loading}
                />
                <small className="live-compteur-chars">
                  {description.length}/2000
                </small>
              </div>
              <div className="live-dates-grid">
                <div className="field">
                  <label htmlFor="live-date">Début de la séance</label>
                  <input
                    id="live-date"
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(event) => {
                      const value = event.target.value;
                      setScheduledAt(value);
                      setEndAt(
                        ajouterMinutes(value, duration > 0 ? duration : 60),
                      );
                    }}
                    disabled={loading}
                  />
                </div>
                <div className="field">
                  <label htmlFor="live-end-date">Fin de la séance</label>
                  <input
                    id="live-end-date"
                    type="datetime-local"
                    required
                    min={scheduledAt || undefined}
                    value={endAt}
                    onChange={(event) => setEndAt(event.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>
              <div
                className="live-durees-rapides"
                role="group"
                aria-labelledby="live-duration-label"
              >
                <div>
                  <span id="live-duration-label">Durée rapide</span>
                  <strong>{dureeSeance(scheduledAt, endAt)}</strong>
                </div>
                <div>
                  {dureesRapides.map((minutes) => (
                    <button
                      key={minutes}
                      className={duration === minutes ? "actif" : ""}
                      aria-pressed={duration === minutes}
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setEndAt(ajouterMinutes(scheduledAt, minutes))
                      }
                    >
                      {minutes === 90 ? "1 h 30" : `${minutes / 60} h`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field live-capacity-field">
                <label htmlFor="live-capacity">Nombre de places</label>

                <input
                  id="live-capacity"
                  type="number"
                  min={1}
                  step={1}
                  required
                  placeholder="Ex. : 15, 40, 80…"
                  value={capacity}
                  onChange={(event) =>
                    setCapacity(
                      event.target.value === '' ? '' : Number(event.target.value)
                    )
                  }
                  disabled={loading}
                />

                <small className="live-hint">
                  Choisissez la capacité de ce live, professeur compris.
                </small>
              </div>
              <fieldset className="live-access-modes" disabled={loading}>
                <legend>Lien pour les invités</legend>
                <p className="live-hint">
                  Les apprenants vérifiés inscrits à ce cours entrent
                  directement dans les trois modes.
                </p>
                <div className="live-modes-grid">
                  {modesAcces.map((mode) => (
                    <label
                      key={mode.value}
                      className={`live-access-option${accessMode === mode.value ? " is-selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="live-access"
                        value={mode.value}
                        checked={accessMode === mode.value}
                        onChange={() => setAccessMode(mode.value)}
                      />
                      <span className="live-access-choice-icon">
                        <IconeLive nom={mode.icon} />
                      </span>
                      <span>
                        <strong>{mode.title}</strong>
                        <small>{mode.detail}</small>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {error && (
                <p className="glass-alert" role="alert">
                  {error}
                </p>
              )}
            </div>
            <footer className="live-modal-actions">
              <button
                className="live-secondary-button"
                type="button"
                onClick={onClose}
                disabled={loading}
              >
                Annuler
              </button>
              <button
                className="live-main-button"
                type="submit"
                disabled={loading || !courseId}
              >
                <IconeLive nom="calendrier" taille={19} />
                {loading
                  ? "Enregistrement…"
                  : initialLive
                    ? "Enregistrer les modifications"
                    : "Programmer la séance"}
              </button>
            </footer>
          </form>
          <aside
            className="live-planning-aside"
            aria-label="Aperçu de la séance"
          >
            <article className="live-preview-card">
              <div className="live-card-top">
                <span className="live-badge">À venir</span>
                <IconeLive nom="video" />
              </div>
              <span className="live-eyebrow">APERÇU APPRENANT</span>
              <h2>{title.trim() || "Titre de votre séance"}</h2>
              <p className="live-course-name">
                {selectedCourse?.title || "Votre cours"}
              </p>
              <ul className="live-facts">
                <li>
                  <IconeLive nom="calendrier" taille={18} />
                  {dateHeure(scheduledAt)}
                </li>
                <li>
                  <IconeLive nom="horloge" taille={18} />
                  {dureeSeance(scheduledAt, endAt)}
                </li>
                <li>
                  <IconeLive nom="personnes" taille={18} />
                  {capacity || "—"} place(s)
                </li>
              </ul>
            </article>
            <article className="live-tips">
              <h3>Prêt pour une classe fluide ?</h3>
              <p>
                <IconeLive nom="ecran" taille={18} />
                Préparez les documents à partager.
              </p>
              <p>
                <IconeLive nom="micro" taille={18} />
                Utilisez un casque pour éviter l’écho.
              </p>
              <p>
                <IconeLive nom="video" taille={18} />
                Testez vos appareils avant d’entrer.
              </p>
            </article>
          </aside>
        </div>
      )}
    </>
  );
  return isPage ? (
    <section
      className="live-page live-creation-page"
      aria-labelledby="create-live-title"
    >
      {content}
    </section>
  ) : (
    <dialog
      ref={dialog}
      className="live-dialog live-planning-dialog"
      aria-labelledby="create-live-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onClose();
      }}
    >
      {content}
    </dialog>
  );
}
