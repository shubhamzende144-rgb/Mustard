/**
 * TransitionManager — manages smooth transitions between panorama rooms
 */
export default class TransitionManager {
    constructor(viewer) {
        this.viewer = viewer;
        this.isTransitioning = false;
        this._overlay = null;
        this._createOverlay();
    }

    _createOverlay() {
        this._overlay = document.createElement('div');
        this._overlay.className = 'transition-overlay';
        document.getElementById('app').appendChild(this._overlay);
    }

    /**
     * Transition to a new room.
     * @param {Object} room - Room data from tourData
     * @param {Function} onProgress - Progress callback
     * @returns {Promise}
     */
    async transitionTo(room, onProgress) {
        if (this.isTransitioning) return;
        this.isTransitioning = true;

        try {
            // Fade out current panorama
            this._overlay.classList.add('active');
            await this.viewer.fadeOut(350);

            // Clear current hotspots
            this.viewer.setHotspots([]);

            // Load new panorama
            await this.viewer.loadPanorama(room.panoramaJpg, onProgress);

            // Set look direction
            if (room.initialLookAt) {
                this.viewer.lookAt(room.initialLookAt.lon, room.initialLookAt.lat);
            }

            // Set new hotspots
            this.viewer.setHotspots(room.hotspots || []);

            // Fade in new panorama
            await this.viewer.fadeIn(350);
            this._overlay.classList.remove('active');
        } finally {
            this.isTransitioning = false;
        }
    }

    /**
     * Load initial room without transition effect
     */
    async loadInitial(room, onProgress) {
        this.isTransitioning = true;

        try {
            await this.viewer.loadPanorama(room.panoramaJpg, onProgress);

            if (room.initialLookAt) {
                this.viewer.lookAt(room.initialLookAt.lon, room.initialLookAt.lat);
            }

            this.viewer.setHotspots(room.hotspots || []);
        } finally {
            this.isTransitioning = false;
        }
    }
}
