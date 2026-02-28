/**
 * Mustard — Virtual Hotel Tour
 *
 * Architecture:
 *  - User uploads N equirectangular images (2:1 ratio)
 *  - Each image = a "viewpoint" node in the tour graph
 *  - Nodes are auto-connected: each room has arrows to its neighbours
 *  - Pannellum renders each viewpoint as a full 360° sphere
 *  - User freely drags to look around, clicks arrow hotspots to walk to next room
 *  - Minimap canvas draws the node graph (rooms as circles, connections as lines)
 */

// ─────────────────────────────────────────────────────────────────
// State
// ─────────────────────────────────────────────────────────────────
const state = {
    nodes: [],         // { id, name, url, thumb, connections: [id,...] }
    currentId: null,
    viewer: null,
    autoRotate: false,
    compassTimer: null,
};

// ─────────────────────────────────────────────────────────────────
// DOM refs
// ─────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const uploadScreen = $('upload-screen');
const tourScreen = $('tour-screen');
const fileInput = $('file-input');
const fileInputAdd = $('file-input-add');
const dropZone = $('drop-zone');
const pnlmEl = $('pnlm');
const roomLabel = $('room-label');
const roomsList = $('rooms-list');
const roomCount = $('room-count');
const drawer = $('rooms-drawer');
const btnRooms = $('btn-rooms');
const btnClose = $('btn-close-drawer');
const btnAutorotate = $('btn-autorotate');
const btnFullscreen = $('btn-fullscreen');
const chipName = $('chip-name');
const minimapCanvas = $('minimap');
const compassNeedle = $('compass-needle');

// ─────────────────────────────────────────────────────────────────
// Boot
// ─────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
    // File inputs
    fileInput.addEventListener('change', e => addImages(e.target.files));
    fileInputAdd.addEventListener('change', e => addImages(e.target.files));

    // Drag-drop on upload screen
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        addImages(e.dataTransfer.files);
    });

    // Controls
    btnRooms.addEventListener('click', () => toggleDrawer());
    btnClose.addEventListener('click', () => closeDrawer());
    btnAutorotate.addEventListener('click', toggleAutorotate);
    btnFullscreen.addEventListener('click', toggleFullscreen);

    // Close drawer on outside click
    document.addEventListener('click', e => {
        if (!drawer.contains(e.target) && !btnRooms.contains(e.target)) closeDrawer();
    });

    // Keyboard
    document.addEventListener('keydown', onKey);
});

// ─────────────────────────────────────────────────────────────────
// Image Loading
// ─────────────────────────────────────────────────────────────────
function addImages(files) {
    if (!files || files.length === 0) return;

    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    imageFiles.forEach(file => {
        const url = URL.createObjectURL(file);
        const name = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        const id = 'node-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);

        // Generate thumbnail
        const thumb = generateThumb(url);

        state.nodes.push({ id, name, url, thumb, connections: [] });
    });

    // Auto-connect all nodes as a chain (each room → next and prev)
    rebuildConnections();

    // Switch to tour screen
    showTour();
    renderDrawer();
    renderMinimap();

    // Navigate to first newly added node if none active
    if (!state.currentId || !state.nodes.find(n => n.id === state.currentId)) {
        navigate(state.nodes[0].id);
    } else {
        // Reload current to refresh hotspots
        const cur = state.nodes.find(n => n.id === state.currentId);
        if (cur) navigate(cur.id);
    }
}

/**
 * Connect all nodes in a circular chain: 0↔1, 1↔2, ..., N-1↔0 (if >2)
 * Also connect non-adjacent nodes for richer graph when there are many rooms.
 */
function rebuildConnections() {
    const n = state.nodes;
    n.forEach(node => { node.connections = []; });

    if (n.length === 1) return; // single room, no connections

    // Linear chain connections
    for (let i = 0; i < n.length; i++) {
        const prev = n[(i - 1 + n.length) % n.length].id;
        const next = n[(i + 1) % n.length].id;
        const node = n[i];

        if (!node.connections.includes(next)) node.connections.push(next);
        if (n.length > 2 && !node.connections.includes(prev)) node.connections.push(prev);
    }
}

