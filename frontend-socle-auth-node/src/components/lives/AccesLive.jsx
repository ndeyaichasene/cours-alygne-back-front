import { lazy, Suspense, useEffect, useState } from "react";
import { getLiveParticipantStatusRequest } from "../../services/api.js";
import LobbyLive from "./LobbyLive.jsx";
import IconeLive from "./IconeLive.jsx";
const LiveVideoRoom = lazy(() => import("./LiveVideoRoom.jsx"));

export default function AccesLive({
  live,
  ticket,
  isOwnerTeacher,
  onLeave,
  onEnded,
  onSessionUpdate,
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [media, setMedia] = useState(null);
  useEffect(() => {
    let active = true,
      timer;
    async function poll() {
      try {
        const result = await getLiveParticipantStatusRequest(ticket);
        if (!active) return;
        setData(result);
        setError("");
        if (
          result.session.status === "ended" ||
          result.participant.status === "rejected"
        )
          return;
      } catch (err) {
        if (!active) return;
        setError(err.message || "Impossible de vérifier votre accès.");
        if ([401, 403, 410].includes(err.status)) {
          setBlocked(true);
          return;
        }
      }
      if (active) timer = setTimeout(poll, 3000);
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ticket]);
  const ended = data?.session.status === "ended";
  const rejected = data?.participant.status === "rejected";
  const ready =
    !blocked &&
    !ended &&
    data?.participant.status === "admitted" &&
    data?.session.status === "live";
  return (
    <section className="live-access">
      {error && (
        <p className="glass-alert" role="alert">
          {error}
        </p>
      )}
      {ended || rejected || blocked ? (
        <div className="live-empty live-session-closed">
          <span className="live-empty-icon">
            <IconeLive nom="video" taille={34} />
          </span>
          <h1>
            {ended
              ? "Ce live est terminé."
              : rejected
                ? "Votre demande a été refusée."
                : "Votre accès n’est plus disponible."}
          </h1>
          <button
            className="live-secondary-button"
            type="button"
            onClick={ended ? (onEnded ?? onLeave) : onLeave}
          >
            Retour aux directs
          </button>
        </div>
      ) : ready && media ? (
        <Suspense
          fallback={
            <p className="live-empty" role="status">
              Chargement de la salle vidéo…
            </p>
          }
        >
          <LiveVideoRoom
            session={live}
            ticket={ticket}
            participant={data.participant}
            initialMedia={media}
            isOwnerTeacher={isOwnerTeacher}
            onLeave={onLeave}
            onEnded={onEnded}
            onSessionUpdate={onSessionUpdate}
          />
        </Suspense>
      ) : (
        <LobbyLive
          live={live}
          participant={data?.participant}
          ready={ready}
          waiting={data?.participant.status === "waiting"}
          onEnter={setMedia}
          onLeave={onLeave}
        />
      )}
    </section>
  );
}
