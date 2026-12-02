function EnTeteCours({
  course,
  session,
  estApprenant,
  emailVerifie,
  enrollment,
  actionLoading,
  statusMsg,
  onInscrire,
  onOuvrirConnexion,
}) {
  return (
    <section className="detail-header">
      <span className="category-badge">{course?.category || 'Formation'}</span>
      <h1>{course?.title}</h1>
      <p>{course?.description || 'Aucune description disponible.'}</p>

      <div className="detail-enrollment-bar">
        {!session ? (
          <button type="button" className="primary-button enroll-cta" onClick={onOuvrirConnexion}>
            Se connecter pour s’enrôler
          </button>
        ) : !estApprenant ? (
          <p className="course-meta">
            Connecté en tant que <strong>{session.user.role}</strong> — l’enrôlement est réservé aux comptes apprenants.
          </p>
        ) : !emailVerifie ? (
          <p className="course-meta">
            Vérifiez votre e-mail depuis l’accueil pour vous enrôler à ce cours.
          </p>
        ) : enrollment ? (
          <div className="detail-progress-wrap">
            <div className="detail-progress-labels">
              <span>Progression</span>
              <strong>
                {enrollment.progress?.completedLessons ?? 0} /{' '}
                {enrollment.progress?.totalLessons ?? 0} leçons (
                {enrollment.progress?.percentage ?? 0}%)
              </strong>
            </div>
            <div className="art-progress">
              <span style={{ width: `${enrollment.progress?.percentage ?? 0}%` }} />
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="primary-button enroll-cta"
            disabled={actionLoading}
            onClick={onInscrire}
          >
            {actionLoading ? 'Enrôlement...' : 'Enrôler (S’inscrire au cours)'}
          </button>
        )}
      </div>

      {statusMsg && <p className="verify-status">{statusMsg}</p>}
    </section>
  );
}

export default EnTeteCours;
