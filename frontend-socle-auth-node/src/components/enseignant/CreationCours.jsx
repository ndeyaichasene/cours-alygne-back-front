import { useRef, useState } from 'react';
import { createCourseRequest } from '../../services/api.js';
import BoutonIcone from '../commun/BoutonIcone.jsx';
import '../commun/GestionCours.css';

function CreationCours({ onCreation, onSessionMiseAJour }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('dev');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function ouvrir() {
    setTitle('');
    setDescription('');
    setCategory('dev');
    setMessage('');
    dialogRef.current.showModal();
    titleRef.current.focus();
  }

  async function creer(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage('');

    try {
      const course = await createCourseRequest({
        title: title.trim(),
        description: description.trim() || null,
        category,
      }, onSessionMiseAJour);
      onCreation(course);
      dialogRef.current.close();
    } catch (error) {
      setMessage(error.message || 'Impossible de créer le cours.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <BoutonIcone icone="ajouter" label="Créer un cours" className="gestion-bouton-ajouter" onClick={ouvrir} />
      <dialog ref={dialogRef} className="dialogue-gestion-cours" aria-labelledby="creation-cours-titre" onCancel={event => { if (saving) event.preventDefault(); }}>
        <form onSubmit={creer}>
          <div className="gestion-fenetre-entete">
            <h2 id="creation-cours-titre">Créer un cours</h2>
            <BoutonIcone icone="fermer" label="Fermer la création du cours" disabled={saving} onClick={() => dialogRef.current.close()} />
          </div>
          <div className="field">
            <label htmlFor="nouveau-cours-titre">Titre</label>
            <input ref={titleRef} id="nouveau-cours-titre" placeholder="Ex. : Les bases de JavaScript" value={title} onChange={event => setTitle(event.target.value)} required minLength={5} maxLength={200} disabled={saving} />
          </div>
          <div className="field">
            <label htmlFor="nouveau-cours-categorie">Catégorie</label>
            <select id="nouveau-cours-categorie" value={category} onChange={event => setCategory(event.target.value)} disabled={saving}>
              <option value="dev">Développement</option>
              <option value="data">Data</option>
              <option value="other">Autre</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="nouveau-cours-description">Description</label>
            <textarea id="nouveau-cours-description" placeholder="Présentez le contenu et les objectifs du cours…" value={description} onChange={event => setDescription(event.target.value)} rows={4} minLength={10} disabled={saving} />
          </div>
          {message && <p className="gestion-feedback erreur" role="alert">{message}</p>}
          <div className="gestion-fenetre-actions">
            <button type="button" className="g-btn" disabled={saving} onClick={() => dialogRef.current.close()}>Annuler</button>
            <button type="submit" className="g-btn principal" disabled={saving}>{saving ? 'Création…' : 'Créer le cours'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default CreationCours;
