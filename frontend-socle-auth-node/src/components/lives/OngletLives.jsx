import { useEffect, useState } from "react";
import {
  endLiveRequest,
  joinLiveRequest,
  listLivesRequest,
  startLiveRequest,
} from "../../services/api.js";
import CreationLiveModal from "./CreationLiveModal.jsx";
import AccesLive from "./AccesLive.jsx";
import IconeLive from "./IconeLive.jsx";
import ResumeLives from "./ResumeLives.jsx";
import CarteLive from "./CarteLive.jsx";
import DetailLive from "./DetailLive.jsx";

const filtres = [
  { valeur: "all", label: "Toutes" },
  { valeur: "scheduled", label: "À venir" },
  { valeur: "live", label: "En direct" },
  { valeur: "ended", label: "Terminées" },
];

export default function OngletLives({
  session,
  onSessionUpdate,
  onGererCours,
  recherche = "",
}) {
  const [lives, setLives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingLive, setEditingLive] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [activeLive, setActiveLive] = useState(null);
  const [activeTicket, setActiveTicket] = useState("");
  const [busy, setBusy] = useState(false);
  const [filtre, setFiltre] = useState("all");
  const [aTerminer, setATerminer] = useState(null);
  const user = session?.user;
  const isTeacher = Boolean(user?.role === "teacher" && user.email_verified);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [showCreateModal, selectedId, activeTicket]);

  async function loadLives() {
    const data = await listLivesRequest(onSessionUpdate);
    setLives(data.lives || []);
  }
  useEffect(() => {
    let active = true;
    let timer;
    setLoading(true);
    async function load() {
      try {
        const data = await listLivesRequest(onSessionUpdate);
        if (active) {
          setLives(data.lives || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message || "Impossible de charger les lives.");
      } finally {
        if (active) setLoading(false);
      }
      if (active) timer = setTimeout(load, 15_000);
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [session?.user?.id, onSessionUpdate]);

  async function enter(live) {
    if (busy) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const join = await joinLiveRequest(live.slug, undefined, onSessionUpdate);
      setActiveLive(live);
      setActiveTicket(join.ticket);
    } catch (err) {
      setError(err.message || "Impossible de rejoindre le live.");
    } finally {
      setBusy(false);
    }
  }
  async function end(live) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { live: ended } = await endLiveRequest(live.id, onSessionUpdate);
      setLives((previous) =>
        previous.map((item) =>
          item.id === live.id ? { ...item, ...ended } : item,
        ),
      );
      setFeedback(
        live.status === "live"
          ? "Le live est terminé."
          : "La séance a été annulée.",
      );
      setATerminer(null);
    } catch (err) {
      setError(err.message || "Impossible de terminer le live.");
    } finally {
      setBusy(false);
    }
  }
  async function start(live) {
    if (busy) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const { live: updated } = await startLiveRequest(
        live.id,
        onSessionUpdate,
      );
      setLives((previous) =>
        previous.map((item) =>
          item.id === live.id ? { ...item, ...updated } : item,
        ),
      );
      setSelectedId(live.id);
      setFeedback("Le direct est ouvert. Vous pouvez entrer dans la salle.");
    } catch (err) {
      setError(err.message || "Impossible de démarrer le direct.");
    } finally {
      setBusy(false);
    }
  }
  async function copy(slug) {
    const url = `${window.location.origin}/live/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Lien du live copié.");
    } catch {
      setFeedback(`Lien à copier : ${url}`);
    }
  }
  function leave() {
    setActiveLive(null);
    setActiveTicket("");
    loadLives().catch((err) => setError(err.message));
  }

  if (activeLive && activeTicket)
    return (
      <AccesLive
        key={activeTicket}
        live={activeLive}
        ticket={activeTicket}
        isOwnerTeacher={isTeacher && activeLive.teacher_id === user.id}
        onSessionUpdate={onSessionUpdate}
        onLeave={leave}
        onEnded={leave}
      />
    );
  if (showCreateModal)
    return (
      <CreationLiveModal
        key={editingLive?.id || "nouveau"}
        presentation="page"
        initialLive={editingLive}
        session={session}
        onSessionUpdate={onSessionUpdate}
        onGererCours={onGererCours}
        onClose={() => {
          setShowCreateModal(false);
          setEditingLive(null);
        }}
        onCreated={(live) => {
          setLives((previous) => [
            {
              ...live,
              teacher: live.teacher || { id: user.id, name: user.name },
            },
            ...previous.filter((item) => item.id !== live.id),
          ]);
          setFiltre("all");
          setSelectedId(live.id);
          setFeedback(
            editingLive
              ? "La séance a été mise à jour."
              : "Votre séance est programmée.",
          );
        }}
      />
    );
  const selected = lives.find((live) => live.id === selectedId);
  if (selected)
    return (
      <DetailLive
        live={selected}
        owner={isTeacher && selected.teacher_id === user.id}
        busy={busy}
        error={error}
        feedback={feedback}
        onBack={() => {
          setSelectedId(null);
          setFeedback("");
          setError("");
        }}
        onStart={start}
        onEnter={enter}
        onEdit={(live) => {
          setEditingLive(live);
          setShowCreateModal(true);
        }}
        onEnd={end}
        onCopy={copy}
        onSessionUpdate={onSessionUpdate}
      />
    );
  const affiches = lives.filter(
    (live) =>
      (filtre === "all" || live.status === filtre) &&
      `${live.title} ${live.course?.title || ""}`
        .toLowerCase()
        .includes(recherche.trim().toLowerCase()),
  );

  return (
    <section className="live-page live-agenda" aria-labelledby="lives-title">
      <header className="live-page-heading">
        <div>
          <span className="live-eyebrow">
            {isTeacher ? "VOTRE ESPACE FORMATEUR" : "APPRENDRE, ENSEMBLE"}
          </span>
          <h1 id="lives-title">
            {isTeacher ? "Mes cours en direct" : "Les cours en direct"}
          </h1>
          <p>
            {isTeacher
              ? "Préparez la prochaine rencontre avec vos apprenants."
              : "Un rendez-vous pour apprendre, pratiquer et échanger."}
          </p>
        </div>
        {isTeacher && (
          <button
            className="live-add-button"
            type="button"
            aria-label="Programmer un direct"
            title="Programmer un direct"
            onClick={() => setShowCreateModal(true)}
          >
            <IconeLive nom="ajouter" taille={28} />
          </button>
        )}
      </header>
      <section className="live-intro-banner">
        <div>
          <span className="live-eyebrow">VOTRE CLASSE, PARTOUT</span>
          <h2>
            Animez vos séances avec
            <br />
            image, son et partage d’écran.
          </h2>
          <p>
            Préparez votre rendez-vous, puis ouvrez la salle au moment du cours.
          </p>
        </div>
        <ResumeLives lives={lives} loading={loading} />
      </section>
      {user?.role === "teacher" && !user.email_verified && (
        <p className="glass-alert">
          Vérifiez votre adresse e-mail depuis l’accueil pour programmer un
          direct.
        </p>
      )}
      {error && (
        <p className="glass-alert" role="alert">
          {error}
        </p>
      )}
      {feedback && (
        <p className="live-feedback" role="status">
          {feedback}
        </p>
      )}
      <div className="live-agenda-heading">
        <div>
          <span className="live-eyebrow">VOTRE CALENDRIER</span>
          <h2>
            Les séances <span>{loading ? "…" : lives.length}</span>
          </h2>
        </div>
        <nav className="live-filters" aria-label="Filtrer les séances">
          {filtres.map((item) => (
            <button
              key={item.valeur}
              type="button"
              aria-pressed={filtre === item.valeur}
              className={filtre === item.valeur ? "is-active" : ""}
              onClick={() => setFiltre(item.valeur)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      {aTerminer && (
        <div
          className="live-confirmation"
          role="region"
          aria-label="Confirmer la fin de la séance"
        >
          <p>
            {aTerminer.status === "live"
              ? "Terminer ce live pour tous les participants ?"
              : "Annuler cette séance ?"}{" "}
            <strong>{aTerminer.title}</strong>
          </p>
          <div className="live-card-actions">
            <button
              type="button"
              className="live-secondary-button"
              disabled={busy}
              onClick={() => setATerminer(null)}
            >
              Conserver
            </button>
            <button
              type="button"
              className="live-danger-button"
              disabled={busy}
              onClick={() => end(aTerminer)}
            >
              {busy ? "Patientez…" : "Confirmer"}
            </button>
          </div>
        </div>
      )}
      {loading ? (
        <div className="live-empty" role="status">
          <IconeLive nom="calendrier" taille={38} />
          <h3>Chargement des séances…</h3>
        </div>
      ) : !affiches.length ? (
        <div className="live-empty">
          <span className="live-empty-icon">
            <IconeLive nom="video" taille={34} />
          </span>
          <h3>
            {lives.length
              ? "Aucune séance dans cette catégorie"
              : isTeacher
                ? "Programmez votre premier cours en direct"
                : "Aucun direct pour le moment"}
          </h3>
          <p>
            {lives.length
              ? "Choisissez un autre filtre pour retrouver vos rendez-vous."
              : isTeacher
                ? "Choisissez un cours, un horaire et le mode d’accès. Vos apprenants retrouveront la séance dans leur espace."
                : "Les prochaines séances apparaîtront ici dès leur programmation."}
          </p>
          {isTeacher && !lives.length && (
            <button
              className="live-main-button"
              type="button"
              onClick={() => setShowCreateModal(true)}
            >
              <IconeLive nom="ajouter" taille={18} />
              Programmer une séance
            </button>
          )}
        </div>
      ) : (
        <div className="live-list">
          {affiches.map((live) => (
            <CarteLive
              key={live.id}
              live={live}
              owner={isTeacher && live.teacher_id === user.id}
              busy={busy}
              onEnter={enter}
              onEnd={setATerminer}
              onCopy={copy}
              onDetails={(live) => setSelectedId(live.id)}
              onStart={start}
            />
          ))}
        </div>
      )}
    </section>
  );
}
