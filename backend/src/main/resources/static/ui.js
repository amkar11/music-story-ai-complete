import { uploadAndAnalyze, fetchHistory, fetchAnalysis } from './api.js';
import { webSurfer } from './web_surfer.js';

let isAnalyzing = false;

export async function initUI() {
    initDragAndDrop();
    initFileInput();
    initButtons();
    initHistoryCollapse();
    await loadHistory();
}

function initButtons() {
    document.getElementById('browse-button').addEventListener('click', () => {
        document.getElementById('audio-file').click();
    });

    document.getElementById('analysis-button').addEventListener('click', startAnalysis);

    document.getElementById('reset-button').addEventListener('click', resetUpload);

    // Nowy listener: powrót do uploadu z poziomu wyników
    document.getElementById('add-track-button').addEventListener('click', resetUpload);

    document.getElementById('play-button').addEventListener('click', () => {
        webSurfer.playPause();
    });

    document.getElementById('stop-button').addEventListener('click', () => {
        webSurfer.stop();
    });

    document.getElementById('tab-story').addEventListener('click', () => showTab('story-tab'));
    document.getElementById('tab-image').addEventListener('click', () => showTab('image-tab'));

    document.getElementById('refresh-history-button').addEventListener('click', loadHistory);
}

function initHistoryCollapse() {
    const toggle = document.getElementById('history-toggle');
    const collapse = document.getElementById('history-collapse');
    const chevron = document.getElementById('history-chevron');

    toggle.addEventListener('click', () => {
        const isCollapsed = collapse.classList.toggle('hidden');
        chevron.classList.toggle('-rotate-90', isCollapsed);
    });
}

function initDragAndDrop() {
    const zone = document.getElementById('upload-zone');
    zone.addEventListener('dragover', e => {
        e.preventDefault();
        zone.classList.add('border-indigo-400');
    });
    zone.addEventListener('dragleave', () => {
        zone.classList.remove('border-indigo-400');
    });
    zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove('border-indigo-400');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('audio/')) handleFileSelection(file);
    });
    zone.addEventListener('click', () => {
        document.getElementById('audio-file').click();
    });
}

function initFileInput() {
    const audioFile = document.getElementById('audio-file');
    audioFile.addEventListener('change', e => {
        if (e.target.files.length > 0) handleFileSelection(e.target.files[0]);
    });
}

function handleFileSelection(file) {
    document.getElementById('upload-zone').classList.add('hidden');
    document.getElementById('file-info').classList.remove('hidden');
    document.getElementById('processing-state').classList.add('hidden');
    document.getElementById('player-section').classList.add('hidden');
    document.getElementById('results-section').classList.add('hidden');
    document.getElementById('results-empty').classList.remove('hidden');

    document.getElementById('filename').textContent = file.name;
    document.getElementById('filesize').textContent = (file.size / 1024 / 1024).toFixed(2) + ' MB';
    window.selectedFile = file;
}

function resetUpload() {
    document.getElementById('upload-zone').classList.remove('hidden');
    document.getElementById('file-info').classList.add('hidden');
    document.getElementById('processing-state').classList.add('hidden');
    document.getElementById('player-section').classList.add('hidden');

    // Nowość: chowamy też wyniki i wracamy do stanu pustego
    document.getElementById('results-section').classList.add('hidden');
    document.getElementById('results-empty').classList.remove('hidden');

    document.getElementById('audio-file').value = '';
    webSurfer.destroy();
    window.selectedFile = null;

    // Scrollujemy do góry, żeby user widział upload-zone
    document.getElementById('upload-zone').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function startAnalysis() {
    if (!window.selectedFile) return alert('Najpierw wybierz plik audio!');
    if (isAnalyzing) return;

    isAnalyzing = true;
    const analysisButton = document.getElementById('analysis-button');
    analysisButton.disabled = true;

    document.getElementById('file-info').classList.add('hidden');
    document.getElementById('processing-state').classList.remove('hidden');

    try {
        const analysis = await uploadAndAnalyze(window.selectedFile);
        document.getElementById('processing-state').classList.add('hidden');
        showResults(analysis);
        setTimeout(loadHistory, 600);
    } catch (error) {
        alert('Błąd podczas przetwarzania: ' + error.message);
        document.getElementById('processing-state').classList.add('hidden');
        document.getElementById('upload-zone').classList.remove('hidden');
    } finally {
        isAnalyzing = false;
        analysisButton.disabled = false;
    }
}

function showResults(analysis) {
    document.getElementById('player-section').classList.remove('hidden');
    document.getElementById('player-filename').textContent = analysis.originalFilename;

    webSurfer.init(
        analysis.id,
        'waveform',
        () => document.getElementById('play-icon').classList.replace('fa-play', 'fa-pause'),
        () => document.getElementById('play-icon').classList.replace('fa-pause', 'fa-play')
    );

    document.getElementById('results-empty').classList.add('hidden');
    document.getElementById('results-section').classList.remove('hidden');
    document.getElementById('story-content').innerHTML =
        analysis.story ? analysis.story.replace(/\n/g, '<br>') : 'Brak historii.';

    const img = document.getElementById('generated-image');
    if (analysis.imageUrl) img.src = analysis.imageUrl;

    showTab('story-tab');
    document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });
}

