import { useId, useState } from 'react';
import IconeLive from './IconeLive.jsx';

const lettre = index => String.fromCharCode(65 + index);

const chronometre = secondes =>
  `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;

export default function QuizParticipant({
  suivi,
  connected,
  onFermer,
}) {
  const id = useId();
  const [choix, setChoix] = useState({
    quizId: null,
    index: null,
  });

  const {
    quiz,
    reponse,
    tempsRestant,
    peutRepondre,
    chargement,
    envoi,
    erreur,
  } = suivi;

  const selection =
    reponse?.option_index ??
    (choix.quizId === quiz?.id ? choix.index : null);

  const corrige =
    quiz?.status === 'closed' &&
    Number.isInteger(quiz.correct_option_index);

  function envoyer(event) {
    event.preventDefault();

    if (
      !connected ||
      !peutRepondre ||
      !Number.isInteger(selection)
    ) return;

    void suivi.repondre(selection);
  }

  return (
    <aside
      className="live-room-sidepanel live-participant-quiz"
      aria-label="Quiz du cours"
    >
      <header>
        <h2>Quiz en direct</h2>

        <button
          className="live-action-icon"
          type="button"
          onClick={onFermer}
          aria-label="Fermer le quiz"
        >
          <IconeLive nom="fermer" />
        </button>
      </header>

      {erreur && (
        <div className="glass-alert" role="alert">
          <p>{erreur}</p>
          <button
            className="live-secondary-button"
            type="button"
            onClick={suivi.reessayer}
            disabled={!connected || envoi}
          >
            Réessayer
          </button>
        </div>
      )}

      {!connected ? (
        <p className="live-hint" role="status">
          Reconnectez-vous à la salle pour retrouver le quiz.
        </p>
      ) : chargement && !quiz ? (
        <p className="live-hint" role="status">
          Chargement du quiz…
        </p>
      ) : !quiz ? (
        <div className="live-panel-empty">
          <IconeLive nom="demarrer" taille={32} />
          <p>
            Le prochain quiz du professeur apparaîtra ici.
          </p>
        </div>
      ) : (
        <>
          <div className="live-quiz-heading">
            <span className="live-eyebrow">
              UNE SEULE RÉPONSE
            </span>

            {quiz.status === 'active' && (
              <span
                className="live-quiz-timer"
                role="timer"
                aria-label={`Temps restant : ${chronometre(tempsRestant)}`}
              >
                <IconeLive nom="horloge" taille={16} />
                {chronometre(tempsRestant)}
              </span>
            )}
          </div>

          <h3 className="live-quiz-question">
            {quiz.question}
          </h3>

          <form onSubmit={envoyer}>
            <fieldset
              className="live-quiz-answer-list"
              disabled={!connected || !peutRepondre}
            >
              <legend className="live-sr-only">
                Choisissez votre réponse
              </legend>

              {quiz.options.map((option, index) => {
                const choisi = selection === index;

                const correct =
                  corrige &&
                  quiz.correct_option_index === index;

                const incorrect =
                  corrige &&
                  choisi &&
                  reponse?.is_correct === false;

                return (
                  <label
                    key={index}
                    className={`live-quiz-answer-choice${
                      choisi ? ' is-selected' : ''
                    }${correct ? ' is-correct' : ''}${
                      incorrect ? ' is-wrong' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${id}-reponse`}
                      value={index}
                      checked={choisi}
                      onChange={() =>
                        setChoix({
                          quizId: quiz.id,
                          index,
                        })
                      }
                    />

                    <span className="live-quiz-letter">
                      {lettre(index)}
                    </span>

                    <span className="live-quiz-answer-text">
                      {option}
                    </span>

                    {correct && <small>Bonne réponse</small>}
                    {incorrect && <small>Votre réponse</small>}
                  </label>
                );
              })}
            </fieldset>

            {!reponse &&
              quiz.status === 'active' &&
              tempsRestant > 0 && (
                <button
                  className="live-main-button"
                  type="submit"
                  disabled={
                    !connected ||
                    !peutRepondre ||
                    !Number.isInteger(selection)
                  }
                >
                  <IconeLive nom="envoyer" taille={18} />
                  {envoi ? 'Envoi…' : 'Valider ma réponse'}
                </button>
              )}
          </form>

          <div className="live-quiz-feedback" role="status">
            {corrige ? (
              <>
                <strong>
                  {reponse?.is_correct === true
                    ? 'Bonne réponse !'
                    : 'Quiz terminé'}
                </strong>

                {!reponse && (
                  <p>Vous n’avez pas répondu à ce quiz.</p>
                )}

                <p>
                  Bonne réponse :{' '}
                  {lettre(quiz.correct_option_index)} —{' '}
                  {quiz.options[quiz.correct_option_index]}
                </p>
              </>
            ) : quiz.status === 'closed' ? (
              <p>Quiz terminé.</p>
            ) : reponse ? (
              <p>
                Réponse enregistrée. En attente de la correction.
              </p>
            ) : tempsRestant === 0 ? (
              <p>
                Temps écoulé. En attente de la correction.
              </p>
            ) : (
              <p>
                Votre réponse sera définitive après validation.
              </p>
            )}
          </div>
        </>
      )}
    </aside>
  );
}