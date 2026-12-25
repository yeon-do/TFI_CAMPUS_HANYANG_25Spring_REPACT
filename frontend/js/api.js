// Local pages call the backend directly; the deployed site goes through the /api proxy in netlify.toml.
const API_BASE_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:8000'
    : '/api';

async function postJson(path, body) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message = typeof data.detail === 'string' ? data.detail : `서버 오류: ${response.status}`;
        throw new Error(message);
    }
    return data;
}
