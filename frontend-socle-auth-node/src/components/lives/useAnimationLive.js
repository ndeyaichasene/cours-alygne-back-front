import { useEffect, useRef, useState } from 'react';
import {
  launchLiveQuizRequest,
  listLiveQuizzesRequest,
  closeLiveQuizRequest,
  getLiveQuizResultsRequest,
} from '../../services/quizLive.js';

const etatVide = (sessionId = null) => ({
  sessionId,
  quizzes: [],
  selectionId: null,
  resultats: null,
});

export default function useAnimationLive(
  sessionId,
  actif,
  onSessionUpdate,
) {
  const [etat, setEtat] = useState(etatVide);
  const [chargement, setChargement] = useState(false);
  const [action, setAction] = useState('');
  const [erreurLecture, setErreurLecture] = useState('');
  const [erreurAction, setErreurAction] = useState('');
  const [tentative, setTentative] = useState(0);

  const contexteRef = useRef(null);
  const sessionUpdateRef = useRef(onSessionUpdate);

  useEffect(() => {
    sessionUpdateRef.current = onSessionUpdate;
  }, [onSessionUpdate]);

  useEffect(() => {
    setEtat(etatVide(sessionId));
    setAction('');
    setErreurLecture('');
    setErreurAction('');
    setChargement(Boolean(sessionId && actif));

    if (!sessionId || !actif) return;

    const contexte = {
      sessionId,
      selectionId: null,
      dernierActif: null,
      version: 0,
      action: false,
      arrete: false,
      timer: null,
    };

    contexteRef.current = contexte;

    async function charger() {
      if (
        contexteRef.current !== contexte ||
        contexte.arrete
      ) return;

      if (contexte.action) {
        contexte.timer = setTimeout(charger, 2000);
        return;
      }

      const version = contexte.version;

      const valide = () =>
        contexteRef.current === contexte &&
        version === contexte.version;

      const mettreAJourSession = updated =>
        sessionUpdateRef.current?.(updated);

      let delai = 2000;

      try {
        const data = await listLiveQuizzesRequest(
          sessionId,
          mettreAJourSession,
        );

        if (!valide()) return;

        if (!Array.isArray(data?.quizzes)) {
          throw new Error('L’historique des quiz est invalide.');
        }

        const quizActif = data.quizzes.find(
          quiz => quiz.status === 'active',
        );

        const selection =
          data.quizzes.find(
            quiz => quiz.id === contexte.selectionId,
          ) ??
          quizActif ??
          data.quizzes[0] ??
          null;

        const resultats = selection
          ? await getLiveQuizResultsRequest(
              sessionId,
              selection.id,
              mettreAJourSession,
            )
          : null;

        if (!valide()) return;

        if (
          selection &&
          resultats?.quiz?.id !== selection.id
        ) {
          throw new Error('Les résultats du quiz sont invalides.');
        }

        const quizzes = data.quizzes.map(quiz =>
          quiz.id === resultats?.quiz?.id
            ? resultats.quiz
            : quiz,
        );

        const nouvelActif =
          quizzes.find(quiz => quiz.status === 'active')?.id ??
          null;

        if (nouvelActif !== contexte.dernierActif) {
          setErreurAction('');
        }

        contexte.dernierActif = nouvelActif;
        contexte.selectionId = selection?.id ?? null;

        setEtat({
          sessionId,
          quizzes,
          selectionId: contexte.selectionId,
          resultats,
        });

        setErreurLecture('');
      } catch (error) {
        if (!valide()) return;

        setErreurLecture(
          error.message || 'Impossible de charger les quiz.',
        );

        delai = error.status === 429 ? 15000 : 5000;

        if ([401, 403, 404].includes(error.status)) {
          contexte.arrete = true;
          setEtat(etatVide(sessionId));
        }
      } finally {
        if (contexteRef.current === contexte) {
          if (version === contexte.version) {
            setChargement(false);
          }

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
  }, [sessionId, actif, tentative]);

  const visible = Boolean(
    actif && sessionId && etat.sessionId === sessionId,
  );

  const quizzes = visible ? etat.quizzes : [];

  function selectionnerQuiz(quizId) {
    const contexte = contexteRef.current;

    if (
      !visible ||
      !contexte ||
      contexte.sessionId !== sessionId ||
      contexte.action ||
      contexte.arrete ||
      contexte.selectionId === quizId ||
      !quizzes.some(quiz => quiz.id === quizId)
    ) return;

    contexte.selectionId = quizId;
    contexte.version += 1;

    setEtat(previous => ({
      ...previous,
      selectionId: quizId,
      resultats: null,
    }));

    setChargement(true);
  }

  async function executer(nom, request) {
    const contexte = contexteRef.current;

    if (
      !visible ||
      !contexte ||
      contexte.sessionId !== sessionId ||
      contexte.action ||
      contexte.arrete
    ) return false;

    contexte.action = true;
    contexte.version += 1;

    setAction(nom);
    setErreurAction('');

    try {
      const data = await request(
        updated => sessionUpdateRef.current?.(updated),
      );

      if (contexteRef.current !== contexte) return false;

      if (
        !data?.quiz?.id ||
        data.quiz.live_session_id !== sessionId
      ) {
        throw new Error(
          'La confirmation du serveur est invalide.',
        );
      }

      contexte.selectionId = data.quiz.id;

      setEtat(previous => ({
        ...previous,

        quizzes: previous.quizzes.some(
          quiz => quiz.id === data.quiz.id,
        )
          ? previous.quizzes.map(quiz =>
              quiz.id === data.quiz.id ? data.quiz : quiz,
            )
          : [data.quiz, ...previous.quizzes],

        selectionId: data.quiz.id,

        resultats: previous.resultats?.quiz?.id === data.quiz.id
          ? { ...previous.resultats, quiz: data.quiz }
          : null,
      }));

      setErreurLecture('');
      return true;
    } catch (error) {
      if (contexteRef.current === contexte) {
        setErreurAction(
          error.message || 'Cette action n’a pas pu aboutir.',
        );
      }

      return false;
    } finally {
      if (contexteRef.current === contexte) {
        contexte.action = false;
        setAction('');
      }
    }
  }

  function lancer(body) {
    return executer('lancement', update =>
      launchLiveQuizRequest(sessionId, body, update),
    );
  }

  function cloturer(quizId) {
    return executer('cloture', update =>
      closeLiveQuizRequest(sessionId, quizId, update),
    );
  }

  return {
    quizzes,

    quizActif:
      quizzes.find(quiz => quiz.status === 'active') ?? null,

    quizSelectionne:
      quizzes.find(quiz => quiz.id === etat.selectionId) ?? null,

    resultats: visible ? etat.resultats : null,

    chargement: Boolean(
      actif && sessionId && (!visible || chargement),
    ),

    action: visible ? action : '',

    erreur: visible
      ? erreurAction || erreurLecture
      : '',

    selectionnerQuiz,
    lancer,
    cloturer,

    reessayer: () => setTentative(previous => previous + 1),
  };
}