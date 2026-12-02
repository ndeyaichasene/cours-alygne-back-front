import { useState } from 'react';
import FormulaireQuiz from './FormulaireQuiz.jsx';
import IconeLive from './IconeLive.jsx';
import useAnimationLive from './useAnimationLive.js';
import { dateHeure } from './live-format.js';

const lettre = index => String.fromCharCode(65 + index);

export default function PanneauAnimation({
  sessionId,
  connected,
  onSessionUpdate,
  onFermer,
}) {
  const [onglet, setOnglet] = useState('animer');

  const animation = useAnimationLive(
    sessionId,
    connected,
    onSessionUpdate,
  );

  const occupe = Boolean(animation.action);

  function consulter(quizId) {
    animation.selectionnerQuiz(quizId);
    setOnglet('engagement');
  }

  return (
    <aside
      className="live-room-sidepanel live-animation-panel"
      aria-label="Animation du cours"
    >
      <header>
        <div>
          <h2>Animer le cours</h2>
          <p className="live-hint">
            Quiz et participation en direct
          </p>
        </div>

        <button
          className="live-action-icon"
          type="button"
          onClick={onFermer}
          aria-label="Fermer l’animation"
        >
          <IconeLive nom="fermer" />
        </button>
      </header>

      <nav
        className="live-animation-tabs"
        aria-label="Sections de l’animation"
      >
        {[
          ['animer', 'Animer', 'demarrer'],
          ['engagement', 'Engagement', 'personnes'],
          ['journal', 'Journal', 'horloge'],
        ].map(([valeur, titre, icone]) => (
          <button
            key={valeur}
            type="button"
            aria-pressed={onglet === valeur}
            className={onglet === valeur ? 'is-active' : ''}
            disabled={occupe}
            onClick={() => setOnglet(valeur)}
          >
            <IconeLive nom={icone} taille={16} />
            {titre}
          </button>
        ))}
      </nav>

      {animation.erreur && (
        <div className="glass-alert" role="alert">
          <p>{animation.erreur}</p>
          <button
            className="live-secondary-button"
            type="button"
            disabled={occupe || !connected}
            onClick={animation.reessayer}
          >
            Réessayer
          </button>
        </div>
      )}

      {!connected ? (
        <p className="live-hint" role="status">
          Reconnectez-vous à la salle pour gérer les quiz.
        </p>
      ) : animation.chargement && animation.quizzes.length === 0 ? (
        <p className="live-hint" role="status">
          Chargement des quiz…
        </p>
      ) : (
        <>
          {onglet === 'animer' && (
            animation.quizActif ? (
              <section className="live-quiz-running">
                <span className="live-eyebrow">QUIZ EN COURS</span>

                <h3>{animation.quizActif.question}</h3>

                <p className="live-hint">
                  Fin : {dateHeure(animation.quizActif.ends_at)}
                </p>

                <p>
                  Bonne réponse :{' '}
                  <strong>
                    {lettre(animation.quizActif.correct_option_index)}
                  </strong>
                </p>

                <button
                  className="live-danger-button"
                  type="button"
                  disabled={occupe}
                  onClick={() =>
                    animation.cloturer(animation.quizActif.id)
                  }
                >
                  <IconeLive nom="terminer" taille={18} />
                  {animation.action === 'cloture'
                    ? 'Clôture…'
                    : 'Clôturer le quiz'}
                </button>

                <button
                  className="live-secondary-button"
                  type="button"
                  disabled={occupe}
                  onClick={() =>
                    consulter(animation.quizActif.id)
                  }
                >
                  Voir les résultats
                </button>
              </section>
            ) : (!animation.erreur || animation.quizzes.length > 0) && (
              <FormulaireQuiz
                onLancer={animation.lancer}
                desactive={occupe || animation.chargement}
              />
            )
          )}

          {onglet === 'engagement' && (
            <section
              className="live-quiz-results"
              aria-label="Résultats privés du quiz"
            >
              <h3>Participation au quiz</h3>

              <p className="live-hint">
                Ces résultats sont réservés au professeur.
              </p>

              {!animation.quizSelectionne ? (
                <p className="live-hint">
                  Lancez un quiz pour voir les résultats.
                </p>
              ) : !animation.resultats ? (
                <p className="live-hint" role="status">
                  Chargement des résultats…
                </p>
              ) : (
                <ResultatsQuiz resultats={animation.resultats} />
              )}
            </section>
          )}

          {onglet === 'journal' && (
            <section
              className="live-quiz-history"
              aria-label="Historique des quiz"
            >
              <h3>Journal des quiz</h3>

              {animation.quizzes.length === 0 ? (
                <p className="live-hint">
                  Les quiz lancés apparaîtront ici.
                </p>
              ) : (
                <ol>
                  {animation.quizzes.map(quiz => (
                    <li key={quiz.id}>
                      <button
                        type="button"
                        disabled={occupe}
                        onClick={() => consulter(quiz.id)}
                      >
                        <strong>{quiz.question}</strong>

                        <time dateTime={quiz.started_at}>
                          {dateHeure(quiz.started_at)}
                        </time>

                        <span>
                          {quiz.status === 'active'
                            ? 'En cours'
                            : 'Terminé'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </>
      )}
    </aside>
  );
}

function ResultatsQuiz({ resultats }) {
  const {
    quiz,
    total_answers,
    correct_answers,
    option_counts,
    answers,
  } = resultats;

  return (
    <>
      <h4>{quiz.question}</h4>

      <div className="live-quiz-stats">
        <div>
          <strong>{total_answers}</strong>
          <span>Réponses reçues</span>
        </div>
        <div>
          <strong>{correct_answers}</strong>
          <span>Bonnes réponses</span>
        </div>
      </div>

      <div className="live-quiz-distribution">
        {quiz.options.map((option, index) => (
          <div
            key={index}
            className={`live-quiz-result${
              index === quiz.correct_option_index
                ? ' is-correct'
                : ''
            }`}
          >
            <p>
              <strong>{lettre(index)}.</strong> {option}
            </p>

            {index === quiz.correct_option_index && (
              <small>Bonne réponse</small>
            )}

            <progress
              value={option_counts[index]}
              max={Math.max(1, total_answers)}
              aria-label={`Réponses pour la proposition ${lettre(index)}`}
            />

            <span>
              {option_counts[index]} / {total_answers}
            </span>
          </div>
        ))}
      </div>

      <h4>Réponses des participants</h4>

      {answers.length === 0 ? (
        <p className="live-hint">
          Aucune réponse reçue pour le moment.
        </p>
      ) : (
        <ul className="live-quiz-answers">
          {answers.map(answer => (
            <li key={answer.id}>
              <span>
                {answer.participant?.display_name || 'Participant'}
              </span>
              <strong>{lettre(answer.option_index)}</strong>
              <small>
                {answer.is_correct ? 'Correcte' : 'Incorrecte'}
              </small>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}