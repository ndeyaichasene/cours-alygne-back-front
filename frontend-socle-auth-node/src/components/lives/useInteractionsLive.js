import { useEffect, useRef, useState } from 'react';
import { RoomEvent } from 'livekit-client';

export const CLE_MAIN_LEVEE = 'cours_alygne_hand_raised';

export const REACTIONS_LIVE = [
  { emoji: '❤️', label: 'Envoyer un cœur' },
  { emoji: '👏', label: 'Applaudir' },
  { emoji: '👍', label: 'Envoyer un pouce levé' },
  { emoji: '🎉', label: 'Célébrer' },
  { emoji: '😂', label: 'Rire' },
  { emoji: '🔥', label: 'Envoyer une flamme' },
];

const TOPIC = 'cours-alygne.reactions.v1';

const emojisAutorises = new Set(
  REACTIONS_LIVE.map((item) => item.emoji)
);

export default function useInteractionsLive(roomRef, connected) {
  const [reactions, setReactions] = useState([]);
  const [mainEnCours, setMainEnCours] = useState(false);
  const [erreur, setErreur] = useState('');

  const connexionRef = useRef(null);
  const timersRef = useRef(new Set());
  const dernierEnvoiRef = useRef(-Infinity);
  const envoiMainRef = useRef(false);

  function afficherReaction(emoji, nom, connexion) {
    if (connexionRef.current !== connexion) return;

    const id = crypto.randomUUID();

    setReactions((previous) => [
      ...previous.slice(-7),
      {
        id,
        emoji,
        nom: nom.slice(0, 60),
        position: 12 + Math.random() * 76,
      },
    ]);

    const timer = setTimeout(() => {
      timersRef.current.delete(timer);

      if (connexionRef.current === connexion) {
        setReactions((previous) =>
          previous.filter((item) => item.id !== id)
        );
      }
    }, 2800);

    timersRef.current.add(timer);
  }

  useEffect(() => {
    setReactions([]);
    setErreur('');
    setMainEnCours(false);

    envoiMainRef.current = false;
    dernierEnvoiRef.current = -Infinity;

    const room = roomRef.current;

    if (!connected || !room) return;

    const connexion = { room };
    connexionRef.current = connexion;

    const derniersMessages = new Map();

    function recevoir(payload, person, _kind, topic) {
      if (
        connexionRef.current !== connexion ||
        topic !== TOPIC ||
        !person ||
        !room.remoteParticipants.has(person.identity) ||
        payload.byteLength > 256
      ) {
        return;
      }

      try {
        const data = JSON.parse(
          new TextDecoder().decode(payload)
        );

        if (
          data?.type !== 'reaction' ||
          !emojisAutorises.has(data.emoji)
        ) {
          return;
        }

        const now = Date.now();
        const dernier =
          derniersMessages.get(person.identity) ?? -Infinity;

        if (now - dernier < 700) return;

        derniersMessages.set(person.identity, now);

        afficherReaction(
          data.emoji,
          person.name || 'Participant',
          connexion
        );
      } catch {
        // Ignorer les paquets qui ne sont pas des réactions valides.
      }
    }

    function retirerParticipant(person) {
      derniersMessages.delete(person.identity);
    }

    room.on(RoomEvent.DataReceived, recevoir);
    room.on(
      RoomEvent.ParticipantDisconnected,
      retirerParticipant
    );

    return () => {
      room.off(RoomEvent.DataReceived, recevoir);
      room.off(
        RoomEvent.ParticipantDisconnected,
        retirerParticipant
      );

      if (connexionRef.current === connexion) {
        connexionRef.current = null;
      }

      for (const timer of timersRef.current) {
        clearTimeout(timer);
      }

      timersRef.current.clear();
    };
  }, [roomRef, connected]);

  async function envoyerReaction(emoji) {
    const connexion = connexionRef.current;

    if (!connexion || !emojisAutorises.has(emoji)) return;
    if (Date.now() - dernierEnvoiRef.current < 800) return;

    dernierEnvoiRef.current = Date.now();
    setErreur('');

    try {
      await connexion.room.localParticipant.publishData(
        new TextEncoder().encode(
          JSON.stringify({ type: 'reaction', emoji })
        ),
        { reliable: true, topic: TOPIC }
      );

      afficherReaction(emoji, 'Vous', connexion);
    } catch {
      if (connexionRef.current === connexion) {
        setErreur('La réaction n’a pas pu être envoyée.');
      }
    }
  }

  async function basculerMain() {
    const connexion = connexionRef.current;

    if (!connexion || envoiMainRef.current) return;

    envoiMainRef.current = true;
    setMainEnCours(true);
    setErreur('');

    try {
      const local = connexion.room.localParticipant;

      if (!local.permissions?.canUpdateMetadata) {
        throw new Error(
          'Quittez puis rejoignez le live pour activer la main levée.'
        );
      }

      const levee =
        local.attributes?.[CLE_MAIN_LEVEE] === 'true';

      await local.setAttributes({
        [CLE_MAIN_LEVEE]: levee ? '' : 'true',
      });
    } catch (error) {
      if (connexionRef.current === connexion) {
        setErreur(
          error.message ||
            'Impossible de modifier la main levée.'
        );
      }
    } finally {
      if (connexionRef.current === connexion) {
        envoiMainRef.current = false;
        setMainEnCours(false);
      }
    }
  }

  return {
    reactions,
    envoyerReaction,
    basculerMain,
    mainEnCours,
    erreur,
  };
}