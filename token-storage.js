// Device-local only. Never include a token in site data, exports or GitHub commits.
const KEY = 'plbets.admin.token.v1';
export function savedToken() {
    try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
}
export function rememberToken(token) {
    try { localStorage.setItem(KEY, token); return localStorage.getItem(KEY) === token; }
    catch { return false; }
}
export function forgetToken() {
    try { localStorage.removeItem(KEY); return !localStorage.getItem(KEY); } catch { return false; }
}
