/**
 * LoadingScreen — manages the initial loading overlay with progress bar.
 */
export default class LoadingScreen {
    constructor() {
        this.el = document.getElementById('loading-screen');
        this.bar = document.getElementById('loading-bar');
        this.percentage = document.getElementById('loading-percentage');
    }

    /**
     * Set progress from 0 to 1
     */
    setProgress(value) {
        const pct = Math.round(value * 100);
        this.bar.style.width = `${pct}%`;
        this.percentage.textContent = `${pct}%`;
    }

    /**
     * Fade out and remove the loading screen
     */
    hide() {
        return new Promise((resolve) => {
            this.setProgress(1);
            // Brief pause to show 100%
            setTimeout(() => {
                this.el.classList.add('fade-out');
                setTimeout(() => {
                    this.el.style.display = 'none';
                    resolve();
                }, 800);
            }, 300);
        });
    }
}
