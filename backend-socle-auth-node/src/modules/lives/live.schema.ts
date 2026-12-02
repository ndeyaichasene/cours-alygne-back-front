import { z } from 'zod'

export const liveAccessModes = ['enrolled_only', 'public_direct', 'public_waiting_room'] as const
export const liveStatuses = ['scheduled', 'live', 'ended'] as const

export const createLiveSchema = z.object({
  course_id: z.uuid('Sélectionnez un cours valide.'),
  title: z.string().trim().min(3, 'Le titre doit contenir au moins 3 caractères.').max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  access_mode: z.enum(liveAccessModes).default('enrolled_only'),
  scheduled_at: z.iso.datetime().nullable().optional(),
  scheduled_end_at: z.iso.datetime().nullable().optional(),
 max_participants: z.number().int().min(1).max(4_294_967_295).optional(),
}).superRefine((input, context) => {
  if (input.scheduled_end_at && (!input.scheduled_at || Date.parse(input.scheduled_end_at) <= Date.parse(input.scheduled_at))) {
    context.addIssue({ code: 'custom', path: ['scheduled_end_at'], message: 'La fin doit être postérieure au début de la séance.' })
  }
})

export const sessionParamsSchema = z.object({
  sessionId: z.uuid('Identifiant de live invalide.'),
})

export const participantActionParamsSchema = z.object({
  sessionId: z.uuid('Identifiant de live invalide.'),
  participantId: z.uuid('Identifiant de participant invalide.'),
})

export const slugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3, 'Slug invalide.')
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug invalide.'),
})

export const publicJoinBodySchema = z.object({
  name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères.').max(120),
  email: z.string().trim().email('Adresse email invalide.').max(255),
})

export const participantTicketBodySchema = z.object({
  ticket: z.string().trim().regex(/^[a-f0-9]{64}$/, 'Ticket invalide.'),
})

export const listLivesQuerySchema = z.object({
  status: z.enum(liveStatuses).optional(),
})

export type CreateLiveInput = z.infer<typeof createLiveSchema>
export type PublicJoinInput = z.infer<typeof publicJoinBodySchema>
export type ListLivesQuery = z.infer<typeof listLivesQuerySchema>
