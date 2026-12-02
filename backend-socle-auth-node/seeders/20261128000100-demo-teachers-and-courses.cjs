'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    const now = new Date()
    const passwordHash = await bcrypt.hash('Password123!', 12)

    const teacher2Id = randomUUID()
    const teacher3Id = randomUUID()

    await queryInterface.bulkInsert('users', [
      {
        id: teacher2Id,
        name: 'Professeur Clara Martin',
        email: 'teacher2@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: teacher3Id,
        name: 'Professeur Karim Benali',
        email: 'teacher3@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
    ])

    const [existingTeachers] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE email = 'teacher@cours-alygne.test' LIMIT 1"
    )
    const teacher1Id = existingTeachers.length > 0 ? existingTeachers[0].id : teacher2Id

    const coursesData = [
      {
        title: 'React Moderne & Hooks',
        description: 'Maîtrisez les hooks essentiels (useState, useEffect, useMemo) et la création de composants réutilisables.',
        teacher_id: teacher1Id,
        modules: [
          {
            title: 'Fondamentaux des Hooks',
            description: 'Comprendre le cycle de vie fonctionnel et la gestion d’état.',
            lessons: [
              { title: 'Introduction à useState', content: 'Apprenez à déclarer et mettre à jour un état local dans un composant fonctionnel React.' },
              { title: 'Effets de bord avec useEffect', content: 'Gérez les appels API, abonnements et nettoyages avec useEffect.' },
              { title: 'Bonnes pratiques des dépendances', content: 'Évitez les boucles infinies et optimisez vos tableaux de dépendances.' },
            ],
          },
          {
            title: 'Hooks Avancés & Performance',
            description: 'Optimiser le rendu et partager la logique.',
            lessons: [
              { title: 'Mémorisation avec useMemo et useCallback', content: 'Réduisez les recalculs coûteux et les re-rendus inutiles.' },
              { title: 'Créer des Custom Hooks', content: 'Extrayez la logique métier réutilisable dans vos propres hooks.' },
              { title: 'Gestion de contexte avec useContext', content: 'Partagez des données globales sans prop drilling.' },
            ],
          },
        ],
      },
      {
        title: 'Architecture Frontend Modulaire',
        description: 'Apprenez à découper vos interfaces en petits composants clairs, maintenables et testables.',
        teacher_id: teacher1Id,
        modules: [
          {
            title: 'Principes de Découpage',
            description: 'Structurer un projet React proprement.',
            lessons: [
              { title: 'Responsabilité unique par composant', content: 'Pourquoi limiter la taille des composants améliore la lisibilité.' },
              { title: 'Séparation logique / présentation', content: 'Distinguer les composants conteneurs des composants purement visuels.' },
              { title: 'Organisation des dossiers', content: 'Structurer components, services, hooks et utils efficacement.' },
            ],
          },
          {
            title: 'Communication & État',
            description: 'Faire circuler les données proprement.',
            lessons: [
              { title: 'Props et composition', content: 'Utiliser children et la composition pour des composants flexibles.' },
              { title: 'Remonter l’état (Lifting State Up)', content: 'Synchroniser plusieurs composants frères via un parent commun.' },
              { title: 'Gestion des erreurs UI', content: 'Afficher des retours clairs et des états de chargement.' },
            ],
          },
        ],
      },
      {
        title: 'Node.js & API REST Express',
        description: 'Construisez des API REST robustes, structurées et sécurisées avec Node.js et Express.',
        teacher_id: teacher2Id,
        modules: [
          {
            title: 'Bases d’Express',
            description: 'Routes, contrôleurs et middlewares.',
            lessons: [
              { title: 'Initialiser un serveur Express', content: 'Configuration du serveur, CORS et parsing JSON.' },
              { title: 'Middlewares et gestion des erreurs', content: 'Centraliser la gestion des erreurs HTTP et la journalisation.' },
              { title: 'Validation des entrées avec Zod', content: 'Valider les corps de requête avant le traitement métier.' },
            ],
          },
          {
            title: 'Persistance avec Sequelize',
            description: 'Modèles, migrations et relations.',
            lessons: [
              { title: 'Définir des modèles Sequelize', content: 'Mapper vos tables SQL avec des modèles TypeScript.' },
              { title: 'Relations 1-N et N-N', content: 'Configurer hasMany, belongsTo et les clés étrangères.' },
              { title: 'Migrations et Seeders', content: 'Versionner le schéma de base de données et peupler des données.' },
            ],
          },
        ],
      },
      {
        title: 'Sécurité Web & Authentification JWT',
        description: 'Protégez vos applications : hachage de mots de passe, JWT, refresh tokens et contrôle d’accès.',
        teacher_id: teacher2Id,
        modules: [
          {
            title: 'Authentification Moderne',
            description: 'Tokens d’accès et de rafraîchissement.',
            lessons: [
              { title: 'Hachage sécurisé avec bcrypt', content: 'Pourquoi ne jamais stocker de mots de passe en clair.' },
              { title: 'Access Token vs Refresh Token', content: 'Comprendre la rotation des tokens et la révocation.' },
              { title: 'Protection des routes par rôle', content: 'Implémenter des middlewares RBAC (admin, teacher, learner).' },
            ],
          },
          {
            title: 'Bonnes Pratiques OWASP',
            description: 'Prévenir les failles courantes.',
            lessons: [
              { title: 'Protection contre les injections SQL', content: 'Utiliser des requêtes paramétrées et un ORM.' },
              { title: 'Rate Limiting et Helmet', content: 'Limiter les attaques par force brute et sécuriser les en-têtes HTTP.' },
              { title: 'Validation et assainissement', content: 'Ne jamais faire confiance aux données provenant du client.' },
            ],
          },
        ],
      },
      {
        title: 'TypeScript Pratique',
        description: 'Écrivez du JavaScript fiable grâce au typage statique, aux interfaces et aux génériques.',
        teacher_id: teacher3Id,
        modules: [
          {
            title: 'Types Fondamentaux',
            description: 'Maîtriser les bases du système de types.',
            lessons: [
              { title: 'Types primitifs, unions et littéraux', content: 'Décrire précisément les valeurs acceptées par vos variables.' },
              { title: 'Interfaces vs Types', content: 'Quand utiliser interface ou type dans vos projets.' },
              { title: 'Typage des fonctions et promesses', content: 'Typer les paramètres, retours et fonctions asynchrones.' },
            ],
          },
          {
            title: 'TypeScript Avancé',
            description: 'Génériques et types utilitaires.',
            lessons: [
              { title: 'Introduction aux génériques', content: 'Créer des fonctions et composants réutilisables et typés.' },
              { title: 'Utility Types (Partial, Pick, Omit)', content: 'Transformer des types existants sans duplication.' },
              { title: 'Type Narrowing', content: 'Affiner les types avec typeof, instanceof et les gardes personnalisées.' },
            ],
          },
        ],
      },
      {
        title: 'SQL & Modélisation Relationnelle',
        description: 'Concevez des bases de données efficaces, normalisées et optimisées avec MySQL.',
        teacher_id: teacher3Id,
        modules: [
          {
            title: 'Conception de Schéma',
            description: 'Tables, clés primaires et étrangères.',
            lessons: [
              { title: 'Formes normales (1NF, 2NF, 3NF)', content: 'Éviter la redondance et garantir l’intégrité des données.' },
              { title: 'Clés primaires UUID vs Auto-Increment', content: 'Avantages et inconvénients selon votre architecture.' },
              { title: 'Contraintes d’intégrité référentielle', content: 'Configurer ON DELETE CASCADE et RESTRICT.' },
            ],
          },
          {
            title: 'Requêtes & Optimisation',
            description: 'Jointures et indexation.',
            lessons: [
              { title: 'INNER JOIN et LEFT JOIN', content: 'Combiner efficacement plusieurs tables.' },
              { title: 'Agrégations (GROUP BY, HAVING)', content: 'Calculer des statistiques directement en SQL.' },
              { title: 'Index et performance', content: 'Accélérer les recherches fréquentes avec des index ciblés.' },
            ],
          },
        ],
      },
    ]

    const coursesRows = []
    const modulesRows = []
    const lessonsRows = []

    for (const course of coursesData) {
      const courseId = randomUUID()
      coursesRows.push({
        id: courseId,
        title: course.title,
        description: course.description,
        teacher_id: course.teacher_id,
        status: 'PUBLIE',
        created_at: now,
        updated_at: now,
      })

      course.modules.forEach((mod, modIndex) => {
        const moduleId = randomUUID()
        modulesRows.push({
          id: moduleId,
          title: mod.title,
          description: mod.description,
          position: modIndex + 1,
          course_id: courseId,
          created_at: now,
          updated_at: now,
        })

        mod.lessons.forEach((lesson, lessonIndex) => {
          lessonsRows.push({
            id: randomUUID(),
            title: lesson.title,
            content: lesson.content,
            position: lessonIndex + 1,
            module_id: moduleId,
            created_at: now,
            updated_at: now,
          })
        })
      })
    }

    await queryInterface.bulkInsert('courses', coursesRows)
    await queryInterface.bulkInsert('modules', modulesRows)
    await queryInterface.bulkInsert('lessons', lessonsRows)
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: ['teacher2@cours-alygne.test', 'teacher3@cours-alygne.test'],
    })
  },
}
