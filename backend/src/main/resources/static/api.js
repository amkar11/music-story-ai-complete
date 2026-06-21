const BASE_URL = '/api';

export async function uploadAndAnalyze(file) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${BASE_URL}/analyses`, { method: 'POST', body: formData });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
}

export async function fetchHistory() {
    const res = await fetch(`${BASE_URL}/analyses`);
    if (!res.ok) throw new Error('Nie udało się pobrać historii');
    return res.json();
}

export async function fetchAnalysis(id) {
    const res = await fetch(`${BASE_URL}/analysis/${id}`);
    if (!res.ok) throw new Error('Nie udało się załadować analizy');
    return res.json();
}

export function audioUrl(id) {
    return `${BASE_URL}/audio/${id}`;
}