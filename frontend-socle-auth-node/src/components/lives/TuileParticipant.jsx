import { useEffect, useRef } from "react";
import IconeLive from "./IconeLive.jsx";

export function MediaLive({ track, local = false, audio = false }) {
  const element = useRef(null);
  useEffect(() => {
    if (!track || !element.current) return;
    const media = element.current;
    track.attach(media);
    return () => {
      track.detach(media);
    };
  }, [track]);
  return audio ? (
    <audio ref={element} autoPlay />
  ) : (
    <video ref={element} autoPlay playsInline muted={local} />
  );
}

export default function TuileParticipant({ person, screen = false }) {
  const track = screen ? person.screen : person.camera;
  return (
    <article
      className={`live-person-tile${screen ? " is-screen" : ""}`}
      aria-label={screen ? `Écran partagé par ${person.name}` : person.name}
    >
      {track ? (
        <MediaLive track={track} local={person.local} />
      ) : (
        <div className="live-camera-off">
          <span className="live-person-initial">
            {person.name.slice(0, 1).toUpperCase()}
          </span>
          <strong>{person.name}</strong>
          <p>La caméra est coupée. Le son reste disponible.</p>
        </div>
      )}
      {person.handRaised && !screen && (
  <span
    className="live-tile-hand"
    role="img"
    aria-label="Main levée"
    title="Main levée"
  >
    ✋
  </span>
)}
      <div className="live-person-caption">
        <IconeLive nom={person.mic ? "micro" : "muet"} taille={16} />
        <span>
          {person.name}
          {person.local ? " · Vous" : ""}
          {screen ? " · Partage d’écran" : ""}
        </span>
      </div>
    </article>
  );
}
