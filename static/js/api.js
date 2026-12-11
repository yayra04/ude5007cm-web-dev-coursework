// Shared helpers used by every page.
const TOKEN_KEY = 'library_token';
const USER_KEY = 'library_user';
function getToken() {

    return localStorage.getItem(TOKEN_KEY);
}
function getUser() {

    try {

        return JSON.parse(localStorage.getItem(USER_KEY));

    } catch {

        return null;

    }
}
function saveLogin(data) {

    localStorage.setItem(TOKEN_KEY, data.token);

    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}
function logout() {

    localStorage.removeItem(TOKEN_KEY);

    localStorage.removeItem(USER_KEY);

    window.location.href = '/login';
}
// Sends a request to our API, adds the token and turns errors into exceptions.
async function api(path, options = {}) {

    const headers = { 'Content-Type': 'application/json' };

    const token = getToken();

    if (token) {

        headers['Authorization'] = 'Bearer ' + token;

    }

    const response = await fetch(path, { ...options, headers });

    if (response.status === 401 && token) {

        logout();

        throw new Error('Your session has expired. Please log in again.');

    }

    const data = response.status === 204 ? null : await response.json();

    if (!response.ok) {

        throw new Error((data && data.error) || 'Something went wrong');

    }

    return data;
}
// textContent (not innerHTML) so user text can never run as code (XSS protection).
function showMessage(elementId, text, type = 'danger') {

    const box = document.getElementById(elementId);

    box.textContent = text;

    box.className = 'alert alert-' + type;
}
// Shows or hides menu items depending on who is logged in.
function updateNavbar() {

    const user = getUser();

    document.querySelectorAll('[data-auth="in"]').forEach((el) => el.classList.toggle('d-none', !user));

    document.querySelectorAll('[data-auth="out"]').forEach((el) => el.classList.toggle('d-none', !!user));

    document.querySelectorAll('[data-auth="librarian"]').forEach((el) =>

        el.classList.toggle('d-none', !user || user.role !== 'librarian'));

    const name = document.getElementById('nav-user-name');

    if (name && user) {

        name.textContent = user.name;

    }

    // A logged-in user sees the library with their own name, e.g. "Anna's Library".

    if (user) {

        const brand = document.getElementById('brand');

        const heroTitle = document.getElementById('hero-title');

        if (brand) brand.textContent = '✦ ' + user.name + "'s Library";

        if (heroTitle) heroTitle.textContent = user.name + "'s Library";

    }
}
// Floating golden dust behind every page (skipped if the user prefers less motion).
function createDust() {

    const dust = document.getElementById('dust');

    if (!dust || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    for (let i = 0; i < 40; i++) {

        const speck = document.createElement('span');

        speck.style.left = Math.random() * 100 + '%';

        speck.style.top = Math.random() * 100 + '%';

        speck.style.animationDuration = 8 + Math.random() * 10 + 's';

        speck.style.animationDelay = -Math.random() * 10 + 's';

        dust.append(speck);

    }
}
// Librarian only: show how many requests are waiting, next to "Librarian" in the menu.
async function showRequestCount() {
    const user = getUser();
    const badge = document.getElementById('request-count');
    if (!badge || !user || user.role !== 'librarian') return;
    try {
        const requests = await api('/api/loans/requests');
        badge.textContent = requests.length;
        badge.classList.toggle('d-none', requests.length === 0);
    } catch (error) {
        badge.classList.add('d-none');
    }
}
document.addEventListener('DOMContentLoaded', () => {

    updateNavbar();

    createDust();

    showRequestCount();
});
