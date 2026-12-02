function ReactionsLive({ reactions }) {
  return (
    <div className="live-reactions-layer" aria-hidden="true">
      {reactions.map((item) => (
        <div
          key={item.id}
          className="live-floating-reaction"
          style={{ left: `${item.position}%` }}
        >
          <span>{item.emoji}</span>
          <small>{item.nom}</small>
        </div>
      ))}
    </div>
  );
}

export default ReactionsLive;