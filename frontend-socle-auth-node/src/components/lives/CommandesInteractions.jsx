import { useEffect, useId, useRef, useState } from 'react';
import { REACTIONS_LIVE } from './useInteractionsLive.js';

function CommandesInteractions({
  connected,
  mainLevee,
  mainEnCours,
  onReaction,
  onMain,
}) {
  const [ouvert, setOuvert] = useState(false);
  const conteneur = useRef(null);
  const bouton = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!connected) setOuvert(false);
  }, [connected]);

  useEffect(() => {
    if (!ouvert) return;

    function fermer(event) {
      if (!conteneur.current?.contains(event.target)) {
        setOuvert(false);
      }
    }

    function gererClavier(event) {
      if (event.key === 'Escape') {
        setOuvert(false);
        bouton.current?.focus();
      }
    }

    document.addEventListener('pointerdown', fermer);
    document.addEventListener('keydown', gererClavier);

    return () => {
      document.removeEventListener('pointerdown', fermer);
      document.removeEventListener('keydown', gererClavier);
    };
  }, [ouvert]);

  return (
    <div className="live-interaction-controls" ref={conteneur}>
      <button
        ref={bouton}
        type="button"
        className={`live-room-command${ouvert ? ' is-active' : ''}`}
        disabled={!connected}
        aria-label="Choisir une réaction"
        aria-expanded={ouvert}
        aria-controls={ouvert ? menuId : undefined}
        onClick={() => setOuvert((previous) => !previous)}
      >
        <span aria-hidden="true">😊</span>
        <small>Réagir</small>
      </button>

      {ouvert && (
        <div
          id={menuId}
          className="live-reaction-picker"
          role="group"
          aria-label="Réactions disponibles"
        >
          {REACTIONS_LIVE.map((item) => (
            <button
              key={item.emoji}
              type="button"
              title={item.label}
              aria-label={item.label}
              onClick={() => {
                void onReaction(item.emoji);
                setOuvert(false);
                bouton.current?.focus();
              }}
            >
              <span aria-hidden="true">{item.emoji}</span>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        className={`live-room-command${mainLevee ? ' is-active' : ''}`}
        disabled={!connected || mainEnCours}
        aria-label={mainLevee ? 'Baisser la main' : 'Lever la main'}
        aria-pressed={mainLevee}
        onClick={() => {
          void onMain();
        }}
      >
        <span aria-hidden="true">✋</span>
        <small>
          {mainLevee ? 'Baisser' : 'Lever la main'}
        </small>
      </button>
    </div>
  );
}

export default CommandesInteractions;