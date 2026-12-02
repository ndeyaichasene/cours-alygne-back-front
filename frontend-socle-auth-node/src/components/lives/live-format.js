export function dateLocale(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function prochainHoraire() {
  return dateLocale(new Date(Date.now() + 30 * 60_000));
}

export function ajouterMinutes(value, minutes) {
  if (!value) return "";
  return dateLocale(new Date(new Date(value).getTime() + minutes * 60_000));
}

export function dateHeure(value) {
  if (!value || !Number.isFinite(new Date(value).getTime()))
    return "Horaire à définir";
  return new Date(value).toLocaleString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function dureeSeance(start, end) {
  const minutes = Math.round((new Date(end) - new Date(start)) / 60_000);
  if (!start || !end || !Number.isFinite(minutes) || minutes <= 0)
    return "Durée à définir";
  return `${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)} h` : ""}${minutes % 60 ? ` ${minutes % 60} min` : ""}`.trim();
}

export const modesAcces = [
  {
    value: "enrolled_only",
    title: "Aucun lien public",
    detail: "Uniquement les apprenants inscrits.",
    icon: "bouclier",
  },
  {
    value: "public_direct",
    title: "Entrée libre",
    detail: "Nom et e-mail, puis entrée directe.",
    icon: "lien",
  },
  {
    value: "public_waiting_room",
    title: "Salle d’attente",
    detail: "Vous acceptez chaque invité.",
    icon: "personnes",
  },
];
