import { useState } from "react";
import IconeLive from "./IconeLive.jsx";
import LiveModerationPanel from "./LiveModerationPanel.jsx";
import { dateHeure, dureeSeance, modesAcces } from "./live-format.js";

export default function DetailLive({
  live,
  owner,
  busy,
  error,
  feedback,
  onBack,
  onStart,
  onEnter,
  onEdit,
  onEnd,
  onCopy,
  onSessionUpdate,
}) {
  const [confirm, setConfirm] = useState(false);
  const [participants, setParticipants] = useState([]);
  const mode = modesAcces.find((item) => item.value === live.access_mode);
  const status = {
    scheduled: "Programmée",
    live: "En direct",
    ended: "Terminée",
  }[live.status];
  const infos = [
    ["calendrier", "Début", dateHeure(live.scheduled_at)],
    ["horloge", "Fin prévue", dateHeure(live.scheduled_end_at)],
    ["personnes", "Capacité", `${live.max_participants || 30} personnes`],
    [
      "ecran",
      "Durée prévue",
      dureeSeance(live.scheduled_at, live.scheduled_end_at),
    ],
  ];
  return (
    <section className="live-page live-detail-page">
      <header className="live-page-heading">
        <div>
          <span className="live-eyebrow">
            {owner ? "PILOTAGE FORMATEUR" : "VOTRE PROCHAINE CLASSE"}
          </span>
          <h1>Détail du direct</h1>
        </div>
        <button
          className="live-secondary-button"
          type="button"
          onClick={onBack}
        >
          <IconeLive nom="retour" taille={18} />
          Tous les directs
        </button>
      </header>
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
      <header className="live-detail-hero">
        <div>
          <span
            className={`live-badge${live.status === "live" ? " is-live" : ""}`}
          >
            {status}
          </span>
          <h2>{live.title}</h2>
          <p className="live-course-name">
            <IconeLive nom="livre" taille={18} />
            {live.course?.title || "Cours en direct"}
          </p>
          {live.description && (
            <p className="live-detail-description">{live.description}</p>
          )}
          <div className="live-card-actions">
            {live.status !== "ended" && (
              <button
                className="live-main-button"
                type="button"
                disabled={busy}
                onClick={() =>
                  owner && live.status === "scheduled"
                    ? onStart(live)
                    : onEnter(live)
                }
              >
                <IconeLive nom="demarrer" taille={19} />
                {owner && live.status === "scheduled"
                  ? "Démarrer le direct"
                  : "Entrer dans la salle"}
              </button>
            )}
            {owner && live.status === "scheduled" && (
              <button
                className="live-secondary-button"
                type="button"
                onClick={() => onEdit(live)}
                disabled={busy}
              >
                <IconeLive nom="modifier" taille={18} />
                Modifier
              </button>
            )}
            {live.access_mode !== "enrolled_only" && (
              <button
                className="live-action-icon"
                type="button"
                onClick={() => onCopy(live.slug)}
                title="Copier le lien public"
                aria-label="Copier le lien public"
              >
                <IconeLive nom="lien" />
              </button>
            )}
          </div>
        </div>
        <span className="live-detail-art" aria-hidden="true">
          <IconeLive nom="video" taille={62} />
        </span>
      </header>
      <div className="live-detail-status">
        <span>
          <IconeLive nom="video" taille={20} />
          <strong>{status}</strong>
          <small>
            {live.status === "live"
              ? "La classe est ouverte aux participants autorisés."
              : live.status === "ended"
                ? "La salle est fermée."
                : "Démarrez le direct lorsque votre classe est prête."}
          </small>
        </span>
        {owner && live.status !== "ended" && (
          <button
            className="live-danger-button"
            type="button"
            onClick={() => setConfirm(true)}
            disabled={busy}
          >
            {live.status === "live"
              ? "Terminer le direct"
              : "Annuler la séance"}
          </button>
        )}
      </div>
      {confirm && live.status !== "ended" && (
        <div
          className="live-confirmation"
          role="region"
          aria-label="Confirmer la fin de la séance"
        >
          <p>
            {live.status === "live"
              ? "Terminer ce direct pour tous les participants ?"
              : "Annuler cette séance ?"}
          </p>
          <div className="live-card-actions">
            <button
              className="live-secondary-button"
              type="button"
              disabled={busy}
              onClick={() => setConfirm(false)}
            >
              Conserver
            </button>
            <button
              className="live-danger-button"
              type="button"
              disabled={busy}
              onClick={async () => {
                await onEnd(live);
                setConfirm(false);
              }}
            >
              Confirmer
            </button>
          </div>
        </div>
      )}
      <div className="live-detail-grid">
        <div>
          <section className="live-info-card">
            <span className="live-eyebrow">INFORMATIONS</span>
            <h2>Déroulement de la séance</h2>
            <div className="live-info-grid">
              {infos.map(([icon, label, value]) => (
                <div key={label}>
                  <span className="live-info-icon">
                    <IconeLive nom={icon} />
                  </span>
                  <div>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </div>
                </div>
              ))}
            </div>
          </section>
          {owner && (
            <LiveModerationPanel
              sessionId={live.id}
              onSessionUpdate={onSessionUpdate}
              onParticipantsChange={setParticipants}
            />
          )}
        </div>
        <aside className="live-detail-aside">
          <article className="live-info-card">
            <IconeLive nom="personnes" taille={26} />
            <strong className="live-count">
              {live.max_participants || 30}
            </strong>
            <span>places maximum</span>
          </article>
          {owner && (
            <article className="live-info-card">
              <IconeLive nom="bouclier" taille={26} />
              <strong className="live-count">
                {
                  participants.filter((item) => item.status === "admitted")
                    .length
                }
              </strong>
              <span>admission(s) accordée(s)</span>
            </article>
          )}
          <article className="live-info-card">
            <IconeLive nom={mode?.icon || "bouclier"} taille={26} />
            <h3>{mode?.title}</h3>
            <p>{mode?.detail}</p>
          </article>
        </aside>
      </div>
    </section>
  );
}
