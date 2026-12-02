import { useRef, useState } from 'react';
import BoutonIcone from '../commun/BoutonIcone.jsx';
import InscriptionApprenant from './InscriptionApprenant.jsx';
import '../commun/GestionCours.css';

function FenetreInscription({ course, apprenant, onSessionMiseAJour, disabled = false }) {
  const dialogRef = useRef(null);
  const [ouverte, setOuverte] = useState(false);
  const [enCours, setEnCours] = useState(false);

  function ouvrir() {
    setOuverte(true);
    dialogRef.current.showModal();
  }

  function fermer() {
    if (enCours) return;
    dialogRef.current.close();
    setOuverte(false);
  }

  return (
    <>
      <BoutonIcone icone="inscrire" label={apprenant ? `Inscrire ${apprenant.name} à un cours` : 'Inscrire un apprenant'} disabled={disabled} onClick={ouvrir} />
      <dialog ref={dialogRef} className="dialogue-gestion-cours" aria-label="Inscrire un apprenant" onCancel={event => { event.preventDefault(); fermer(); }}>
        <div className="gestion-fenetre-entete">
          <h2>Inscrire un apprenant</h2>
          <BoutonIcone icone="fermer" label="Fermer l’inscription" disabled={enCours} onClick={fermer} />
        </div>
        {ouverte && <InscriptionApprenant course={course} apprenant={apprenant} onSessionMiseAJour={onSessionMiseAJour} onFermer={fermer} onEnCoursChange={setEnCours} afficherTitre={false} />}
      </dialog>
    </>
  );
}

export default FenetreInscription;
