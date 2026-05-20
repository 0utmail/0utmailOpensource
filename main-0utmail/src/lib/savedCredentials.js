const API_KEY_KEY = '0utmail_saved_api_key';
const GOOGLE_TOKEN_KEY = '0utmail_saved_google_token';

export function getSavedApiKey() {
  try {
    return localStorage.getItem(API_KEY_KEY) || null;
  } catch {
    return null;
  }
}

export function setSavedApiKey(value) {
  try {
    if (value == null || value === '') localStorage.removeItem(API_KEY_KEY);
    else localStorage.setItem(API_KEY_KEY, String(value));
  } catch {}
}

export function getSavedGoogleToken() {
  try {
    return localStorage.getItem(GOOGLE_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setSavedGoogleToken(value) {
  try {
    if (value == null || value === '') localStorage.removeItem(GOOGLE_TOKEN_KEY);
    else localStorage.setItem(GOOGLE_TOKEN_KEY, String(value));
  } catch {}
}
