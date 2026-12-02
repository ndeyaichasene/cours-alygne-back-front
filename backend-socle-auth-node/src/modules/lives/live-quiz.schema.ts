import { z } from 'zod'
import {
  participantTicketBodySchema,
  sessionParamsSchema,
} from './live.schema.js'

const optionSchema = z
  .string()
  .trim()
  .min(1, 'Renseignez chaque proposition.')
  .max(500, 'Une proposition ne doit pas dépasser 500 caractères.')

const optionIndexSchema = z
  .number()
  .int()
  .min(0, 'Choisissez une proposition de A à D.')
  .max(3, 'Choisissez une proposition de A à D.')

const quizIdSchema = z.uuid('Identifiant de quiz invalide.')

export const createLiveQuizSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Renseignez la consigne du quiz.')
    .max(2000, 'La consigne ne doit pas dépasser 2000 caractères.'),

  options: z
    .tuple([
      optionSchema,
      optionSchema,
      optionSchema,
      optionSchema,
    ])
    .refine(
      (options) => new Set(options).size === options.length,
      'Les quatre propositions doivent être différentes.',
    ),

  
  correct_option_index: optionIndexSchema,

  duration_seconds: z
    .number()
    .int()
    .min(1, 'La durée doit être au moins une seconde.')
    .max(4_294_967_295, 'La durée demandée est trop grande.')
    .default(30),
})

export const liveQuizParamsSchema = sessionParamsSchema.extend({
  quizId: quizIdSchema,
})

export const participantQuizParamsSchema = z.object({
  quizId: quizIdSchema,
})

export const submitLiveQuizAnswerSchema =
  participantTicketBodySchema.extend({
    option_index: optionIndexSchema,
  })

export type CreateLiveQuizInput =
  z.infer<typeof createLiveQuizSchema>

export type LiveQuizParams =
  z.infer<typeof liveQuizParamsSchema>

export type ParticipantQuizParams =
  z.infer<typeof participantQuizParamsSchema>

export type SubmitLiveQuizAnswerInput =
  z.infer<typeof submitLiveQuizAnswerSchema>