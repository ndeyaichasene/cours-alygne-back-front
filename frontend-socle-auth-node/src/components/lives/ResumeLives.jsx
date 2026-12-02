import IconeLive from './IconeLive.jsx';

export default function ResumeLives({ lives, loading }) {
  const prochaine = lives
    .filter((live) => live.status === 'scheduled')
    .sort(
      (a, b) =>
        (Date.parse(a.scheduled_at) || Infinity) -
        (Date.parse(b.scheduled_at) || Infinity)
    )[0];

  const resume = [
    {
      icone: 'calendrier',
      nombre: lives.filter((live) => live.status === 'scheduled').length,
      label: 'Séances à venir',
    },
    {
      icone: 'video',
      nombre: lives.filter((live) => live.status === 'live').length,
      label: 'En direct maintenant',
    },
    {
      icone: 'personnes',
      nombre: prochaine?.max_participants ?? '—',
      label: 'Places · prochain direct',
      detail: prochaine?.title || 'Aucune séance à venir',
    },
  ];

  return (
    <section className="live-summary" aria-label="Résumé des séances">
      {resume.map(({ icone, nombre, label, detail }) => (
        <article className="live-summary-item" key={label}>
          <span
            className={`live-summary-icon ${
              icone === 'video' ? 'is-video' : ''
            }`}
          >
            <IconeLive nom={icone} />
          </span>

          <div>
            <strong>{loading ? '—' : nombre}</strong>
            <span>{label}</span>
            {detail && <small>{detail}</small>}
          </div>
        </article>
      ))}
    </section>
  );
}