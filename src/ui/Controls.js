/**
 * Controls — handles toolbar button interactions (zoom, fullscreen, autorotate).
 */
export default class Controls {
    constructor(viewer) {
        this.viewer = viewer;
        this.isAutoRotating = false;

        this.zoomInBtn = document.getElementById('zoom-in-btn');
        this.zoomOutBtn = document.getElementById('zoom-out-btn');
        this.fullscreenBtn = document.getElementById('fullscreen-btn');
        this.autorotateBtn = document.getElementById('autorotate-btn');

        this._bindEvents();
    }

    _bindEvents() {
        this.zoomInBtn.addEventListener('click', () => this.viewer.zoomIn());
        this.zoomOutBtn.addEventListener('click', () => this.viewer.zoomOut());

        this.fullscreenBtn.addEventListener('click', () => this._toggleFullscreen());

        this.autorotateBtn.addEventListener('click', () => {
            this.isAutoRotating = !this.isAutoRotating;
            this.viewer.setAutoRotate(this.isAutoRotating);
            this.autorotateBtn.classList.toggle('active', this.isAutoRotating);
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            switch (e.key) {
                case '+':
                case '=':
                    this.viewer.zoomIn();
                    break;
                case '-':
                    this.viewer.zoomOut();
                    break;
                case 'f':
                    this._toggleFullscreen();
                    break;
                case 'r':
                    this.isAutoRotating = !this.isAutoRotating;
                    this.viewer.setAutoRotate(this.isAutoRotating);
                    this.autorotateBtn.classList.toggle('active', this.isAutoRotating);
                    break;
            }
        });
    }

    _toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => { });
        } else {
            document.exitFullscreen().catch(() => { });
        }
    }
}
