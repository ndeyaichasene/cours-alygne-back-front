import { Router } from 'express'
import { authenticate, authorize, requireVerifiedEmail } from '../../middlewares/authenticate.js'
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { LiveController } from './live.controller.js'
import { validateLiveJoin } from './live.middleware.js'
import { createLiveSchema,listLivesQuerySchema,participantActionParamsSchema,participantTicketBodySchema,sessionParamsSchema,slugParamsSchema} from './live.schema.js'
import { LiveQuizController } from './live-quiz.controller.js'
import { createLiveQuizSchema, liveQuizParamsSchema, participantQuizParamsSchema, submitLiveQuizAnswerSchema } from './live-quiz.schema.js'

const controller = new LiveController();
const quizController = new LiveQuizController();

export const liveRouter = Router()
liveRouter.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

liveRouter.get(
  '/',
  authenticate,
  validateQuery(listLivesQuerySchema),
  asyncHandler(controller.list),
)

liveRouter.post(
  '/',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateBody(createLiveSchema),
  asyncHandler(controller.create),
)

liveRouter.get(
  '/public/:slug',
  validateParams(slugParamsSchema),
  asyncHandler(controller.getBySlug),
)

liveRouter.post(
  '/public/:slug/join',
  optionalAuthenticate,
  validateParams(slugParamsSchema),
  validateLiveJoin,
  asyncHandler(controller.join),
)

liveRouter.post(
  '/participant/status',
  validateBody(participantTicketBodySchema),
  asyncHandler(controller.participantStatus),
)

liveRouter.post(
  '/participant/token',
  validateBody(participantTicketBodySchema),
  asyncHandler(controller.participantToken),
)

liveRouter.post(
  '/participant/presentation-requests',
  validateBody(participantTicketBodySchema),
  asyncHandler(controller.requestPresentation),
)

liveRouter.post(
  '/:sessionId/start',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(sessionParamsSchema),
  asyncHandler(controller.start),
)

liveRouter.patch(
  '/:sessionId',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(sessionParamsSchema),
  validateBody(createLiveSchema),
  asyncHandler(controller.update),
)

liveRouter.post(
  '/:sessionId/end',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(sessionParamsSchema),
  asyncHandler(controller.end),
)

liveRouter.get(
  '/:sessionId/participants',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(sessionParamsSchema),
  asyncHandler(controller.listParticipants),
)

liveRouter.post(
  '/:sessionId/participants/:participantId/admit',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(participantActionParamsSchema),
  asyncHandler(controller.admitParticipant),
)

liveRouter.post(
  '/:sessionId/participants/:participantId/reject',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(participantActionParamsSchema),
  asyncHandler(controller.rejectParticipant),
)

liveRouter.post(
  '/:sessionId/participants/:participantId/presentation/approve',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(participantActionParamsSchema),
  asyncHandler(controller.approvePresentation),
)

liveRouter.post(
  '/:sessionId/participants/:participantId/presentation/reject',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(participantActionParamsSchema),
  asyncHandler(controller.rejectPresentation),
)

liveRouter.post(
  '/participant/quizzes/current',
  validateBody(participantTicketBodySchema),
  asyncHandler(quizController.current),
)

liveRouter.post(
  '/participant/quizzes/:quizId/answers',
  validateParams(participantQuizParamsSchema),
  validateBody(submitLiveQuizAnswerSchema),
  asyncHandler(quizController.answer),
)

liveRouter.post(
  '/:sessionId/quizzes',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(sessionParamsSchema),
  validateBody(createLiveQuizSchema),
  asyncHandler(quizController.launch),
)

liveRouter.get(
  '/:sessionId/quizzes',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(sessionParamsSchema),
  asyncHandler(quizController.list),
)

liveRouter.post(
  '/:sessionId/quizzes/:quizId/close',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(liveQuizParamsSchema),
  asyncHandler(quizController.close),
)

liveRouter.get(
  '/:sessionId/quizzes/:quizId/results',
  authenticate,
  requireVerifiedEmail,
  authorize('teacher'),
  validateParams(liveQuizParamsSchema),
  asyncHandler(quizController.results),
)
