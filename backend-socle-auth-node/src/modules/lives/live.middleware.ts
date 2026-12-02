import type { RequestHandler } from 'express'
import { validateBody } from '../../middlewares/validate.js'
import { publicJoinBodySchema } from './live.schema.js'

const validateGuest = validateBody(publicJoinBodySchema)
const validateConnectedUser = validateBody(publicJoinBodySchema.partial().optional())

// L'identité d'un compte connecté vient du middleware d'authentification.
// Un invité doit toujours renseigner son nom et son adresse e-mail.
export const validateLiveJoin: RequestHandler = (req, res, next) => {
  if (req.auth) return validateConnectedUser(req, res, next)
  return validateGuest(req, res, next)
}
