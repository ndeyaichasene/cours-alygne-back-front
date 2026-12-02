import { useEffect, useRef, useState } from 'react';
import { forgotPasswordRequest } from '../../services/api.js';
import { normalizeEmail, validateEmail } from '../../utils/validation.js';
import { ChampEmail } from './ChampsFormulaire.jsx';

function MotDePasseOublie({ emailInitial = '', onFermer }) {
    const dialogRef = useRef(null);

    const [email, setEmail] = useState(emailInitial);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [chargement, setChargement] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => dialog.close();
    }, []);

    async function gererEnvoi(event) {
        event.preventDefault();

        if (chargement) {
            return;
        }

        const erreurEmail = validateEmail(email);
        setError(erreurEmail);

        if (erreurEmail) {
            return;
        }

        setChargement(true);
        setMessage('');

        try {
            const resultat = await forgotPasswordRequest(
                normalizeEmail(email)
            );

            setMessage(resultat?.message ||'Si un compte existe avec cette adresse, un e-mail de réinitialisation a été envoyé.');
        } catch (erreur) {
            setMessage(erreur.message || 'Impossible d’envoyer la demande.');
        } finally {
            setChargement(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            id="recovery-dialog"
            aria-labelledby="recovery-title"
            aria-describedby="recovery-description"
            onCancel={(event) => {
                event.preventDefault();
                onFermer();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onFermer();
                }
            }}
        >
            <button type="button" className="dialog-close" onClick={onFermer} aria-label="Fermer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" />
                </svg>
            </button>

            <h2 id="recovery-title">Mot de passe oublié ?</h2>

            <p id="recovery-description">
                Renseignez votre adresse e-mail pour recevoir
                un lien de réinitialisation.
            </p>

            <form className="auth-form" onSubmit={gererEnvoi} noValidate>
                <ChampEmail
                    id="recovery-email"
                    value={email}
                    error={error}
                    onChange={(event) => {
                        const valeur = event.target.value;
                        setEmail(valeur);

                        if (error) {
                            setError(validateEmail(valeur));
                        }
                    }}
                />

                <button type="submit" className="primary-button" disabled={chargement}>
                    {chargement ? 'Envoi...' : 'Envoyer le lien'}
                </button>

                {message && (
                    <p className="feedback" role="status">
                        {message}
                    </p>
                )}
            </form>
        </dialog>
    );
}

export default MotDePasseOublie;