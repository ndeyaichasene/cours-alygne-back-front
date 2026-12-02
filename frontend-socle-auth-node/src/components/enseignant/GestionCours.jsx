import { useRef, useState } from 'react';
import BoutonIcone from '../commun/BoutonIcone.jsx';
import '../commun/GestionCours.css';
import {
  createLessonRequest,
  createModuleRequest,
  getCourseModules,
  updateCourseRequest,
} from '../../services/api.js';

function GestionCours({ course, session, onSessionMiseAJour, onCourseUpdated, disabled = false }) {
  const dialogRef = useRef(null);
  const [mode, setMode] = useState('modifier');
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    title: '', description: '', category: 'dev',
    moduleId: '', content: '', position: 1, video_url: '',
  });

  const peutGerer = Boolean(
    session?.user?.email_verified &&
    (session?.user?.role === 'admin' ||
      (session?.user?.role === 'teacher' && session.user.id === course.teacherId))
  );

  function changer(champ, valeur) {
    setForm(prev => ({ ...prev, [champ]: valeur }));
  }

  async function ouvrir(nouveauMode) {
    setMode(nouveauMode);
    setMessage('');
    setModules([]);
    setForm({
      title: nouveauMode === 'modifier' ? course.title : '',
      description: nouveauMode === 'modifier' ? course.description || '' : '',
      category: course.category || 'other',
      moduleId: '', content: '', position: 1, video_url: '',
    });
    dialogRef.current.showModal();
    if (nouveauMode === 'modifier') return;

    setLoading(true);
    try {
      const first = await getCourseModules(course.id, 1, 100, onSessionMiseAJour);
      const liste = [...(first.data || [])];
      for (let page = 2; page <= (first.meta?.total_pages || 1); page++) {
        const result = await getCourseModules(course.id, page, 100, onSessionMiseAJour);
        liste.push(...(result.data || []));
      }
      setModules(liste);
      setForm(prev => ({
        ...prev,
        moduleId: liste[0]?.id || '',
        position: nouveauMode === 'module'
          ? Math.max(0, ...liste.map(item => item.position)) + 1
          : 1,
      }));
    } catch (error) {
      setMessage(error.message || 'Impossible de charger les modules.');
    } finally {
      setLoading(false);
    }
  }

  async function enregistrer(event) {
    event.preventDefault();
    if (saving || loading) return;
    setSaving(true);
    setMessage('');
    try {
      if (mode === 'modifier') {
        const updated = await updateCourseRequest(course.id, {
          title: form.title.trim(),
          description: form.description.trim() || null,
          category: form.category,
        }, onSessionMiseAJour);
        onCourseUpdated(updated);
      } else if (mode === 'module') {
        await createModuleRequest(course.id, {
          title: form.title.trim(),
          description: form.description.trim() || null,
          position: Number(form.position),
        }, onSessionMiseAJour);
      } else {
        await createLessonRequest(form.moduleId, {
          title: form.title.trim(),
          content: form.content.trim(),
          position: Number(form.position),
          video_url: form.video_url.trim() || null,
        }, onSessionMiseAJour);
      }
      setMessage(mode === 'modifier' ? 'Cours modifié.' : mode === 'module' ? 'Module ajouté.' : 'Leçon ajoutée.');
    } catch (error) {
      setMessage(error.message || 'Impossible d’enregistrer.');
    } finally {
      setSaving(false);
    }
  }

  if (!peutGerer || course.status === 'ARCHIVE') return null;
  const titres = { modifier: 'Modifier le cours', module: 'Ajouter un module', lecon: 'Ajouter une leçon' };

  return (
    <>
      <BoutonIcone icone="modifier" label="Modifier le cours" disabled={disabled} onClick={() => ouvrir('modifier')} />
      <BoutonIcone icone="module" label="Ajouter un module" disabled={disabled} onClick={() => ouvrir('module')} />
      <BoutonIcone icone="lecon" label="Ajouter une leçon" disabled={disabled} onClick={() => ouvrir('lecon')} />

      <dialog ref={dialogRef} className="dialogue-gestion-cours" aria-label={titres[mode]} onCancel={event => { if (saving || loading) event.preventDefault(); }}>
        <form onSubmit={enregistrer}>
          <div className="gestion-fenetre-entete">
            <h2>{titres[mode]}</h2>
            <BoutonIcone icone="fermer" label="Fermer la fenêtre" disabled={saving || loading} onClick={() => dialogRef.current.close()} />
          </div>
          <p>{course.title}</p>
          {loading ? <p role="status">Chargement des modules…</p> : (
            <>
              {mode === 'lecon' && <div className="field">
                <label htmlFor={`module-${course.id}`}>Module</label>
                <select id={`module-${course.id}`} value={form.moduleId} onChange={event => changer('moduleId', event.target.value)} disabled={saving} required>
                  <option value="">Choisir un module</option>
                  {modules.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
                {modules.length === 0 && <p>Ajoutez d’abord un module à ce cours.</p>}
              </div>}

              <div className="field">
                <label htmlFor={`title-${course.id}`}>Titre</label>
                <input id={`title-${course.id}`} value={form.title} onChange={event => changer('title', event.target.value)} minLength={5} maxLength={200} disabled={saving} required />
              </div>

              {mode !== 'lecon' && <div className="field">
                <label htmlFor={`description-${course.id}`}>Description</label>
                <textarea id={`description-${course.id}`} value={form.description} onChange={event => changer('description', event.target.value)} minLength={10} rows={3} disabled={saving} />
              </div>}

              {mode === 'modifier' ? <div className="field">
                <label htmlFor={`category-${course.id}`}>Catégorie</label>
                <select id={`category-${course.id}`} value={form.category} onChange={event => changer('category', event.target.value)} disabled={saving}>
                  <option value="dev">Développement</option><option value="data">Data</option><option value="other">Autre</option>
                </select>
              </div> : <div className="field">
                <label htmlFor={`position-${course.id}`}>Position</label>
                <input id={`position-${course.id}`} type="number" min={1} step={1} value={form.position} onChange={event => changer('position', event.target.value)} disabled={saving} required />
              </div>}

              {mode === 'lecon' && <>
                <div className="field">
                  <label htmlFor={`content-${course.id}`}>Contenu de la leçon</label>
                  <textarea id={`content-${course.id}`} value={form.content} onChange={event => changer('content', event.target.value)} rows={5} minLength={10} disabled={saving} required />
                </div>
                <div className="field">
                  <label htmlFor={`video-${course.id}`}>Lien vidéo (facultatif)</label>
                  <input id={`video-${course.id}`} type="url" placeholder="https://…" value={form.video_url} onChange={event => changer('video_url', event.target.value)} maxLength={500} disabled={saving} />
                </div>
              </>}
            </>
          )}
          {message && <p className="status-msg" role="status">{message}</p>}
          <div className="gestion-fenetre-actions">
            <button type="button" className="g-btn" onClick={() => dialogRef.current.close()} disabled={saving || loading}>Annuler</button>
            <button type="submit" className="g-btn principal" disabled={saving || loading || (mode === 'lecon' && !form.moduleId)}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default GestionCours;
