import { authorizedRequest, publicRequest } from './requete.js';

export async function launchLiveQuizRequest(
  sessionId,
  body,
  onSessionUpdate,
) {
  const payload = await authorizedRequest(
    `/lives/${encodeURIComponent(sessionId)}/quizzes`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
    onSessionUpdate,
  );

  return payload.data;
}

export async function listLiveQuizzesRequest(
  sessionId,
  onSessionUpdate,
) {
  const payload = await authorizedRequest(
    `/lives/${encodeURIComponent(sessionId)}/quizzes`,
    {},
    onSessionUpdate,
  );

  return payload.data;
}

export async function closeLiveQuizRequest(
  sessionId,
  quizId,
  onSessionUpdate,
) {
  const payload = await authorizedRequest(
    `/lives/${encodeURIComponent(sessionId)}/quizzes/${encodeURIComponent(quizId)}/close`,
    { method: 'POST' },
    onSessionUpdate,
  );

  return payload.data;
}

export async function getLiveQuizResultsRequest(
  sessionId,
  quizId,
  onSessionUpdate,
) {
  const payload = await authorizedRequest(
    `/lives/${encodeURIComponent(sessionId)}/quizzes/${encodeURIComponent(quizId)}/results`,
    {},
    onSessionUpdate,
  );

  return payload.data;
}

export async function getCurrentLiveQuizRequest(ticket) {
  const payload = await publicRequest(
    '/lives/participant/quizzes/current',
    {
      method: 'POST',
      body: JSON.stringify({ ticket }),
    },
  );

  return payload.data;
}

export async function submitLiveQuizAnswerRequest(
  quizId,
  ticket,
  optionIndex,
) {
  const payload = await publicRequest(
    `/lives/participant/quizzes/${encodeURIComponent(quizId)}/answers`,
    {
      method: 'POST',
      body: JSON.stringify({
        ticket,
        option_index: optionIndex,
      }),
    },
  );

  return payload.data;
}