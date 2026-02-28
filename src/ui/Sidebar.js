/**
 * Sidebar — room navigation panel with thumbnails and active state.
 */
export default class Sidebar {
    constructor(rooms, onRoomSelect) {
        this.rooms = rooms;
        this.onRoomSelect = onRoomSelect;
        this.currentRoomId = null;

        this.el = document.getElementById('sidebar');
        this.listEl = document.getElementById('room-list');
        this.toggleBtn = document.getElementById('sidebar-toggle');
        this.closeBtn = document.getElementById('sidebar-close');

        this._render();
        this._bindEvents();
    }

    _render() {
        this.listEl.innerHTML = '';
        this.rooms.forEach((room, index) => {
            const card = document.createElement('div');
            card.className = 'room-card';
            card.dataset.roomId = room.id;
            card.innerHTML = `
        <img class="room-card-thumb" src="${room.thumbnail}" alt="${room.name}" loading="lazy" />
        <div class="room-card-info">
          <div class="room-card-name">${room.icon} ${room.name}</div>
          <div class="room-card-desc">${room.description}</div>
        </div>
        <div class="room-card-number">${index + 1}</div>
      `;
            card.addEventListener('click', () => {
                this.onRoomSelect(room.id);
                this.close();
            });
            this.listEl.appendChild(card);
        });
    }

    _bindEvents() {
        this.toggleBtn.addEventListener('click', () => this.toggle());
        this.closeBtn.addEventListener('click', () => this.close());

        // Close on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.close();
        });
    }

    setActiveRoom(roomId) {
        this.currentRoomId = roomId;
        this.listEl.querySelectorAll('.room-card').forEach((card) => {
            card.classList.toggle('active', card.dataset.roomId === roomId);
        });
    }

    toggle() {
        this.el.classList.toggle('hidden');
    }

    open() {
        this.el.classList.remove('hidden');
    }

    close() {
        this.el.classList.add('hidden');
    }
}
