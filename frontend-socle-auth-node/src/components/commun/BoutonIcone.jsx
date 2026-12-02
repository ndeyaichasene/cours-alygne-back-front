const dessins = {
  ajouter: <path d="M12 5v14M5 12h14" />,
  voir: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  modifier: <><path d="m16 3 5 5M4 20l4-1L21 6a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /><path d="M12 20h9" /></>,
  supprimer: <><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" /></>,
  module: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><path d="M17.5 14v7M14 17.5h7" /></>,
  lecon: <><path d="M13 3H5v18h14V9l-6-6ZM13 3v6h6M8 13h6M11 10v6" /></>,
  inscrire: <><circle cx="9" cy="7" r="4" /><path d="M2 21v-2a7 7 0 0 1 13-3M19 12v8M15 16h8" /></>,
  publier: <><path d="M12 16V3M7 8l5-5 5 5M4 14v7h16v-7" /></>,
  fermer: <path d="m6 6 12 12M18 6 6 18" />,
  rechercher: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
  role: <><path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6l8-3Z" /><path d="m8 12 3 3 5-6" /></>,
  actif: <><path d="M12 2v10M6 5a9 9 0 1 0 12 0" /></>,
  sessions: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4m-3-12 6 6m0-6-6 6" /></>,
};

function BoutonIcone({ icone, label, className = '', ...props }) {
  return (
    <button {...props} type="button" className={`gestion-bouton-icone ${className}`} aria-label={label} title={label}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {dessins[icone]}
      </svg>
    </button>
  );
}

export default BoutonIcone;
