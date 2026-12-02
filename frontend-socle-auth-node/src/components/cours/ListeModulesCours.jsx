import { useState } from 'react';

function ListeModulesCours({
  modulesWithLessons,
  completedSet,
  enrollment,
  session,
  estApprenant,
  onBasculerLecon,
  onInscrire,
  onOuvrirConnexion,
}) {
  const [openLessonId, setOpenLessonId] = useState(null);

  if (modulesWithLessons.length === 0) {
    return (
      <section className="modules-list">
        <div className="catalog-empty">Ce cours ne contient pas encore de modules.</div>
      </section>
    );
  }

  return (
    <section className="modules-list">
      {modulesWithLessons.map((mod) => {
        const isFreePreview = mod.isPreview;
        const canViewLessons = mod.locked === false;

        return (
          <article key={mod.id} className="module-card">
            <header className="module-card-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="module-step">Module {mod.position}</span>
                {isFreePreview && !enrollment && (
                  <span className="preview-badge">Aperçu gratuit</span>
                )}
              </div>
              <h2>{mod.title}</h2>
              {mod.description && <p>{mod.description}</p>}
            </header>

            {!canViewLessons ? (
              <div className="locked-notice">
                <span>Connectez-vous et enrôlez-vous pour débloquer les {mod.lessonCount ?? 0} leçons de ce module.</span>
                {(!session || (estApprenant && session.user.email_verified)) && <button
                  type="button"
                  className="primary-button"
                  style={{ width: 'auto', minHeight: 38, padding: '0 16px' }}
                  onClick={session ? onInscrire : onOuvrirConnexion}
                >
                  {session ? 'Enrôler' : 'Se connecter'}
                </button>}
                {session && !session.user.email_verified && <p>Vérifiez votre adresse e-mail depuis le catalogue.</p>}
                {session && !estApprenant && <p>Le contenu complet est accessible aux apprenants inscrits et aux responsables du cours.</p>}
              </div>
            ) : (
              <ul className="lessons-list">
                {mod.lessons.length === 0 ? (
                  <li className="lesson-empty">Aucune leçon dans ce module.</li>
                ) : (
                  mod.lessons.map((lesson) => {
                    const done = completedSet.has(lesson.id);
                    const isOpen = openLessonId === lesson.id;
                    return (
                      <li
                        key={lesson.id}
                        className={`lesson-item ${done ? 'is-done' : ''}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setOpenLessonId(isOpen ? null : lesson.id)}
                      >
                        <div className="lesson-item-top">
                          <h3>
                            {isOpen ? '▾' : '▸'} {lesson.position}. {lesson.title}
                          </h3>
                          {enrollment && estApprenant && (
                            <button
                              type="button"
                              className={`glass-button lesson-toggle ${done ? 'is-completed' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onBasculerLecon(lesson.id, done);
                              }}
                            >
                              {done ? '✓ Terminée' : 'Marquer terminée'}
                            </button>
                          )}
                        </div>
                        {isOpen && (
                          <div style={{ marginTop: 10 }}>
                            {lesson.video_url && (
                              lesson.video_url.includes('youtube.com/embed') ? (
                                <iframe
                                  src={lesson.video_url}
                                  title={lesson.title}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  style={{ width: '100%', height: 380, border: 'none', borderRadius: 8, marginBottom: 10 }}
                                />
                              ) : (
                                <video
                                  controls
                                  playsInline
                                  preload="metadata"
                                  src={lesson.video_url}
                                  style={{ width: '100%', maxHeight: 380, borderRadius: 8, marginBottom: 10, background: '#000' }}
                                />
                              )
                            )}
                            <p>{lesson.content || 'Aucun contenu détaillé pour cette leçon.'}</p>
                          </div>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            )}
          </article>
        );
      })}
    </section>
  );
}

export default ListeModulesCours;
