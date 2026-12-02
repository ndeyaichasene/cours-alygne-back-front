import { useId, useRef, useState } from 'react';
import IconeLive from './IconeLive.jsx';

export default function FormulaireQuiz({
  onLancer,
  desactive = false,
}) {
  const id = useId();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [bonneReponse, setBonneReponse] = useState(null);
  const [duree, setDuree] = useState('30');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const envoiRef = useRef(false);
  const bloque = desactive || envoi;

  function changerOption(index, valeur) {
    setOptions(previous =>
      previous.map((option, i) => i === index ? valeur : option),
    );
    setErreur('');
  }

  async function soumettre(event) {
    event.preventDefault();
    if (bloque || envoiRef.current) return;

    const consigne = question.trim();
    const choix = options.map(option => option.trim());
    const secondes = Number(duree);

    if (!consigne || consigne.length > 2000) {
      setErreur('Renseignez une consigne de 1 à 2000 caractères.');
      return;
    }

    if (choix.some(option => !option || option.length > 500)) {
      setErreur(
        'Renseignez les quatre propositions (500 caractères maximum chacune).',
      );
      return;
    }

    if (new Set(choix).size !== 4) {
      setErreur('Les quatre propositions doivent être différentes.');
      return;
    }

    if (
      !Number.isInteger(bonneReponse) ||
      bonneReponse < 0 ||
      bonneReponse > 3
    ) {
      setErreur(
        'Sélectionnez la bonne réponse avec le bouton rond.',
      );
      return;
    }

    if (
      !Number.isInteger(secondes) ||
      secondes < 1 ||
      secondes > 4294967295
    ) {
      setErreur(
        'Indiquez une durée entière valide, d’au moins une seconde.',
      );
      return;
    }

    envoiRef.current = true;
    setEnvoi(true);
    setErreur('');

    try {
      const succes = await onLancer({
        question: consigne,
        options: choix,
        correct_option_index: bonneReponse,
        duration_seconds: secondes,
      });

      if (succes) {
        setQuestion('');
        setOptions(['', '', '', '']);
        setBonneReponse(null);
      }
    } catch {
      setErreur('Impossible de lancer le quiz. Réessayez.');
    } finally {
      envoiRef.current = false;
      setEnvoi(false);
    }
  }

  return (
    <form
      className="live-form live-quiz-form"
      onSubmit={soumettre}
      noValidate
    >
      <fieldset className="live-quiz-fields" disabled={bloque}>
        <legend>Quiz à choix multiple</legend>

        <div className="field">
          <label htmlFor={`${id}-question`}>Consigne</label>
          <textarea
            id={`${id}-question`}
            rows={3}
            maxLength={2000}
            required
            placeholder="Ex. : Quel mot-clé déclare une constante ?"
            value={question}
            onChange={event => {
              setQuestion(event.target.value);
              setErreur('');
            }}
          />
        </div>

        <fieldset className="live-quiz-choices">
          <legend>Propositions — une seule bonne réponse</legend>

          {options.map((option, index) => {
            const lettre = String.fromCharCode(65 + index);

            return (
              <div className="live-quiz-option" key={index}>
                <div className="field">
                  <label htmlFor={`${id}-option-${index}`}>
                    Proposition {lettre}
                  </label>

                  <input
                    id={`${id}-option-${index}`}
                    type="text"
                    maxLength={500}
                    required
                    placeholder={`Réponse ${lettre}`}
                    value={option}
                    onChange={event =>
                      changerOption(index, event.target.value)
                    }
                  />
                </div>

                <label className="live-quiz-correct">
                  <input
                    type="radio"
                    name={`${id}-bonne-reponse`}
                    value={index}
                    checked={bonneReponse === index}
                    onChange={() => {
                      setBonneReponse(index);
                      setErreur('');
                    }}
                    required
                  />
                  <span>Bonne réponse {lettre}</span>
                </label>
              </div>
            );
          })}
        </fieldset>

        <div className="field">
          <label htmlFor={`${id}-duree`}>
            Durée en secondes
          </label>

          <input
            id={`${id}-duree`}
            type="number"
            min={1}
            max={4294967295}
            step={1}
            required
            value={duree}
            onChange={event => {
              setDuree(event.target.value);
              setErreur('');
            }}
          />
        </div>

        <p className="live-hint">
          Le quiz se termine au plus tard à la fin du live.
        </p>

        {erreur && (
          <p className="glass-alert" role="alert">
            {erreur}
          </p>
        )}

        <button
          className="live-main-button"
          type="submit"
          disabled={bloque}
        >
          <IconeLive nom="demarrer" taille={18} />
          {envoi ? 'Lancement…' : 'Lancer maintenant'}
        </button>
      </fieldset>
    </form>
  );
}