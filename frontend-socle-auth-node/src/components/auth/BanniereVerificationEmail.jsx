function BanniereVerificationEmail({
  verifyToken,
  setVerifyToken,
  verifyMessage,
  verifyLoading,
  onRenvoyer,
  onConfirmer,
}) {
  return (
    <section className="glass-banner" aria-live="polite">
      <div>
        <strong>Vérification d’adresse e-mail requise</strong>
        <p>
          Vous pouvez consulter le catalogue, mais vous devez vérifier votre
          e-mail pour vous inscrire aux cours et enregistrer votre progression.
        </p>
      </div>
      <div className="verify-actions">
        <button
          type="button"
          className="glass-button"
          disabled={verifyLoading}
          onClick={onRenvoyer}
        >
          Renvoyer l’e-mail
        </button>
        <form className="verify-token-form" onSubmit={onConfirmer}>
          <input
            type="text"
            placeholder="Jeton de vérification"
            value={verifyToken}
            onChange={(e) => setVerifyToken(e.target.value)}
          />
          <button type="submit" className="primary-button" disabled={verifyLoading}>
            Valider
          </button>
        </form>
      </div>
      {verifyMessage && <p className="verify-status">{verifyMessage}</p>}
    </section>
  );
}

export default BanniereVerificationEmail;
