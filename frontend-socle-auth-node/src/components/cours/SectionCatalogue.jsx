const CATEGORY_LABELS = { dev: 'Développement', data: 'Data', other: 'Autre' };

const COURSE_IMAGES = [
  'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=800&q=80',
];

const FILTERS = [
  { value: '', label: 'Tous' },
  { value: 'dev', label: 'Développement' },
  { value: 'data', label: 'Data' },
  { value: 'other', label: 'Autre' },
];

function SectionCatalogue({
  session,
  courses,
  meta,
  setMeta,
  searchInput,
  setSearchInput,
  searchQuery,
  categorie,
  loading,
  erreur,
  enrollmentByCourseId,
  onRechercher,
  onChoisirCategorie,
  onClicCours,
}) {
  return (
    <>
      <section className="home-hero">
        <div>
          <div className="eyebrow">Catalogue public</div>
          <h1>Explorez tous nos <em>cours publiés</em></h1>
          <p>
            {session
              ? session.user.role === 'learner'
                ? `Bienvenue ${session.user.name}. Cliquez sur un cours pour voir ses modules ou vous enrôler.`
                : `Bienvenue ${session.user.name}. Cliquez sur un cours pour consulter son programme.`
              : 'Parcourez librement les formations. Cliquez sur un cours pour voir le programme et profiter du 1er module en aperçu gratuit.'}
          </p>
        </div>

        <form className="catalog-search" onSubmit={onRechercher}>
          <input
            type="search"
            placeholder="Rechercher un cours (ex: React, Node, SQL...)"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="primary-button">Rechercher</button>
        </form>
      </section>

      <div className="category-filters" role="group" aria-label="Filtrer par catégorie">
        {FILTERS.map((item) => (
          <button
            key={item.value || 'all'}
            type="button"
            className={`filter-chip ${categorie === item.value && !searchQuery ? 'is-active' : ''}`}
            onClick={() => onChoisirCategorie(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {erreur && <p className="glass-alert" role="alert">{erreur}</p>}

     <section
  className="catalog-results"
  aria-label="Résultats du catalogue"
  aria-busy={loading}
>
  {loading && courses.length > 0 && (
    <p className="catalog-refresh" role="status">
      Mise à jour des cours…
    </p>
  )}

  {courses.length === 0 ? (
    <div className="catalog-empty" role="status">
      {loading
        ? 'Chargement des cours publiés…'
        : 'Aucun cours publié ne correspond à votre recherche.'}
    </div>
  ) : (
    <div className="courses-grid">
      {courses.map((course, idx) => {
        const enrollment = enrollmentByCourseId.get(course.id);
        const imgSrc =
          course.thumbnail_url ||
          COURSE_IMAGES[idx % COURSE_IMAGES.length];

        return (
          <article
            key={course.id}
            className="catalog-card"
            onClick={() => {
              if (!loading) onClicCours(course.id);
            }}
            style={{ cursor: loading ? 'wait' : 'pointer' }}
          >
            <img
              className="course-thumb"
              src={imgSrc}
              alt={course.title}
              loading="lazy"
            />

            <div className="catalog-card-body">
              <div className="catalog-card-head">
                <span className="category-badge">
                  {CATEGORY_LABELS[course.category] ||
                    course.category ||
                    'Formation'}
                </span>

                {enrollment && (
                  <span className="enrolled-badge">
                    Enrôlé · {enrollment.progress?.percentage ?? 0}%
                  </span>
                )}
              </div>

              <h2>{course.title}</h2>

              <p>
                {course.description ||
                  'Aucune description renseignée pour ce cours.'}
              </p>

              <div className="catalog-card-footer">
                <span className="course-meta">
                  Publié le{' '}
                  {new Date(course.created_at).toLocaleDateString('fr-FR')}
                </span>

                <button
                  type="button"
                  className="primary-button card-cta"
                  disabled={loading}
                  onClick={(event) => {
                    event.stopPropagation();
                    onClicCours(course.id);
                  }}
                >
                  {enrollment
                    ? 'Continuer'
                    : !session
                      ? 'Aperçu & Enrôler'
                      : 'Enrôler'}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  )}

  {meta.total_pages > 1 && (
    <nav className="pagination-bar" aria-label="Pagination du catalogue">
      <button
        type="button"
        className="glass-button"
        disabled={loading || meta.page <= 1}
        onClick={() =>
          setMeta((prev) => ({ ...prev, page: prev.page - 1 }))
        }
        aria-label="Page précédente"
      >
        ←
      </button>

      <span>
        Page {meta.page} / {meta.total_pages} ({meta.total} cours)
      </span>

      <button
        type="button"
        className="glass-button"
        disabled={loading || meta.page >= meta.total_pages}
        onClick={() =>
          setMeta((prev) => ({ ...prev, page: prev.page + 1 }))
        }
        aria-label="Page suivante"
      >
        →
      </button>
    </nav>
  )}
</section>

    </>
  );
}

export default SectionCatalogue;
