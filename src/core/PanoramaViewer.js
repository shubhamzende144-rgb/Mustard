import * as THREE from 'three';

/**
 * PanoramaViewer — renders equirectangular panoramas inside an inverted sphere.
 * Supports drag-to-rotate, scroll-to-zoom, autorotate, and smooth texture transitions.
 */
export default class PanoramaViewer {
    constructor(canvas) {
        this.canvas = canvas;
        this.isUserInteracting = false;
        this.lon = 0;
        this.lat = 0;
        this.targetLon = 0;
        this.targetLat = 0;
        this.phi = 0;
        this.theta = 0;
        this.fov = 75;
        this.targetFov = 75;
        this.autoRotate = false;
        this.autoRotateSpeed = 0.15;
        this.onPointerDownLon = 0;
        this.onPointerDownLat = 0;
        this.onPointerDownX = 0;
        this.onPointerDownY = 0;
        this.momentum = { x: 0, y: 0 };
        this.lastPointerMove = { x: 0, y: 0, time: 0 };
        this.currentTexture = null;
        this._animationFrame = null;
        this._onHotspotClick = null;
        this._onHotspotHover = null;
        this._hotspots = [];
        this._hotspotSprites = [];
        this._raycaster = new THREE.Raycaster();
        this._mouse = new THREE.Vector2();

        this._init();
        this._bindEvents();
        this._animate();
    }

