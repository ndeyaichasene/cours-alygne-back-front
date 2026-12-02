import { useEffect, useState } from "react";
import {
  admitLiveParticipantRequest,
  approveLivePresentationRequest,
  listLiveParticipantsRequest,
  rejectLiveParticipantRequest,
  rejectLivePresentationRequest,
} from "../../services/api.js";
import IconeLive from "./IconeLive.jsx";

export default function LiveModerationPanel({
  sessionId,
  onSessionUpdate,
  onParticipantsChange,
  compact = false,
}) {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true,
      timer;
    async function load() {
      try {
        const data = await listLiveParticipantsRequest(
          sessionId,
          onSessionUpdate,
        );
        if (active) {
          setParticipants(data.participants || []);
          onParticipantsChange?.(data.participants || []);
          setError("");
        }
      } catch (err) {
        if (active)
          setError(err.message || "Impossible de charger les demandes.");
      } finally {
        if (active) setLoading(false);
      }
      if (active) timer = setTimeout(load, 3000);
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [sessionId, onSessionUpdate, onParticipantsChange]);
  async function action(id, request) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await request(sessionId, id, onSessionUpdate);
      const data = await listLiveParticipantsRequest(
        sessionId,
        onSessionUpdate,
      );
      setParticipants(data.participants || []);
      onParticipantsChange?.(data.participants || []);
    } catch (err) {
      setError(err.message || "Action impossible.");
    } finally {
      setBusy(false);
    }
  }
  const waiting = participants.filter((p) => p.status === "waiting");
  const requests = participants.filter(
    (p) => p.status === "admitted" && p.presentation_status === "pending",
  );
  const admitted = participants.filter((p) => p.status === "admitted");
  function list(rows, presentation = false) {
    return !rows.length ? (
      <p className="live-hint">Aucune demande en attente.</p>
    ) : (
      <ul>
        {rows.map((p) => (
          <li className="live-request" key={p.id}>
            <span className="live-avatar">
              {p.display_name.slice(0, 1).toUpperCase()}
            </span>
            <div className="live-request-name">
              <strong>{p.display_name}</strong>
              <small>{p.email}</small>
            </div>
            <div className="live-card-actions">
              <button
                type="button"
                className="live-action-icon"
                title={`Accepter ${p.display_name}`}
                aria-label={`Accepter ${p.display_name}`}
                disabled={busy}
                onClick={() =>
                  action(
                    p.id,
                    presentation
                      ? approveLivePresentationRequest
                      : admitLiveParticipantRequest,
                  )
                }
              >
                <IconeLive nom="bouclier" taille={18} />
              </button>
              <button
                type="button"
                className="live-action-icon is-danger"
                title={`Refuser ${p.display_name}`}
                aria-label={`Refuser ${p.display_name}`}
                disabled={busy}
                onClick={() =>
                  action(
                    p.id,
                    presentation
                      ? rejectLivePresentationRequest
                      : rejectLiveParticipantRequest,
                  )
                }
              >
                <IconeLive nom="fermer" taille={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <section
      className={`live-moderation live-info-card${compact ? " is-compact" : ""}`}
      aria-label="Modération du live"
    >
      <span className="live-eyebrow">ADMISSIONS ET PRÉSENTATIONS</span>
      <h2>Votre classe</h2>
      {error && (
        <p className="glass-alert" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status">Chargement des demandes…</p>
      ) : (
        <>
          <h3>
            Salle d’attente <span>{waiting.length}</span>
          </h3>
          {list(waiting)}
          <h3>
            Présenter son écran <span>{requests.length}</span>
          </h3>
          {list(requests, true)}
          {!compact && (
            <>
              <h3>
                Accès accordés <span>{admitted.length}</span>
              </h3>
              {!admitted.length ? (
                <p className="live-hint">Les admissions apparaîtront ici.</p>
              ) : (
                <ul>
                  {admitted.map((p) => (
                    <li className="live-admitted" key={p.id}>
                      <span className="live-avatar">
                        {p.display_name.slice(0, 1).toUpperCase()}
                      </span>
                      <strong>{p.display_name}</strong>
                      <small>
                        {p.participant_type === "teacher"
                          ? "Professeur"
                          : p.participant_type === "learner"
                            ? "Apprenant"
                            : "Invité"}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
