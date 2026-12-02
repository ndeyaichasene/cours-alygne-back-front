import { useEffect, useRef, useState } from "react";
import IconeLive from "./IconeLive.jsx";
import { dateHeure } from "./live-format.js";

export default function LobbyLive({
  live,
  participant,
  ready,
  waiting,
  onEnter,
  onLeave,
}) {
  const preview = useRef(null);
  const streams = useRef({ audio: null, video: null });
  const active = useRef(true);
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = participant?.display_name || "Vous";
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      for (const stream of Object.values(streams.current))
        stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  async function enable(kind) {
    if (streams.current[kind]) return;
    if (!navigator.mediaDevices?.getUserMedia)
      throw new Error(
        "Votre navigateur ne permet pas de tester les appareils ici. Vous pouvez entrer sans les activer.",
      );
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: kind === "audio",
      video: kind === "video",
    });
    if (!active.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    streams.current[kind] = stream;
    if (kind === "video") {
      if (preview.current) preview.current.srcObject = stream;
      setCam(true);
    } else setMic(true);
  }
  async function toggle(kind) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const stream = streams.current[kind];
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        streams.current[kind] = null;
        if (kind === "audio") setMic(false);
        else {
          setCam(false);
          if (preview.current) preview.current.srcObject = null;
        }
      } else await enable(kind);
    } catch {
      if (active.current)
        setError(
          "Appareil inaccessible ou autorisation refusée. Vous pouvez entrer avec le micro et la caméra coupés.",
        );
    } finally {
      if (active.current) setBusy(false);
    }
  }
  async function test() {
    if (busy) return;
    setBusy(true);
    setError("");
    const results = await Promise.allSettled(["audio", "video"].map(enable));
    if (!active.current) return;
    if (results.some((result) => result.status === "rejected"))
      setError(
        "Au moins un appareil est indisponible ou non autorisé. Vous pouvez quand même entrer dans la classe.",
      );
    setBusy(false);
  }
  function enter() {
    if (!ready || busy) return;
    for (const stream of Object.values(streams.current))
      stream?.getTracks().forEach((track) => track.stop());
    onEnter({ mic, cam });
  }
  return (
    <section className="live-lobby">
      <header className="live-lobby-top">
        <strong>
          <IconeLive nom="livre" />
          Cours-Alygne
        </strong>
        <button
          className="live-secondary-button"
          type="button"
          onClick={onLeave}
        >
          <IconeLive nom="retour" taille={18} />
          Retour aux directs
        </button>
      </header>
      <div className="live-lobby-grid">
        <div className="live-lobby-story">
          <span className="live-eyebrow">CLASSE EN DIRECT</span>
          <h1>{live.title}</h1>
          <p className="live-course-name">
            {live.course?.title || "Votre rendez-vous en ligne"}
          </p>
          <p className="live-hint">{dateHeure(live.scheduled_at)}</p>
          <ul className="live-facts">
            <li>
              <IconeLive nom="personnes" />
              Jusqu’à {live.max_participants || 30} personnes
            </li>
            <li>
              <IconeLive nom="bouclier" />
              Accès contrôlé par Cours-Alygne
            </li>
            <li>
              <IconeLive nom="ecran" />
              Le professeur valide les demandes de présentation
            </li>
          </ul>
        </div>
        <div className="live-lobby-card">
          <div className="live-lobby-person">
            <span className="live-avatar">
              {name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{name}</strong>
              <small>
                {participant?.participant_type === "teacher"
                  ? "Formateur"
                  : participant?.participant_type === "learner"
                    ? "Apprenant"
                    : "Invité"}
              </small>
            </div>
          </div>
          <div className="live-lobby-preview">
            <video ref={preview} autoPlay playsInline muted hidden={!cam} />
            {!cam && (
              <div>
                <IconeLive nom="cameraCoupee" taille={40} />
                <strong>Caméra coupée à l’entrée</strong>
              </div>
            )}
          </div>
          <span className="live-lobby-caption">Avant d’entrer</span>
          <div className="live-lobby-toggles">
            <button
              className={mic ? "is-enabled" : ""}
              type="button"
              disabled={busy}
              aria-pressed={mic}
              onClick={() => toggle("audio")}
            >
              <IconeLive nom={mic ? "micro" : "muet"} />
              <span>
                Microphone
                <small>{mic ? "Prêt à l’entrée" : "Coupé à l’entrée"}</small>
              </span>
            </button>
            <button
              className={cam ? "is-enabled" : ""}
              type="button"
              disabled={busy}
              aria-pressed={cam}
              onClick={() => toggle("video")}
            >
              <IconeLive nom={cam ? "video" : "cameraCoupee"} />
              <span>
                Caméra
                <small>{cam ? "Prête à l’entrée" : "Coupée à l’entrée"}</small>
              </span>
            </button>
          </div>
          <button
            className="live-secondary-button live-device-test"
            type="button"
            disabled={busy}
            onClick={test}
          >
            <IconeLive nom="video" taille={18} />
            {busy ? "Test des appareils…" : "Tester mes appareils"}
          </button>
          {error && (
            <p className="live-device-error" role="alert">
              {error}
            </p>
          )}
          {!ready && (
            <p className="live-waiting-notice" role="status">
              {!participant
                ? "Vérification de votre accès…"
                : waiting
                  ? "Votre demande a été envoyée. Le professeur va vous accueillir."
                  : "Le professeur n’a pas encore démarré le direct."}
            </p>
          )}
          <button
            className="live-main-button live-enter-button"
            type="button"
            disabled={!ready || busy}
            onClick={enter}
          >
            {ready ? "Entrer dans la classe" : "En attente de la classe"}
          </button>
          <p className="live-device-note">
            Vous gardez le contrôle de vos appareils. Le test reste dans votre
            navigateur.
          </p>
        </div>
      </div>
    </section>
  );
}
