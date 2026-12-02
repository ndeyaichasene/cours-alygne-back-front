import IconeLive from "./IconeLive.jsx";

const acces = {
  enrolled_only: "Inscrits au cours",
  public_direct: "Lien public · direct",
  public_waiting_room: "Lien public · avec attente",
};
const statuts = { scheduled: "À venir", live: "En direct", ended: "Terminée" };

function ActionLive({ icone, label, danger = false, ...props }) {
  return (
    <button
      {...props}
      type="button"
      className={`live-action-icon${danger ? " is-danger" : ""}`}
      title={label}
      aria-label={label}
    >
      <IconeLive nom={icone} />
    </button>
  );
}

export default function CarteLive({
  live,
  owner,
  busy,
  onEnter,
  onEnd,
  onCopy,
  onDetails,
  onStart,
}) {
  const date = live.scheduled_at ? new Date(live.scheduled_at) : null;
  const dateValide = date && Number.isFinite(date.getTime());
  return (
    <article
      className={`live-card live-agenda-card${live.status === "live" ? " is-running" : ""}`}
    >
      <div className="live-card-top">
        <span
          className={`live-badge ${live.status === "live" ? "is-live" : ""}`}
        >
          <span className="live-status-dot" />
          {statuts[live.status] || live.status}
        </span>
        <span className="live-hint">
          {acces[live.access_mode] || "Accès privé"}
        </span>
      </div>
      <div className="live-card-main">
        <div className="live-date-tile" aria-hidden="true">
          {dateValide ? (
            <>
              <strong>{date.getDate()}</strong>
              <span>
                {date.toLocaleDateString("fr-FR", { month: "short" })}
              </span>
            </>
          ) : (
            <IconeLive nom="video" taille={30} />
          )}
        </div>
        <div className="live-card-title">
          <p className="live-course-name">
            <IconeLive nom="livre" taille={15} />
            <span>
              {live.course?.title || "Ancienne séance · sans cours associé"}
            </span>
          </p>
          <h2>{live.title}</h2>
          <p className="live-card-time">
            {dateValide ? (
              <time dateTime={live.scheduled_at}>
                {date.toLocaleDateString("fr-FR", { weekday: "long" })} ·{" "}
                {date.toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            ) : (
              "Horaire à confirmer"
            )}
          </p>
        </div>
      </div>
      {live.description && (
        <p className="live-card-description">{live.description}</p>
      )}
      <p className="live-card-capacity">
        <IconeLive nom="personnes" taille={17} />
        <span>
          {live.max_participants ?? '—'} places · professeur compris
        </span>
      </p>
      <footer className="live-card-footer">
        <span className="live-teacher">
          <span className="live-avatar" aria-hidden="true">
            {(live.teacher?.name || "P").slice(0, 1).toUpperCase()}
          </span>
          {live.teacher?.name || "Votre professeur"}
        </span>
        <div className="live-card-actions">
          <ActionLive
            icone="voir"
            label={`Détails de ${live.title}`}
            onClick={() => onDetails(live)}
          />
          {owner && live.status === "scheduled" && (
            <ActionLive
              icone="demarrer"
              label={`Démarrer ${live.title}`}
              disabled={busy}
              onClick={() => onStart(live)}
            />
          )}
          {live.status !== "ended" &&
            !(owner && live.status === "scheduled") && (
              <ActionLive
                icone="video"
                label={`${live.status === "live" ? "Rejoindre" : "Ouvrir"} ${live.title}`}
                disabled={busy}
                onClick={() => onEnter(live)}
              />
            )}
          {live.access_mode !== "enrolled_only" && live.status !== "ended" && (
            <ActionLive
              icone="lien"
              label={`Copier le lien de ${live.title}`}
              onClick={() => onCopy(live.slug)}
            />
          )}
          {owner && live.status !== "ended" && (
            <ActionLive
              icone={live.status === "live" ? "terminer" : "fermer"}
              label={`${live.status === "live" ? "Terminer" : "Annuler"} ${live.title}`}
              danger
              disabled={busy}
              onClick={() => onEnd(live)}
            />
          )}
        </div>
      </footer>
    </article>
  );
}
