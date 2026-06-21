import WaveSurfer from "https://cdn.jsdelivr.net/npm/wavesurfer.js@7/dist/wavesurfer.esm.js"
import { audioUrl } from './api.js';

class WebSurfer {
    #instance = null;

    init(analysisId, containerId, onPlay, onPause) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        this.destroy();

        this.#instance = WaveSurfer.create({
            container,
            waveColor: '#475569',
            progressColor: '#6366f1',
            cursorColor: '#a5b4fc',
            barWidth: 2.5,
            barGap: 1.5,
            height: 92,
            normalize: true,
        });

        this.#instance.load(audioUrl(analysisId));
        this.#instance.on('play', onPlay);
        this.#instance.on('pause', onPause);
    }

    playPause() {
        this.#instance?.playPause();
    }

    stop() {
        this.#instance?.stop();
    }

    destroy() {
        if (this.#instance) {
            this.#instance.destroy();
            this.#instance = null;
        }
    }
}

export const webSurfer = new WebSurfer();