    _init() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: false,
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            this.fov,
            window.innerWidth / window.innerHeight,
            0.1,
            1100
        );

        // Sphere geometry (inverted)
        const geometry = new THREE.SphereGeometry(500, 60, 40);
        geometry.scale(-1, 1, 1); // Invert for inside view

        // Material with placeholder texture
        this.material = new THREE.MeshBasicMaterial({
            color: 0x111111,
            transparent: true,
            opacity: 1,
        });

        this.sphere = new THREE.Mesh(geometry, this.material);
        this.scene.add(this.sphere);

        // Hotspot group
        this.hotspotGroup = new THREE.Group();
        this.scene.add(this.hotspotGroup);
    }

    _bindEvents() {
        // Pointer events
        this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
        document.addEventListener('pointermove', (e) => this._onPointerMove(e));
        document.addEventListener('pointerup', (e) => this._onPointerUp(e));

        // Scroll zoom
        this.canvas.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });

        // Touch pinch zoom
        this._lastTouchDistance = 0;
        this.canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                this._lastTouchDistance = this._getTouchDistance(e.touches);
            }
        }, { passive: true });

        this.canvas.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2) {
                const dist = this._getTouchDistance(e.touches);
                const delta = this._lastTouchDistance - dist;
                this.targetFov = THREE.MathUtils.clamp(this.targetFov + delta * 0.1, 30, 100);
                this._lastTouchDistance = dist;
            }
        }, { passive: true });

        // Resize
        window.addEventListener('resize', () => this._onResize());

        // Click for hotspots
        this.canvas.addEventListener('click', (e) => this._onClick(e));
        this.canvas.addEventListener('mousemove', (e) => this._onMouseMoveHotspot(e));
    }

    _getTouchDistance(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    _onPointerDown(e) {
        if (e.button !== 0) return;
        this.isUserInteracting = true;
        this.onPointerDownX = e.clientX;
        this.onPointerDownY = e.clientY;
        this.onPointerDownLon = this.lon;
        this.onPointerDownLat = this.lat;
        this.momentum = { x: 0, y: 0 };
        this.canvas.style.cursor = 'grabbing';
    }

    _onPointerMove(e) {
        if (!this.isUserInteracting) return;

        const moveFactor = this.fov / 1500;
        this.lon = (this.onPointerDownX - e.clientX) * moveFactor + this.onPointerDownLon;
        this.lat = (e.clientY - this.onPointerDownY) * moveFactor + this.onPointerDownLat;

        // Track momentum
        const now = performance.now();
        const dt = now - this.lastPointerMove.time;
        if (dt > 0) {
            this.momentum.x = (e.clientX - this.lastPointerMove.x) / dt;
            this.momentum.y = (e.clientY - this.lastPointerMove.y) / dt;
        }
        this.lastPointerMove = { x: e.clientX, y: e.clientY, time: now };
    }

    _onPointerUp() {
        this.isUserInteracting = false;
        this.canvas.style.cursor = 'grab';

        // Apply inertia
        this.targetLon = this.lon - this.momentum.x * 50;
        this.targetLat = this.lat + this.momentum.y * 50;
    }

    _onWheel(e) {
        e.preventDefault();
        this.targetFov = THREE.MathUtils.clamp(this.targetFov + e.deltaY * 0.05, 30, 100);
    }

    _onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    _onClick(e) {
        this._updateMouse(e);
        this._raycaster.setFromCamera(this._mouse, this.camera);
        const intersects = this._raycaster.intersectObjects(this._hotspotSprites);
        if (intersects.length > 0 && this._onHotspotClick) {
            const hotspotData = intersects[0].object.userData;
            this._onHotspotClick(hotspotData);
        }
    }

    _onMouseMoveHotspot(e) {
        this._updateMouse(e);
        this._raycaster.setFromCamera(this._mouse, this.camera);
        const intersects = this._raycaster.intersectObjects(this._hotspotSprites);

        if (intersects.length > 0) {
            this.canvas.style.cursor = 'pointer';
            if (this._onHotspotHover) {
                const obj = intersects[0].object;
                const screenPos = obj.position.clone().project(this.camera);
                this._onHotspotHover({
                    ...obj.userData,
                    screenX: (screenPos.x * 0.5 + 0.5) * window.innerWidth,
                    screenY: (-screenPos.y * 0.5 + 0.5) * window.innerHeight,
                });
            }
        } else {
            if (!this.isUserInteracting) {
                this.canvas.style.cursor = 'grab';
            }
            if (this._onHotspotHover) {
                this._onHotspotHover(null);
            }
        }
    }

    _updateMouse(e) {
        this._mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        this._mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    }

    /**
     * Load a panorama from a URL. Returns a promise that resolves when loaded.
     */
    loadPanorama(url, onProgress) {
        return new Promise((resolve, reject) => {
            const loader = new THREE.TextureLoader();
            loader.crossOrigin = 'anonymous';
            loader.load(
                url,
                (texture) => {
                    texture.colorSpace = THREE.SRGBColorSpace;
                    texture.minFilter = THREE.LinearFilter;
                    texture.magFilter = THREE.LinearFilter;

                    // Dispose old texture
                    if (this.currentTexture) {
                        this.currentTexture.dispose();
                    }

                    this.currentTexture = texture;
                    this.material.map = texture;
                    this.material.color.set(0xffffff);
                    this.material.needsUpdate = true;
                    resolve(texture);
                },
                (xhr) => {
                    if (onProgress && xhr.total > 0) {
                        onProgress(xhr.loaded / xhr.total);
                    }
                },
                (err) => {
                    reject(err);
                }
            );
        });
    }

    /**
     * Set hotspots for the current panorama.
     */
    setHotspots(hotspots) {
        // Clear existing
        this._hotspotSprites.forEach(s => {
            this.hotspotGroup.remove(s);
            s.material.dispose();
        });
        this._hotspotSprites = [];
        this._hotspots = hotspots;

        hotspots.forEach((hs) => {
            const sprite = this._createHotspotSprite(hs);
            this.hotspotGroup.add(sprite);
            this._hotspotSprites.push(sprite);
        });
    }

    _createHotspotSprite(hotspot) {
        // Create hotspot marker using canvas texture
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Outer ring
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 48, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 168, 83, 0.2)';
        ctx.fill();

        // Inner circle
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 28, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 168, 83, 0.9)';
        ctx.fill();

        // Arrow
        ctx.fillStyle = '#0a0a0f';
        ctx.font = 'bold 28px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↗', size / 2 + 1, size / 2 - 1);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            sizeAttenuation: true,
        });

        const sprite = new THREE.Sprite(material);

        // Position on sphere from lon/lat
        const lonRad = THREE.MathUtils.degToRad(hotspot.position.lon);
        const latRad = THREE.MathUtils.degToRad(hotspot.position.lat);
        const radius = 450;

        sprite.position.set(
            radius * Math.cos(latRad) * Math.sin(lonRad),
            radius * Math.sin(latRad),
            radius * Math.cos(latRad) * Math.cos(lonRad)
        );
        sprite.scale.set(30, 30, 1);
        sprite.userData = { ...hotspot };

        return sprite;
    }

    /**
     * Set event handlers
     */
    onHotspotClick(handler) {
        this._onHotspotClick = handler;
    }

    onHotspotHover(handler) {
        this._onHotspotHover = handler;
    }

    /**
     * Set look direction
     */
    lookAt(lon, lat) {
        this.lon = lon;
        this.lat = lat;
        this.targetLon = lon;
        this.targetLat = lat;
    }

    /**
     * Toggle autorotation
     */
    setAutoRotate(enabled) {
        this.autoRotate = enabled;
    }

    /**
     * Zoom in/out
     */
    zoomIn() {
        this.targetFov = THREE.MathUtils.clamp(this.targetFov - 10, 30, 100);
    }

    zoomOut() {
        this.targetFov = THREE.MathUtils.clamp(this.targetFov + 10, 30, 100);
    }

    /**
     * Get current longitude (for compass)
     */
    getLon() {
        return this.lon;
    }

    /**
     * Fade in/out material for transitions
     */
    fadeOut(duration = 400) {
        return new Promise((resolve) => {
            const start = performance.now();
            const tick = () => {
                const elapsed = performance.now() - start;
                const progress = Math.min(elapsed / duration, 1);
                this.material.opacity = 1 - progress;
                if (progress < 1) {
                    requestAnimationFrame(tick);
                } else {
                    resolve();
                }
            };
            tick();
        });
    }

    fadeIn(duration = 400) {
        return new Promise((resolve) => {
            const start = performance.now();
            const tick = () => {
                const elapsed = performance.now() - start;
                const progress = Math.min(elapsed / duration, 1);
                this.material.opacity = progress;
                if (progress < 1) {
                    requestAnimationFrame(tick);
                } else {
                    resolve();
                }
            };
            tick();
        });
    }

    /**
     * Animate hotspot pulse
     */
    _animateHotspots(time) {
        this._hotspotSprites.forEach((sprite, i) => {
            const pulse = 1 + 0.08 * Math.sin(time * 0.003 + i * 1.5);
            sprite.scale.set(30 * pulse, 30 * pulse, 1);
        });
    }

    /**
     * Main animation loop
     */
    _animate() {
        this._animationFrame = requestAnimationFrame(() => this._animate());

        const time = performance.now();

        // Auto rotate
        if (this.autoRotate && !this.isUserInteracting) {
            this.lon += this.autoRotateSpeed;
        }

        // Inertia / smoothing
        if (!this.isUserInteracting) {
            this.lon += (this.targetLon - this.lon) * 0.05;
            this.lat += (this.targetLat - this.lat) * 0.05;
            // Decay targets towards current
            this.targetLon += (this.lon - this.targetLon) * 0.02;
            this.targetLat += (this.lat - this.targetLat) * 0.02;
        }

        // Clamp latitude
        this.lat = THREE.MathUtils.clamp(this.lat, -85, 85);

        // Smoothly interpolate FOV
        this.fov += (this.targetFov - this.fov) * 0.1;
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();

        // Spherical coords → camera target
        this.phi = THREE.MathUtils.degToRad(90 - this.lat);
        this.theta = THREE.MathUtils.degToRad(this.lon);

        const target = new THREE.Vector3(
            500 * Math.sin(this.phi) * Math.cos(this.theta),
            500 * Math.cos(this.phi),
            500 * Math.sin(this.phi) * Math.sin(this.theta)
        );

        this.camera.lookAt(target);

        // Animate hotspots
        this._animateHotspots(time);

        // Render
        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        if (this._animationFrame) {
            cancelAnimationFrame(this._animationFrame);
        }
        this.renderer.dispose();
        if (this.currentTexture) {
            this.currentTexture.dispose();
        }
        this.material.dispose();
        this.sphere.geometry.dispose();
    }
}
