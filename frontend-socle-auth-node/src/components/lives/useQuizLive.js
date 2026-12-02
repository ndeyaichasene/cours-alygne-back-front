import { useEffect, useRef, useState } from 'react';
import {
  getCurrentLiveQuizRequest,
  submitLiveQuizAnswerRequest,
} from '../../services/quizLive.js';

const etatVide = (ticket = null) => ({
  ticket,
  quiz: null,
  reponse: null,
  decalage: 0,
});

export default function useQuizLive(ticket, connected) {
  const [etat, setEtat] = useState(etatVide);
  const [chargement, setChargement] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreurLecture, setErreurLecture] = useState('');
  const [erreurAction, setErreurAction] = useState('');
  const [maintenant, setMaintenant] = useState(Date.now);
  const [tentative, setTentative] = useState(0);

  const contexteRef = useRef(null);

  useEffect(() => {
    setEtat(etatVide(ticket));
    setEnvoi(false);
    setErreurLecture('');
    setErreurAction('');
    setChargement(Boolean(ticket && connected));

    if (!ticket || !connected) return;

    const contexte = {
      ticket,
      version: 0,
      envoi: false,
      arrete: false,
      quizId: null,
      timer: null,
    };

    contexteRef.current = contexte;

    async function charger() {
      if (
        contexteRef.current !== contexte ||
        contexte.arrete
      ) return;

      if (contexte.envoi) {
        contexte.timer = setTimeout(charger, 2000);
        return;
      }

      const version = contexte.version;
      let delai = 2000;

      try {
        const data = await getCurrentLiveQuizRequest(ticket);

        if (
          contexteRef.current !== contexte ||
          version !== contexte.version
        ) return;

        if (!data || !Object.hasOwn(data, 'quiz')) {
          throw new Error(
            'La réponse du serveur pour le quiz est invalide.',
          );
        }

        const recu = Date.now();
        const heureServeur = Date.parse(data.server_now);

        if (
          contexte.quizId !== data.quiz?.id ||
          data.answer
        ) {
          setErreurAction('');
        }

        contexte.quizId = data.quiz?.id ?? null;

        setEtat({
          ticket,
          quiz: data.quiz ?? null,
          reponse: data.answer ?? null,
          decalage: Number.isFinite(heureServeur)
            ? heureServeur - recu
            : 0,
        });

        setMaintenant(recu);
        setErreurLecture('');
      } catch (error) {
        if (
          contexteRef.current !== contexte ||
          version !== contexte.version
        ) return;

        setErreurLecture(
          error.message || 'Impossible de charger le quiz.',
        );

        delai = error.status === 429 ? 15000 : 5000;

        if ([401, 403, 404, 409].includes(error.status)) {
          contexte.arrete = true;
          contexte.quizId = null;
          setEtat(etatVide(ticket));
        }
      } finally {
        if (contexteRef.current === contexte) {
          setChargement(false);

          if (!contexte.arrete) {
            contexte.timer = setTimeout(charger, delai);
          }
        }
      }
    }

    void charger();

    return () => {
      clearTimeout(contexte.timer);

      if (contexteRef.current === contexte) {
        contexteRef.current = null;
      }
    };
  }, [ticket, connected, tentative]);

  const contexteValide = Boolean(
    connected && ticket && etat.ticket === ticket,
  );

  const quiz = contexteValide ? etat.quiz : null;
  const reponse = contexteValide ? etat.reponse : null;

  useEffect(() => {
    if (quiz?.status !== 'active') return;

    setMaintenant(Date.now());

    const timer = setInterval(
      () => setMaintenant(Date.now()),
      250,
    );

    return () => clearInterval(timer);
  }, [quiz?.id, quiz?.status]);

  const fin = Date.parse(quiz?.ends_at);

  const tempsRestant =
    quiz?.status === 'active' && Number.isFinite(fin)
      ? Math.max(
          0,
          Math.ceil((fin - maintenant - etat.decalage) / 1000),
        )
      : 0;

  const peutRepondre = Boolean(
    contexteValide &&
    quiz?.status === 'active' &&
    tempsRestant > 0 &&
    !reponse &&
    !envoi &&
    !chargement &&
    !erreurLecture,
  );

  async function repondre(optionIndex) {
    const contexte = contexteRef.current;

    if (
      !peutRepondre ||
      !contexte ||
      contexte.ticket !== ticket ||
      contexte.envoi ||
      contexte.arrete ||
      contexte.quizId !== quiz?.id ||
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex > 3
    ) return false;

    const quizId = quiz.id;

    contexte.envoi = true;

    // Ignore les lectures commencées avant cet envoi.
    contexte.version += 1;

    setEnvoi(true);
    setErreurAction('');

    try {
      const data = await submitLiveQuizAnswerRequest(
        quizId,
        ticket,
        optionIndex,
      );

      if (contexteRef.current !== contexte) return false;

      if (data?.answer?.quiz_id !== quizId) {
        throw new Error(
          'La confirmation du serveur est invalide.',
        );
      }

      setEtat(previous =>
        previous.quiz?.id === quizId
          ? { ...previous, reponse: data.answer }
          : previous,
      );

      return true;
    } catch (error) {
      if (contexteRef.current === contexte) {
        setErreurAction(
          error.message || 'Impossible d’envoyer votre réponse.',
        );
      }

      return false;
    } finally {
      if (contexteRef.current === contexte) {
        contexte.envoi = false;
        setEnvoi(false);
      }
    }
  }

  function reessayer() {
    setTentative(previous => previous + 1);
  }

  return {
    quiz,
    reponse,
    tempsRestant,
    peutRepondre,
    chargement: Boolean(
      connected && ticket && (!contexteValide || chargement),
    ),
    envoi: contexteValide && envoi,
    erreur: contexteValide
      ? erreurAction || erreurLecture
      : '',
    repondre,
    reessayer,
  };
}