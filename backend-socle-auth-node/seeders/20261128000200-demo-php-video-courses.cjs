'use strict'

const { randomUUID } = require('node:crypto')

const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
]

module.exports = {
  async up(queryInterface) {
    const now = new Date()
    const [teachers] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE role = 'teacher' LIMIT 2"
    )
    if (teachers.length === 0) return

    const teacher1 = teachers[0].id
    const teacher2 = teachers[1] ? teachers[1].id : teacher1

    const coursesData = [
      {
        title: 'PHP 8 Moderne & POO',
        description: 'Maîtrisez PHP 8, le typage strict, les classes, interfaces, namespaces et Composer en vidéo.',
        teacher_id: teacher1,
        modules: [
          {
            title: 'Bases de PHP 8 & Typage',
            description: 'Nouveautés de PHP 8 et syntaxe moderne.',
            lessons: [
              { title: 'Typage strict et Union Types', content: 'Découvrez comment sécuriser vos fonctions PHP 8 avec les types stricts et les unions.', video_url: SAMPLE_VIDEOS[0] },
              { title: 'Match expression et Nullsafe', content: 'Remplacez les switch verbeux par match et évitez les erreurs null avec ?->.', video_url: SAMPLE_VIDEOS[1] },
              { title: 'Attributes et Named Arguments', content: 'Utilisez les arguments nommés et les attributs natifs de PHP 8.', video_url: SAMPLE_VIDEOS[2] },
            ],
          },
          {
            title: 'Programmation Orientée Objet',
            description: 'Classes, héritage, interfaces et Composer.',
            lessons: [
              { title: 'Classes, Constructeur & Promotion de propriétés', content: 'Écrivez des classes concises grâce à la constructor property promotion.', video_url: SAMPLE_VIDEOS[0] },
              { title: 'Interfaces, Traits et Abstraction', content: 'Structurez votre code métier avec des contrats clairs.', video_url: SAMPLE_VIDEOS[1] },
              { title: 'Autoloading PSR-4 avec Composer', content: 'Organisez vos namespaces et gérez vos dépendances avec Composer.', video_url: SAMPLE_VIDEOS[2] },
            ],
          },
        ],
      },
      {
        title: 'PHP & API REST avec Symfony / PDO',
        description: 'Concevez des API REST performantes en PHP avec PDO, validation, authentification et bonnes pratiques.',
        teacher_id: teacher2,
        modules: [
          {
            title: 'Accès aux données avec PDO',
            description: 'Requêtes préparées et sécurité SQL.',
            lessons: [
              { title: 'Connexion sécurisée avec PDO', content: 'Configurez PDO avec gestion des exceptions et encodage UTF-8.', video_url: SAMPLE_VIDEOS[1] },
              { title: 'Requêtes préparées anti-injection SQL', content: 'Protégez votre base de données avec bindValue et execute.', video_url: SAMPLE_VIDEOS[2] },
              { title: 'Transactions et gestion d’erreurs', content: 'Garantissez la cohérence des données avec beginTransaction et commit.', video_url: SAMPLE_VIDEOS[0] },
            ],
          },
          {
            title: 'Architecture API REST en PHP',
            description: 'Routage, JSON et réponses HTTP.',
            lessons: [
              { title: 'Routage et Contrôleurs', content: 'Structurez vos points d’entrée GET, POST, PUT et DELETE proprement.', video_url: SAMPLE_VIDEOS[1] },
              { title: 'Sérialisation JSON et codes HTTP', content: 'Retournez des réponses JSON normalisées avec les bons statuts HTTP.', video_url: SAMPLE_VIDEOS[2] },
              { title: 'Authentification par Token Bearer', content: 'Protégez vos endpoints PHP avec des jetons d’accès.', video_url: SAMPLE_VIDEOS[0] },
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
            video_url: lesson.video_url,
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
    await queryInterface.bulkDelete('courses', {
      title: ['PHP 8 Moderne & POO', 'PHP & API REST avec Symfony / PDO'],
    })
  },
}