function showTab(tabId) {
    document.getElementById('story-tab').classList.add('hidden');
    document.getElementById('image-tab').classList.add('hidden');
    document.getElementById(tabId).classList.remove('hidden');

    const storyTab = document.getElementById('tab-story');
    const imageTab = document.getElementById('tab-image');

    if (tabId === 'story-tab') {
        storyTab.classList.add('border-b-2', 'border-indigo-500', 'text-indigo-400');
        storyTab.classList.remove('text-slate-400');
        imageTab.classList.remove('border-b-2', 'border-indigo-500', 'text-indigo-400');
        imageTab.classList.add('text-slate-400');
    } else {
        imageTab.classList.add('border-b-2', 'border-indigo-500', 'text-indigo-400');
        imageTab.classList.remove('text-slate-400');
        storyTab.classList.remove('border-b-2', 'border-indigo-500', 'text-indigo-400');
        storyTab.classList.add('text-slate-400');
    }
}

async function loadHistory() {
    const container = document.getElementById('history-list');
    container.innerHTML = `<div class="col-span-full flex justify-center py-8"><i class="fa-solid fa-spinner fa-spin text-indigo-400 text-2xl"></i></div>`;

    try {
        const analyses = await fetchHistory();
        container.innerHTML = '';

        if (!analyses || analyses.length === 0) {
            container.innerHTML =
                `<div class="col-span-full text-center py-8 text-slate-400 text-sm">Brak historii. Prześlij pierwszy utwór.</div>`;
            return;
        }

        analyses.forEach(item => container.appendChild(createHistoryCard(item)));
    } catch (err) {
        container.innerHTML = `<div class="col-span-full text-red-400 text-sm p-4">Błąd ładowania historii.</div>`;
    }
}

function createHistoryCard(analysis) {
    const div = document.createElement('div');
    div.className =
        `history-card bg-slate-900 border border-slate-700 hover:border-indigo-500/60 rounded-3xl p-5 cursor-pointer`;

    const date = new Date(analysis.createdAt).toLocaleDateString(
        'pl-PL',
        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const moodShort =
        analysis.mood ? analysis.mood.substring(0, 70) + (analysis.mood.length > 70 ? '...' : '') : 'Brak opisu';

    div.innerHTML = `
        <div class="flex justify-between items-start mb-3">
            <div class="font-semibold text-base pr-2 line-clamp-2">${analysis.originalFilename}</div>
            <div class="text-[10px] px-2.5 py-px bg-slate-800 text-slate-400 rounded-xl flex-shrink-0 mt-0.5">${date}</div>
        </div>
        <div class="text-xs text-slate-300 line-clamp-3 mb-4">${moodShort}</div>
        <div class="flex items-center justify-between text-xs">
            <div class="flex items-center gap-x-1.5 text-emerald-400">
                <i class="fa-solid fa-check-circle"></i>
                <span class="font-medium">Gotowe</span>
            </div>
            <span class="text-indigo-400 hover:text-indigo-300 text-xs font-medium">Załaduj →</span>
        </div>
    `;
    div.onclick = () => loadAnalysisIntoView(analysis.id);
    return div;
}

async function loadAnalysisIntoView(id) {
    try {
        const analysis = await fetchAnalysis(id);
        document.getElementById('upload-zone').classList.add('hidden');
        document.getElementById('file-info').classList.add('hidden');
        document.getElementById('processing-state').classList.add('hidden');
        document.getElementById('player-section').classList.remove('hidden');
        document.getElementById('player-filename').textContent = analysis.originalFilename;

        webSurfer.init(
            id,
            'waveform',
            () => document.getElementById('play-icon').classList.replace('fa-play', 'fa-pause'),
            () => document.getElementById('play-icon').classList.replace('fa-pause', 'fa-play')
        );

        document.getElementById('results-empty').classList.add('hidden');
        document.getElementById('results-section').classList.remove('hidden');
        document.getElementById('story-content').innerHTML =
            analysis.story ? analysis.story.replace(/\n/g, '<br>') : 'Brak historii.';
        if (analysis.imageUrl) document.getElementById('generated-image').src = analysis.imageUrl;

        showTab('story-tab');
        document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
        alert('Nie udało się załadować analizy');
    }
}