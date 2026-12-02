import type { RequestHandler } from 'express'
import { authenticate } from './authenticate.js'

export const optionalAuthenticate: RequestHandler = (req, res, next) => {
  if (req.header('authorization')) {
    return authenticate(req, res, next)
  }
  next()
}
