import { useEffect, useState } from "react";
import { getPublicLiveRequest, joinLiveRequest } from "../../services/api.js";
import AccesLive from "./AccesLive.jsx";
import IconeLive from "./IconeLive.jsx";
import { dateHeure } from "./live-format.js";

export default function PageLivePublic({
  slug,
  session,
  onSessionUpdate,
  onBack,
}) {
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [joining, setJoining] = useState(false);
  const [ticket, setTicket] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setTicket("");
    getPublicLiveRequest(slug)
      .then((data) => {
        if (active) setLive(data.live);
      })
      .catch((err) => {
        if (active) setError(err.message || "Live introuvable.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  async function handleJoin(event) {
    event?.preventDefault();
    if (joining) return;
    setError("");
    setJoining(true);
    try {
      const body = session?.access_token
        ? undefined
        : { name: name.trim(), email: email.trim().toLowerCase() };
      const data = await joinLiveRequest(slug, body, onSessionUpdate);
      setTicket(data.ticket);
    } catch (err) {
      setError(err.message || "Impossible de rejoindre ce live.");
    } finally {
      setJoining(false);
    }
  }
  return (
    <div className="live-public-shell">
      <header className="live-public-header">
        <strong>
          <IconeLive nom="livre" taille={27} />
          Cours-Alygne
        </strong>
        <button
          type="button"
          className="live-secondary-button"
          onClick={onBack}
        >
          <IconeLive nom="retour" taille={18} />
          Retour au catalogue
        </button>
      </header>
      <main>
        {loading ? (
          <p className="live-empty" role="status">
            Chargement du live…
          </p>
        ) : !live ? (
          <p className="glass-alert" role="alert">
            {error || "Live introuvable."}
          </p>
        ) : ticket ? (
          <AccesLive
            key={ticket}
            live={live}
            ticket={ticket}
            isOwnerTeacher={Boolean(
              session?.user?.role === "teacher" &&
                session.user.id === live.teacher?.id,
            )}
            onSessionUpdate={onSessionUpdate}
            onLeave={() => setTicket("")}
            onEnded={() => {
              setLive((previous) => ({ ...previous, status: "ended" }));
              setTicket("");
            }}
          />
        ) : (
          <section className="live-public-entry">
            <div>
              <span className="live-eyebrow">CLASSE EN DIRECT</span>
              <h1>{live.title}</h1>
              <p className="live-course-name">
                {live.course?.title || "Cours en direct"}
              </p>
              {live.description && (
                <p className="live-public-description">{live.description}</p>
              )}
              <p className="live-hint">
                Avec {live.teacher?.name || "votre professeur"}
              </p>
              <ul className="live-facts">
                <li>
                  <IconeLive nom="calendrier" />
                  {dateHeure(live.scheduled_at)}
                </li>
                <li>
                  <IconeLive nom="personnes" />
                  Jusqu’à {live.max_participants || 30} personnes
                </li>
                <li>
                  <IconeLive nom="bouclier" />
                  {live.access_mode === "public_direct"
                    ? "Entrée directe pour les invités"
                    : live.access_mode === "public_waiting_room"
                      ? "Entrée après accord du professeur"
                      : "Réservé aux apprenants inscrits"}
                </li>
              </ul>
            </div>
            <div className="live-join">
              <h2>Rejoignez la classe</h2>
              {error && (
                <p className="glass-alert" role="alert">
                  {error}
                </p>
              )}
              {live.status === "ended" ? (
                <p className="live-hint">Ce live est terminé.</p>
              ) : session?.access_token ? (
                <>
                  <p className="live-hint">
                    Vous participez en tant que{" "}
                    <strong>{session.user.name}</strong>. Vous pourrez tester
                    vos appareils avant d’entrer.
                  </p>
                  <button
                    className="live-main-button"
                    type="button"
                    disabled={joining}
                    onClick={handleJoin}
                  >
                    {joining ? "Ouverture…" : "Préparer mon entrée"}
                  </button>
                </>
              ) : live.access_mode === "enrolled_only" ? (
                <>
                  <p className="live-hint">
                    Connectez-vous avec un compte inscrit au cours associé pour
                    accéder à ce direct.
                  </p>
                  <button
                    className="live-main-button"
                    type="button"
                    onClick={onBack}
                  >
                    Revenir à mon espace
                  </button>
                </>
              ) : (
                <form className="live-form" onSubmit={handleJoin}>
                  <p className="live-hint">
                    {live.access_mode === "public_waiting_room"
                      ? "Présentez-vous au professeur. Il acceptera votre demande avant votre entrée."
                      : "Indiquez votre nom et votre e-mail pour préparer votre entrée."}
                  </p>
                  <div className="field">
                    <label htmlFor="live-guest-name">Nom complet</label>
                    <input
                      id="live-guest-name"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={120}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Votre prénom et votre nom"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="live-guest-email">Adresse e-mail</label>
                    <input
                      id="live-guest-email"
                      autoComplete="email"
                      type="email"
                      required
                      maxLength={255}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="vous@exemple.com"
                    />
                  </div>
                  <button
                    className="live-main-button"
                    type="submit"
                    disabled={joining}
                  >
                    {joining ? "Ouverture…" : "Préparer mon entrée"}
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
