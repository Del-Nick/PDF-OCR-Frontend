function loadHeaderStyles() {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/header/header.css';
    document.head.appendChild(link);
}

function toggleHeader(isAuth) {
    document.getElementById('login-link').classList.toggle('hidden', isAuth);
    document.getElementById('register-link').classList.toggle('hidden', isAuth);
    document.getElementById('logout-link').classList.toggle('hidden', !isAuth);
}

async function verifyToken() {
    try {
        const res = await fetch('http://127.0.0.1:8000/auth/verify', {
            method: 'GET',
            credentials: 'include'
        });
        return res.ok;
    } catch (e) {
        return false;
    }
}

async function logout() {
    try {
        await fetch('http://127.0.0.1:8000/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });
    } catch (e) {
        console.error(e);
    }
}

async function initHeader() {
    loadHeaderStyles();

    const headerContainer = document.createElement('div');
    document.body.insertBefore(headerContainer, document.body.firstChild);

    const res = await fetch('/header/header.html', { cache: 'no-cache' });
    headerContainer.innerHTML = await res.text();

    const logoutBtn = document.getElementById('logout-link');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await logout();
            toggleHeader(false);
            window.location.href = '/login';
        });
    }

    const isAuth = await verifyToken();
    toggleHeader(isAuth);

    return isAuth;
}

export const authStatusPromise = initHeader();