function generateThumb(url) {
    // We'll use the same URL and CSS object-fit for the card thumbnail.
    // For a proper thumbnail we'd draw on canvas but obj URL works great.
    return url;
}

// ─────────────────────────────────────────────────────────────────
// Navigation
// ─────────────────────────────────────────────────────────────────
async function navigate(nodeId) {
    const node = state.nodes.find(n => n.id === nodeId);
    if (!node) return;

    state.currentId = nodeId;

    // Destroy previous viewer
    if (state.viewer) {
        try { state.viewer.destroy(); } catch (_) { }
        state.viewer = null;
    }

    // Build hotspots: one arrow per connected room
    const hotspots = buildHotspots(node);

    // Init Pannellum
    state.viewer = window.pannellum.viewer('pnlm', {
        type: 'equirectangular',
        panorama: node.url,
        autoLoad: true,
        showControls: false,
        compass: false,
        mouseZoom: true,
        friction: 0.12,
        hfov: 100,
        minHfov: 40,
        maxHfov: 120,
        autoRotate: state.autoRotate ? -1.5 : 0,
        hotSpots: hotspots,
    });

    // Update UI
    roomLabel.textContent = node.name;
    chipName.textContent = node.name;
    updateDrawerActive();
    renderMinimap();
    startCompass();
}

/**
 * Build Pannellum hotspot configs for a node's connections.
 * Each connected room gets a floor-level arrow at evenly spaced yaw angles.
 */
function buildHotspots(node) {
    const connections = node.connections
        .map(id => state.nodes.find(n => n.id === id))
        .filter(Boolean);

    if (connections.length === 0) return [];

    // Distribute arrows evenly around the panorama
    const step = 360 / connections.length;

    return connections.map((target, i) => {
        const yaw = (i * step + 30) % 360; // offset so they don't start at 0
        const pitch = -20; // floor level

        return {
            pitch,
            yaw,
            type: 'info',
            text: `→ ${target.name}`,
            cssClass: 'hs-nav',
            clickHandlerFunc: () => {
                navigate(target.id);
            },
        };
    });
}

// ─────────────────────────────────────────────────────────────────
// Minimap Canvas
// ─────────────────────────────────────────────────────────────────
function renderMinimap() {
    const canvas = minimapCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const nodes = state.nodes;

    ctx.clearRect(0, 0, W, H);

    if (nodes.length === 0) return;

    // Lay nodes out in a circle (or grid for >8 nodes)
    const positions = layoutNodes(nodes, W, H);

    // Draw edges
    ctx.lineWidth = 1.2;
    nodes.forEach(node => {
        node.connections.forEach(cid => {
            const a = positions[node.id];
            const b = positions[cid];
            if (!a || !b) return;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = 'rgba(212,168,83,0.22)';
            ctx.stroke();
        });
    });

    // Draw nodes
    nodes.forEach(node => {
        const pos = positions[node.id];
        if (!pos) return;
        const isActive = node.id === state.currentId;
        const r = isActive ? 8 : 5.5;

        // Outer glow for active
        if (isActive) {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 14, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(212,168,83,0.12)';
            ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? '#d4a853' : 'rgba(212,168,83,0.45)';
        ctx.fill();

        if (isActive) {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, r + 2, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(212,168,83,0.6)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    });

    // Draw labels (truncated)
    ctx.font = '500 7.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    nodes.forEach(node => {
        const pos = positions[node.id];
        if (!pos) return;
        const label = node.name.length > 12 ? node.name.slice(0, 11) + '…' : node.name;
        ctx.fillStyle = node.id === state.currentId
            ? 'rgba(212,168,83,0.9)' : 'rgba(240,240,248,0.4)';
        ctx.fillText(label, pos.x, pos.y + 18);
    });
}

function layoutNodes(nodes, W, H) {
    const pad = 28;
    const positions = {};
    const n = nodes.length;

    if (n === 1) {
        positions[nodes[0].id] = { x: W / 2, y: H / 2 };
        return positions;
    }

    // Circular layout
    const cx = W / 2, cy = H / 2;
    const rx = (W / 2) - pad;
    const ry = (H / 2) - pad - 8;

    nodes.forEach((node, i) => {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        positions[node.id] = {
            x: cx + rx * Math.cos(angle),
            y: cy + ry * Math.sin(angle),
        };
    });

    return positions;
}

