const json = (schema: unknown) => ({
  content: { 'application/json': { schema } },
})

const secured = { security: [{ bearerAuth: [] }] }

export const liveOpenApiSchemas = {
  LiveSession: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      teacher_id: { type: 'string', format: 'uuid' },
      course_id: { type: ['string', 'null'], format: 'uuid' },
      course: { type: ['object', 'null'], properties: { id: { type: 'string', format: 'uuid' }, title: { type: 'string' } } },
      max_participants: { type: 'integer', minimum: 1, maximum: 4294967295, example: 30 },
      title: { type: 'string' },
      description: { type: ['string', 'null'] },
      slug: { type: 'string' },
      access_mode: { type: 'string', enum: ['enrolled_only', 'public_direct', 'public_waiting_room'] },
      status: { type: 'string', enum: ['scheduled', 'live', 'ended'] },
      livekit_room_name: { type: 'string' },
      scheduled_at: { type: ['string', 'null'], format: 'date-time' },
      scheduled_end_at: { type: ['string', 'null'], format: 'date-time', description: 'Fin prévue, postérieure au début ; le professeur termine manuellement le direct.' },
      started_at: { type: ['string', 'null'], format: 'date-time' },
      ended_at: { type: ['string', 'null'], format: 'date-time' },
      created_at: { type: 'string', format: 'date-time' },
      updated_at: { type: 'string', format: 'date-time' },
    },
  },
  LiveParticipant: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      live_session_id: { type: 'string', format: 'uuid' },
      user_id: { type: ['string', 'null'], format: 'uuid' },
      display_name: { type: 'string' },
      email: { type: ['string', 'null'], format: 'email' },
      participant_type: { type: 'string', enum: ['teacher', 'learner', 'guest'] },
      status: { type: 'string', enum: ['waiting', 'admitted', 'rejected'] },
      presentation_status: { type: 'string', enum: ['none', 'pending', 'approved', 'rejected'] },
      livekit_identity: { type: 'string' },
      admitted_at: { type: ['string', 'null'], format: 'date-time' },
      rejected_at: { type: ['string', 'null'], format: 'date-time' },
    },
  },
}

