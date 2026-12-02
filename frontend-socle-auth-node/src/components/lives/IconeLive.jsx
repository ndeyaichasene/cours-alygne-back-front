const dessins = {
  accueil: (
    <>
      <path d="m3 10 9-7 9 7v10H3Z" />
      <path d="M9 20v-7h6v7" />
    </>
  ),
  retour: <path d="m14 6-6 6 6 6" />,
  modifier: (
    <>
      <path d="m15 4 5 5-10 10-6 1 1-6L15 4Z" />
      <path d="m12 7 5 5" />
    </>
  ),
  voir: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  horloge: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  micro: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
    </>
  ),
  muet: (
    <>
      <path d="m3 3 18 18M9 9v3a3 3 0 0 0 5 2M9 4a3 3 0 0 1 6 0v5M5 10v2a7 7 0 0 0 12 5M19 10v2M12 19v3M8 22h8" />
    </>
  ),
  cameraCoupee: (
    <>
      <path d="m3 3 18 18M8 6h5a2 2 0 0 1 2 2v4l6-4v9l-4-3M15 17v1H3V6h1" />
    </>
  ),
  ecran: (
    <>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4m-4-11 4-4 4 4M12 6v8" />
    </>
  ),
  messages: <path d="M21 11a9 9 0 0 1-9 9H4l-3 2 2-6a9 9 0 1 1 18-5Z" />,
  envoyer: <path d="m3 3 19 9-19 9 4-9-4-9Zm4 9h15" />,
  bouclier: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  quitter: (
    <>
      <path d="M9 3H3v18h6M13 8l5 4-5 4M8 12h10" />
    </>
  ),
  pleinEcran: <path d="M9 3H3v6M15 3h6v6M21 15v6h-6M9 21H3v-6" />,
  profil: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 22v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  soleil: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
    </>
  ),
  ajouter: <path d="M12 5v14M5 12h14" />,
  calendrier: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4M17 3v4M3 11h18M8 15h2M14 15h2" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="12" height="12" rx="3" />
      <path d="m15 10 6-3v10l-6-3" />
    </>
  ),
  personnes: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v2" />
    </>
  ),
  demarrer: <path d="m9 5 11 7-11 7V5Z" />,
  terminer: <rect x="6" y="6" width="12" height="12" rx="2" />,
  lien: (
    <>
      <path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" />
    </>
  ),
  fermer: <path d="m6 6 12 12M18 6 6 18" />,
  livre: (
    <>
      <path d="M12 6v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2V4Z" />
    </>
  ),
  fleche: <path d="M5 12h14m-6-6 6 6-6 6" />,
};

export default function IconeLive({ nom, taille = 22 }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {dessins[nom] || dessins.video}
    </svg>
  );
}