// Click on minimap to navigate
minimapCanvas.addEventListener('click', e => {
    if (state.nodes.length === 0) return;
    const rect = minimapCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (minimapCanvas.width / rect.width);
    const y = (e.clientY - rect.top) * (minimapCanvas.height / rect.height);
    const positions = layoutNodes(state.nodes, minimapCanvas.width, minimapCanvas.height);

    let closest = null, minDist = 18;
    state.nodes.forEach(node => {
        const pos = positions[node.id];
        if (!pos) return;
        const d = Math.hypot(pos.x - x, pos.y - y);
        if (d < minDist) { minDist = d; closest = node; }
    });

    if (closest) navigate(closest.id);
});

// ─────────────────────────────────────────────────────────────────
// Rooms Drawer
// ─────────────────────────────────────────────────────────────────
function renderDrawer() {
    roomCount.textContent = state.nodes.length;
    roomsList.innerHTML = '';

    state.nodes.forEach((node, i) => {
        const card = document.createElement('div');
        card.className = 'room-card' + (node.id === state.currentId ? ' active' : '');
        card.dataset.id = node.id;
        card.innerHTML = `
      <img class="room-thumb" src="${node.thumb}" alt="${node.name}" />
      <div class="room-info">
        <div class="room-name">${node.name}</div>
      </div>
      <div class="room-num">${i + 1}</div>
    `;
        card.addEventListener('click', () => {
            navigate(node.id);
            closeDrawer();
        });
        roomsList.appendChild(card);
    });
}

function updateDrawerActive() {
    roomsList.querySelectorAll('.room-card').forEach(card => {
        card.classList.toggle('active', card.dataset.id === state.currentId);
    });
    renderMinimap();
}

function toggleDrawer() { drawer.classList.toggle('closed'); }
function closeDrawer() { drawer.classList.add('closed'); }

// ─────────────────────────────────────────────────────────────────
// Compass
// ─────────────────────────────────────────────────────────────────
function startCompass() {
    if (state.compassTimer) clearInterval(state.compassTimer);
    state.compassTimer = setInterval(() => {
        if (!state.viewer) return;
        try {
            const yaw = state.viewer.getYaw();
            compassNeedle.setAttribute('transform', `rotate(${yaw}, 22, 22)`);
        } catch (_) { }
    }, 80);
}

// ─────────────────────────────────────────────────────────────────
// Controls
// ─────────────────────────────────────────────────────────────────
function toggleAutorotate() {
    state.autoRotate = !state.autoRotate;
    btnAutorotate.classList.toggle('on', state.autoRotate);
    if (state.viewer) {
        try {
            if (state.autoRotate) state.viewer.startAutoRotate(-1.5);
            else state.viewer.stopAutoRotate();
        } catch (_) { }
    }
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => { });
    } else {
        document.exitFullscreen?.().catch(() => { });
    }
}

function onKey(e) {
    if (e.target.tagName === 'INPUT') return;
    const idx = state.nodes.findIndex(n => n.id === state.currentId);
    switch (e.key) {
        case 'ArrowRight': case 'l':
            if (idx >= 0) navigate(state.nodes[(idx + 1) % state.nodes.length].id);
            break;
        case 'ArrowLeft': case 'h':
            if (idx >= 0) navigate(state.nodes[(idx - 1 + state.nodes.length) % state.nodes.length].id);
            break;
        case 'r': case 'R': toggleAutorotate(); break;
        case 'f': case 'F': toggleFullscreen(); break;
        case 'm': case 'M': toggleDrawer(); break;
        case 'Escape': closeDrawer(); break;
    }
}

// ─────────────────────────────────────────────────────────────────
// Screen switching
// ─────────────────────────────────────────────────────────────────
function showTour() {
    uploadScreen.classList.add('hidden');
    tourScreen.classList.remove('hidden');
}
