import { useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';

import {
  endLiveRequest,
  exchangeLiveTokenRequest,
  requestLivePresentationRequest,
} from '../../services/api.js';

import LiveModerationPanel from './LiveModerationPanel.jsx';
import TuileParticipant, { MediaLive } from './TuileParticipant.jsx';
import IconeLive from './IconeLive.jsx';
import useInteractionsLive, {
  CLE_MAIN_LEVEE,
} from './useInteractionsLive.js';
import CommandesInteractions from './CommandesInteractions.jsx';
import ReactionsLive from './ReactionsLive.jsx';
import useQuizLive from './useQuizLive.js';
import PanneauAnimation from './PanneauAnimation.jsx';
import QuizParticipant from './QuizParticipant.jsx';

import './QuizLive.css';

function snapshot(person) {
  const publications = [...person.trackPublications.values()];

  const find = source =>
    publications.find(
      item => item.source === source && !item.isMuted,
    )?.track;

  return {
    identity: person.identity,
    name: person.name || person.identity || 'Participant',
    local: person.isLocal,
    mic: person.isMicrophoneEnabled,
    handRaised: person.attributes?.[CLE_MAIN_LEVEE] === 'true',
    camera: find(Track.Source.Camera),
    screen: find(Track.Source.ScreenShare),

    audio: person.isLocal
      ? []
      : publications
          .filter(
            item =>
              item.kind === Track.Kind.Audio &&
              !item.isMuted &&
              item.track,
          )
          .map(item => item.track),
  };
}

function Commande({
  icon,
  label,
  active = false,
  danger = false,
  badge,
  ...props
}) {
  return (
    <button
      {...props}
      type="button"
      className={`live-room-command${
        active ? ' is-active' : ''
      }${danger ? ' is-danger' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
    >
      <span>
        <IconeLive nom={icon} taille={23} />
        {badge > 0 && <b>{badge}</b>}
      </span>

      <small>{label}</small>
    </button>
  );
}

export default function LiveVideoRoom({
  session,
  ticket,
  participant,
  initialMedia = { mic: false, cam: false },
  isOwnerTeacher,
  onLeave,
  onEnded,
  onSessionUpdate,
}) {
  const [status, setStatus] = useState('Connexion à la salle vidéo…');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [screenEnabled, setScreenEnabled] = useState(false);
  const [canShareScreen, setCanShareScreen] = useState(false);
  const [presentationRequested, setPresentationRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [panel, setPanel] = useState(null);
  const [people, setPeople] = useState([]);
  const [moderation, setModeration] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const roomRef = useRef(null);
  const stageRef = useRef(null);
  const messagesEnd = useRef(null);
  const dernierQuizVuRef = useRef(null);
  const quizBoutonRef = useRef(null);

  const interactions = useInteractionsLive(roomRef, connected);

  const suiviQuiz = useQuizLive(
    ticket,
    connected && !isOwnerTeacher,
  );

  const quizId = suiviQuiz.quiz?.id;
  const quizStatut = suiviQuiz.quiz?.status;

  useEffect(() => {
    dernierQuizVuRef.current = null;
    setPanel(null);
  }, [ticket, isOwnerTeacher]);

  useEffect(() => {
    if (
      !isOwnerTeacher &&
      connected &&
      quizStatut === 'active' &&
      quizId &&
      dernierQuizVuRef.current !== quizId
    ) {
      dernierQuizVuRef.current = quizId;
      setPanel('quiz');
    }
  }, [connected, isOwnerTeacher, quizId, quizStatut]);

  useEffect(() => {
    let active = true;

    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });

    roomRef.current = room;
    setConnected(false);
    setError('');
    setStatus('Connexion à la salle vidéo…');

    function sync() {
      if (!active) return;

      const local = room.localParticipant;
      const permissions = local.permissions;
      const sources = permissions?.canPublishSources || [];

      setCanShareScreen(
        Boolean(
          permissions?.canPublish &&
          (!sources.length || sources.includes(3)),
        ),
      );

      setAudioBlocked(!room.canPlaybackAudio);
      setMicEnabled(local.isMicrophoneEnabled);
      setCamEnabled(local.isCameraEnabled);
      setScreenEnabled(local.isScreenShareEnabled);

      setPeople(
        [local, ...room.remoteParticipants.values()].map(snapshot),
      );
    }

    const events = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackPublished,
      RoomEvent.TrackUnpublished,
      RoomEvent.LocalTrackPublished,
      RoomEvent.LocalTrackUnpublished,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
      RoomEvent.ParticipantPermissionsChanged,
      RoomEvent.ParticipantAttributesChanged,
      RoomEvent.ParticipantNameChanged,
      RoomEvent.AudioPlaybackStatusChanged,
    ];

    for (const event of events) {
      room.on(event, sync);
    }

    room.on(RoomEvent.Reconnecting, () => {
      if (active) {
        setConnected(false);
        setStatus('Reconnexion en cours…');
      }
    });

    room.on(RoomEvent.Reconnected, () => {
      if (active) {
        setConnected(true);
        setStatus('En direct');
        sync();
      }
    });

    room.on(RoomEvent.Disconnected, () => {
      if (active) {
        setConnected(false);
        setPeople([]);
        setStatus('Déconnecté de la salle.');
      }
    });

    room.on(RoomEvent.DataReceived, (payload, person) => {
      if (!active || !person) return;

      try {
        const data = JSON.parse(
          new TextDecoder().decode(payload),
        );

        if (
          data?.type !== 'chat' ||
          typeof data.text !== 'string' ||
          !data.text.trim() ||
          data.text.length > 500
        ) {
          return;
        }

        setChatMessages(previous => [
          ...previous.slice(-199),
          {
            id: crypto.randomUUID(),
            sender: person.name || person.identity,
            text: data.text,
            time: new Date().toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
        ]);
      } catch {
        // Ignorer les messages non reconnus.
      }
    });

    async function connect() {
      try {
        const access = await exchangeLiveTokenRequest(ticket);

        if (!active) return;

        await room.connect(access.livekit_url, access.token);

        if (!active) {
          await room.disconnect();
          return;
        }

        sync();
        setConnected(true);
        setStatus('En direct');

        try {
          if (initialMedia.mic) {
            await room.localParticipant.setMicrophoneEnabled(true);
          }

          if (active && initialMedia.cam) {
            await room.localParticipant.setCameraEnabled(true);
          }

          if (!active) {
            await room.disconnect();
            return;
          }

          sync();
        } catch {
          if (active) {
            setError(
              'Un appareil n’a pas pu être activé. La salle reste accessible.',
            );
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Impossible de rejoindre la salle.');
          setStatus('Connexion interrompue');
        }
      } finally {
        if (!active) {
          await room.disconnect();
        }
      }
    }

    connect();

    return () => {
      active = false;
      room.removeAllListeners();
      void room.disconnect();

      if (roomRef.current === room) {
        roomRef.current = null;
      }
    };
  }, [ticket, attempt, initialMedia.mic, initialMedia.cam]);

  useEffect(() => {
    setPresentationRequested(
      participant?.presentation_status === 'pending',
    );
  }, [participant?.presentation_status]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView?.({
      block: 'nearest',
    });
  }, [chatMessages.length, panel]);

  async function run(work) {
    if (busy) return;

    setBusy(true);
    setError('');

    try {
      await work();
    } catch (err) {
      setError(err.message || 'Cette action n’a pas pu aboutir.');
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();

    const text = chatInput.trim();

    if (!text || !connected || sending || !roomRef.current) return;

    setSending(true);
    setError('');

    try {
      await roomRef.current.localParticipant.publishData(
        new TextEncoder().encode(
          JSON.stringify({ type: 'chat', text }),
        ),
        { reliable: true },
      );

      setChatMessages(previous => [
        ...previous.slice(-199),
        {
          id: crypto.randomUUID(),
          sender: 'Vous',
          text,
          time: new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);

      setChatInput('');
    } catch (err) {
      setError(err.message || 'Le message n’a pas pu être envoyé.');
    } finally {
      setSending(false);
    }
  }

  const pending =
    presentationRequested ||
    participant?.presentation_status === 'pending';

  const requests = moderation.filter(
    item =>
      item.status === 'waiting' ||
      item.presentation_status === 'pending',
  ).length;

  const screen = people.find(person => person.screen);

  const mainLevee = Boolean(
    people.find(person => person.local)?.handRaised,
  );

  const mainsLevees = people.filter(person => person.handRaised);

  const participantsTries = [
    ...mainsLevees,
    ...people.filter(person => !person.handRaised),
  ];

  const togglePanel = value =>
    setPanel(previous => previous === value ? null : value);

  function fermerPanneauQuiz() {
    setPanel(null);
    quizBoutonRef.current?.focus();
  }

  const fallbackName = participant?.display_name || 'Vous';

  return (
    <section className="live-room-dark" ref={stageRef}>
      <header className="live-room-topbar">
        <div className="live-room-title">
          <span className="live-room-logo">
            <IconeLive nom="livre" taille={25} />
          </span>

          <div>
            <span className="live-room-course">
              {session.course?.title ||
                session.course_title ||
                'COURS EN DIRECT'}
            </span>

            <h1>{session.title}</h1>
          </div>
        </div>

        <div className="live-room-presence">
          <span className="live-room-badge">{status}</span>

          <span>
            <IconeLive nom="personnes" taille={18} />
            {connected ? people.length : 0} connecté(s) ·{' '}
            {session.max_participants || 30} places
          </span>
        </div>
      </header>

      {error && (
        <p className="glass-alert" role="alert">
          {error}
        </p>
      )}

      {interactions.erreur && (
        <p className="glass-alert" role="alert">
          {interactions.erreur}
        </p>
      )}

      {confirmEnd && (
        <div className="live-confirmation" role="alert">
          <p>Terminer le direct pour tous les participants ?</p>

          <div className="live-card-actions">
            <button
              className="live-secondary-button"
              type="button"
              disabled={busy}
              onClick={() => setConfirmEnd(false)}
            >
              Conserver
            </button>

            <button
              className="live-danger-button"
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await endLiveRequest(session.id, onSessionUpdate);
                  await roomRef.current?.disconnect();
                  onEnded?.();
                })
              }
            >
              Terminer pour tous
            </button>
          </div>
        </div>
      )}

      <div
        className={`live-room-workspace${panel ? ' has-panel' : ''}`}
      >
        <div className="live-room-stage-shell">
          <div
            className={`live-room-stage${screen ? ' has-screen' : ''}`}
          >
            {screen ? (
              <>
                <TuileParticipant person={screen} screen />

                <div className="live-room-filmstrip">
                  {people.map(person => (
                    <TuileParticipant
                      key={person.identity}
                      person={person}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div
                className={`live-people-grid${
                  people.length <= 1 ? ' is-single' : ''
                }`}
              >
                {people.length ? (
                  people.map(person => (
                    <TuileParticipant
                      key={person.identity}
                      person={person}
                    />
                  ))
                ) : (
                  <div className="live-camera-off">
                    <span className="live-person-initial">
                      {fallbackName.slice(0, 1).toUpperCase()}
                    </span>

                    <strong>{fallbackName}</strong>
                    <p>{status}</p>

                    {!connected && (
                      <button
                        className="live-secondary-button"
                        type="button"
                        onClick={() =>
                          setAttempt(value => value + 1)
                        }
                      >
                        Réessayer
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <ReactionsLive reactions={interactions.reactions} />
        </div>

        {panel === 'messages' && (
          <aside
            className="live-room-sidepanel"
            aria-label="Messages du direct"
          >
            <header>
              <h2>Messages</h2>

              <button
                className="live-action-icon"
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Fermer les messages"
              >
                <IconeLive nom="fermer" />
              </button>
            </header>

            <p className="live-hint">
              Les messages sont partagés avec la classe pendant
              cette connexion.
            </p>

            <div
              className="live-chat-messages"
              aria-live="polite"
            >
              {!chatMessages.length && (
                <div className="live-panel-empty">
                  <IconeLive nom="messages" taille={36} />
                  <p>Lancez la discussion.</p>
                </div>
              )}

              {chatMessages.map(message => (
                <article
                  className="live-chat-message"
                  key={message.id}
                >
                  <strong>{message.sender}</strong>
                  <time>{message.time}</time>
                  <p>{message.text}</p>
                </article>
              ))}

              <div ref={messagesEnd} />
            </div>

            <form
              className="live-chat-form"
              onSubmit={sendMessage}
            >
              <label
                className="live-sr-only"
                htmlFor="live-chat-input"
              >
                Votre message
              </label>

              <input
                id="live-chat-input"
                value={chatInput}
                onChange={event =>
                  setChatInput(event.target.value)
                }
                placeholder="Écrire à la classe…"
                disabled={!connected || sending}
                maxLength={500}
              />

              <button
                className="live-action-icon"
                type="submit"
                disabled={
                  !connected ||
                  sending ||
                  !chatInput.trim()
                }
                aria-label="Envoyer le message"
              >
                <IconeLive nom="envoyer" />
              </button>
            </form>
          </aside>
        )}

        {panel === 'participants' && (
          <aside
            className="live-room-sidepanel"
            aria-label="Participants connectés"
          >
            <header>
              <h2>
                La classe <span>{people.length}</span>
              </h2>

              <button
                className="live-action-icon"
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Fermer les participants"
              >
                <IconeLive nom="fermer" />
              </button>
            </header>

            {mainsLevees.length > 0 && (
              <p className="live-hands-summary" role="status">
                ✋ {mainsLevees.length} main(s) levée(s)
              </p>
            )}

            <ul className="live-connected-list">
              {participantsTries.map(person => (
                <li key={person.identity}>
                  <span className="live-avatar">
                    {person.name.slice(0, 1).toUpperCase()}
                  </span>

                  <strong>
                    {person.name}
                    {person.local ? ' · Vous' : ''}

                    {person.handRaised && (
                      <span
                        className="live-hand-indicator"
                        aria-label="Main levée"
                      >
                        {' '}✋
                      </span>
                    )}
                  </strong>

                  <IconeLive
                    nom={person.mic ? 'micro' : 'muet'}
                    taille={18}
                  />
                </li>
              ))}
            </ul>
          </aside>
        )}

        {isOwnerTeacher && (
          <aside
            className="live-room-sidepanel"
            aria-label="Demandes de la classe"
            hidden={panel !== 'requests'}
          >
            <header>
              <h2>Demandes</h2>

              <button
                className="live-action-icon"
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Fermer les demandes"
              >
                <IconeLive nom="fermer" />
              </button>
            </header>

            <LiveModerationPanel
              sessionId={session.id}
              onSessionUpdate={onSessionUpdate}
              onParticipantsChange={setModeration}
              compact
            />
          </aside>
        )}

        {isOwnerTeacher && panel === 'animation' && (
          <PanneauAnimation
            key={ticket}
            sessionId={session.id}
            connected={connected}
            onSessionUpdate={onSessionUpdate}
            onFermer={fermerPanneauQuiz}
          />
        )}

        {!isOwnerTeacher && panel === 'quiz' && (
          <QuizParticipant
            key={ticket}
            suivi={suiviQuiz}
            connected={connected}
            onFermer={fermerPanneauQuiz}
          />
        )}
      </div>

      <footer className="live-room-bottombar">
        <div className="live-controls-left">
          <Commande
            icon={micEnabled ? 'micro' : 'muet'}
            label="Micro"
            active={micEnabled}
            danger={!micEnabled}
            disabled={!connected || busy}
            onClick={() =>
              run(() =>
                roomRef.current.localParticipant.setMicrophoneEnabled(
                  !micEnabled,
                ),
              )
            }
          />

          <Commande
            icon={camEnabled ? 'video' : 'cameraCoupee'}
            label="Caméra"
            active={camEnabled}
            danger={!camEnabled}
            disabled={!connected || busy}
            onClick={() =>
              run(() =>
                roomRef.current.localParticipant.setCameraEnabled(
                  !camEnabled,
                ),
              )
            }
          />

          {canShareScreen ? (
            <Commande
              icon="ecran"
              label="Partager"
              active={screenEnabled}
              disabled={!connected || busy}
              onClick={() =>
                run(() =>
                  roomRef.current.localParticipant.setScreenShareEnabled(
                    !screenEnabled,
                  ),
                )
              }
            />
          ) : (
            <Commande
              icon="ecran"
              label={pending ? 'Demandé' : 'Présenter'}
              active={pending}
              disabled={!connected || busy || pending}
              onClick={() =>
                run(async () => {
                  await requestLivePresentationRequest(ticket);
                  setPresentationRequested(true);
                })
              }
            />
          )}

          <CommandesInteractions
            connected={connected}
            mainLevee={mainLevee}
            mainEnCours={interactions.mainEnCours}
            onReaction={interactions.envoyerReaction}
            onMain={interactions.basculerMain}
          />
        </div>

        <div className="live-controls-right">
          <Commande
            icon="personnes"
            label="Classe"
            active={panel === 'participants'}
            badge={connected ? people.length : 0}
            onClick={() => togglePanel('participants')}
          />

          <Commande
            icon="messages"
            label="Messages"
            active={panel === 'messages'}
            onClick={() => togglePanel('messages')}
          />

          {isOwnerTeacher ? (
            <Commande
              ref={quizBoutonRef}
              icon="demarrer"
              label="Animer"
              active={panel === 'animation'}
              disabled={!connected}
              onClick={() => togglePanel('animation')}
            />
          ) : (
            <Commande
              ref={quizBoutonRef}
              icon="demarrer"
              label="Quiz"
              active={panel === 'quiz'}
              badge={
                suiviQuiz.quiz?.status === 'active' &&
                !suiviQuiz.reponse
                  ? 1
                  : 0
              }
              disabled={!connected}
              onClick={() => togglePanel('quiz')}
            />
          )}

          {isOwnerTeacher && (
            <Commande
              icon="bouclier"
              label="Demandes"
              active={panel === 'requests'}
              badge={requests}
              onClick={() => togglePanel('requests')}
            />
          )}

          <Commande
            icon="pleinEcran"
            label="Plein écran"
            onClick={() =>
              run(async () => {
                if (document.fullscreenElement) {
                  await document.exitFullscreen();
                } else {
                  await stageRef.current.requestFullscreen();
                }
              })
            }
          />

          <Commande
            icon="quitter"
            label="Quitter"
            danger
            onClick={() => {
              void roomRef.current?.disconnect();
              onLeave?.();
            }}
          />

          {isOwnerTeacher && (
            <button
              className="live-danger-button"
              type="button"
              disabled={busy}
              onClick={() => setConfirmEnd(true)}
            >
              Terminer le cours
            </button>
          )}
        </div>
      </footer>

      {audioBlocked && connected && (
        <button
          className="live-audio-unlock"
          type="button"
          onClick={() =>
            run(() => roomRef.current.startAudio())
          }
        >
          Activer le son de la classe
        </button>
      )}

      {participant?.presentation_status === 'rejected' && (
        <p className="live-hint">
          Le professeur a refusé la demande de présentation.
        </p>
      )}

      <div className="live-remote-audio" aria-hidden="true">
        {people.flatMap(person =>
          person.audio.map((track, index) => (
            <MediaLive
              key={`${person.identity}-${track.sid || index}`}
              track={track}
              audio
            />
          )),
        )}
      </div>
    </section>
  );
}