const paths = {
  '/lives': {
    get: {
      tags: ['Lives'],
      summary: 'Lister les lives accessibles au compte connecté',
      ...secured,
      responses: { '200': { description: 'Liste des lives' } },
    },
    post: {
      tags: ['Lives'],
      summary: 'Planifier un live pour son cours (professeur vérifié uniquement)',
      description: 'Les inscrits vérifiés au cours associé entrent directement dans les trois modes. Le professeur définit la capacité propre à chaque séance, professeur compris. Les anciennes séances sans cours conservent leurs règles précédentes.',
      ...secured,
      requestBody: {
        required: true,
        ...json({
          type: 'object',
          required: ['course_id', 'title'],
          properties: {
            course_id: { type: 'string', format: 'uuid', description: 'Un cours actif appartenant au professeur connecté.' },
            title: { type: 'string', example: 'Atelier React & LiveKit' },
            max_participants: { type: 'integer', minimum: 1, maximum: 4294967295, description: 'Capacité choisie par le professeur. Ancien client sans ce champ : valeur de compatibilité 30.' },
            description: { type: ['string', 'null'] },
            access_mode: {
              type: 'string',
              enum: ['enrolled_only', 'public_direct', 'public_waiting_room'],
            },
            scheduled_at: { type: ['string', 'null'], format: 'date-time' },
      scheduled_end_at: { type: ['string', 'null'], format: 'date-time', description: 'Fin prévue, postérieure au début ; le professeur termine manuellement le direct.' },
          },
        }),
      },
      responses: { '201': { description: 'Live planifié' } },
    },
  },
  '/lives/{sessionId}': {
    patch: {
      tags: ['Lives'], summary: 'Modifier une séance programmée dont on est le professeur propriétaire', ...secured,
      parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      requestBody: { required: true, ...json({ type: 'object', required: ['course_id', 'title'], properties: {
        course_id: { type: 'string', format: 'uuid' }, title: { type: 'string', minLength: 3, maxLength: 160 },
        description: { type: ['string', 'null'], maxLength: 2000 },
        access_mode: { type: 'string', enum: ['enrolled_only', 'public_direct', 'public_waiting_room'] },
        scheduled_at: { type: ['string', 'null'], format: 'date-time' }, scheduled_end_at: { type: ['string', 'null'], format: 'date-time' },
        max_participants: { type: 'integer', minimum: 1, maximum: 4294967295 },
      } }) },
      responses: { '200': { description: 'Séance mise à jour, lien inchangé' }, '403': { description: 'Accès refusé' }, '409': { description: 'Séance déjà démarrée ou terminée' } },
    },
  },
  '/lives/public/{slug}': {
    get: {
      tags: ['Lives'],
      summary: 'Afficher les informations publiques d’un live par son slug',
      responses: { '200': { description: 'Informations du live' } },
    },
  },
  '/lives/public/{slug}/join': {
    post: {
      tags: ['Lives'],
      summary: 'Rejoindre un live (invité par nom/email, ou compte connecté)',
      security: [{}, { bearerAuth: [] }],
      description: 'Bearer facultatif. Un invité public direct est admis même avant le démarrage ; le jeton vidéo reste bloqué jusqu’au démarrage. Un invité en attente ne reçoit aucun jeton.',
      requestBody: {
        ...json({
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Alice Dupont' },
            email: { type: 'string', format: 'email', example: 'alice@example.com' },
          },
        }),
      },
      responses: { '201': { description: 'Ticket opaque et statut participant' } },
    },
  },
  '/lives/{sessionId}/start': {
    post: {
      tags: ['Lives'],
      summary: 'Démarrer la salle LiveKit (professeur propriétaire uniquement)',
      ...secured,
      responses: { '200': { description: 'Live démarré' } },
    },
  },
  '/lives/{sessionId}/end': {
    post: {
      tags: ['Lives'],
      summary: 'Terminer un live (professeur propriétaire uniquement)',
      ...secured,
      responses: { '200': { description: 'Live terminé' } },
    },
  },
  '/lives/{sessionId}/participants': {
    get: {
      tags: ['Lives'],
      summary: 'Lister les participants et demandes (professeur propriétaire uniquement)',
      ...secured,
      responses: { '200': { description: 'Liste des participants' } },
    },
  },
  '/lives/{sessionId}/participants/{participantId}/admit': {
    post: {
      tags: ['Lives'],
      summary: 'Accepter un participant en salle d’attente',
      ...secured,
      responses: { '200': { description: 'Participant admis' } },
    },
  },
  '/lives/{sessionId}/participants/{participantId}/reject': {
    post: {
      tags: ['Lives'],
      summary: 'Refuser un participant en salle d’attente',
      ...secured,
      responses: { '200': { description: 'Participant refusé' } },
    },
  },
  '/lives/{sessionId}/participants/{participantId}/presentation/approve': {
    post: {
      tags: ['Lives'],
      summary: 'Accepter une demande de partage d’écran',
      ...secured,
      responses: { '200': { description: 'Présentation autorisée' } },
    },
  },
  '/lives/{sessionId}/participants/{participantId}/presentation/reject': {
    post: {
      tags: ['Lives'],
      summary: 'Refuser une demande de partage d’écran',
      ...secured,
      responses: { '200': { description: 'Présentation refusée' } },
    },
  },
  '/lives/participant/status': {
    post: {
      tags: ['Lives'],
      summary: 'Suivre l’état d’une demande d’entrée via le ticket',
      requestBody: { required: true, ...json({ type: 'object', required: ['ticket'], properties: { ticket: { type: 'string', minLength: 64, maxLength: 64 } } }) },
      responses: { '200': { description: 'Statut du participant et du live' } },
    },
  },
  '/lives/participant/token': {
    post: {
      tags: ['Lives'],
      summary: 'Échanger un ticket admis contre un jeton LiveKit de courte durée',
      requestBody: {
        required: true,
        ...json({
          type: 'object',
          required: ['ticket'],
          properties: { ticket: { type: 'string' } },
        }),
      },
      responses: { '200': { description: 'Jeton LiveKit et URL' } },
    },
  },
  '/lives/participant/presentation-requests': {
    post: {
      tags: ['Lives'],
      summary: 'Demander la permission de présenter son écran',
      requestBody: {
        required: true,
        ...json({
          type: 'object',
          required: ['ticket'],
          properties: { ticket: { type: 'string' } },
        }),
      },
      responses: { '200': { description: 'Demande enregistrée' } },
    },
  },
}


// Swagger doit déclarer chaque paramètre de chemin pour permettre « Try it out ».
export const liveOpenApiPaths = Object.fromEntries(Object.entries(paths).map(([path, operations]) => [
  path,
  Object.fromEntries(Object.entries(operations).map(([method, operation]) => [method, {
    ...operation,
    parameters: [...path.matchAll(/\{(\w+)\}/g)].map(match => ({
      name: match[1], in: 'path', required: true,
      schema: { type: 'string', ...(match[1] === 'slug' ? {} : { format: 'uuid' }) },
    })),
    responses: {
      ...operation.responses,
      '400': { description: 'Données invalides.' },
      '401': { description: 'Compte ou ticket invalide/expiré.' },
      '403': { description: 'Accès refusé ou admission en attente.' },
      '404': { description: 'Ressource introuvable.' },
      '409': { description: 'État incompatible : live non démarré/terminé ou demande déjà traitée.' },
      '503': { description: 'LiveKit inaccessible ou opération refusée par le serveur vidéo.' },
    },
  }])),
]))
