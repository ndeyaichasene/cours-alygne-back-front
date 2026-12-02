const STORAGE_KEY = 'cours_alygne_session';

export function getStoredSession(){
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw);
        if (!parsed?.access_token || !parsed?.user) {
            return null;
        }
        return parsed;
    } catch (error) {
        console.error("",error);
        return null;
    }
}

export function saveStoredSession(session){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));

}

export function clearStoredSession(){
    localStorage.removeItem(STORAGE_KEY);
}