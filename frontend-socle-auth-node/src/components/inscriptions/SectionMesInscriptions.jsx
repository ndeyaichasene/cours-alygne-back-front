const CATEGORY_LABELS = { dev: 'Développement', data: 'Data', other: 'Autre' };

const COURSE_IMAGES = [
  'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80',
];

function SectionMesInscriptions({
  enrollments,
  loadingEnrollments,
  onVoirCatalogue,
  onSelectionnerCours,
}) {
  return (
    <section>
      <div className="home-hero">
        <div>
          <div className="eyebrow">Votre espace apprenant</div>
          <h1>Mes cours <em>en cours</em></h1>
          <p>Retrouvez vos formations enrôlées et reprenez là où vous vous êtes arrêté.</p>
        </div>
      </div>

      {loadingEnrollments ? (
        <div className="catalog-empty">Chargement de vos inscriptions...</div>
      ) : enrollments.length === 0 ? (
        <div className="catalog-empty">
          Vous n’êtes enrôlé à aucun cours pour le moment.{' '}
          <button type="button" className="text-button" onClick={onVoirCatalogue}>
            Parcourir le catalogue
          </button>
        </div>
      ) : (
        <div className="courses-grid" style={{ marginTop: 24 }}>
          {enrollments.map((item, idx) => (
            <article
              key={item.id}
              className="catalog-card"
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectionnerCours(item.courseId)}
            >
              <img
                className="course-thumb"
                src={item.course?.thumbnail_url || COURSE_IMAGES[idx % COURSE_IMAGES.length]}
                alt={item.course?.title || 'Cours'}
                loading="lazy"
              />
              <div className="catalog-card-body">
                <div className="catalog-card-head">
                  <span className="category-badge">
                    {CATEGORY_LABELS[item.course?.category] || 'Formation'}
                  </span>
                  <span className="enrolled-badge">
                    {item.progress?.completedLessons ?? 0} / {item.progress?.totalLessons ?? 0} leçons
                  </span>
                </div>
                <h2>{item.course?.title}</h2>
                <p>{item.course?.description || ''}</p>
                <div className="art-progress">
                  <span style={{ width: `${item.progress?.percentage ?? 0}%` }} />
                </div>
                <div className="catalog-card-footer">
                  <span className="course-meta">
                    Progression : {item.progress?.percentage ?? 0}%
                  </span>
                  <button
                    type="button"
                    className="primary-button card-cta"
                    onClick={(e) => { e.stopPropagation(); onSelectionnerCours(item.courseId); }}
                  >
                    Continuer
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default SectionMesInscriptions;
