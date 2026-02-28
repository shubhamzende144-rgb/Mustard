# Mustard — 3D Virtual Hotel Tour Builder

Mustard is an immersive, high-end 3D virtual tour builder for hotels. It allows you to transform standard 2:1 equirectangular panoramic images into a fully interactive, walkable virtual experience.

## ✨ Features

- **Instant Tour Creation**: Simply upload your 360° panoramas to generate a tour in seconds.
- **Node-Based Navigation**: Each photo becomes a "viewpoint." Click on animated floor hotspots to "walk" between rooms.
- **Live Minimap**: A dynamic node-link graph showing all viewpoints and connections.
- **Premium UI**: Sleek dark theme with gold accents, glassmorphism, and smooth animations.
- **Interactive Controls**: Drag to look 360°, zoom, auto-rotate, and full-screen support.
- **Real-time Compass**: Tracks your orientation within the 3D space.
- **Responsive Design**: Works beautifully across desktop and mobile devices.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) installed on your system.

### Installation

1. Clone the repository:
   ```bash
   git clone git@github.com:vedantbhamare71011-byte/Mustard.git
   cd Mustard
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser to `http://localhost:5173`.

## 📸 How to Use

1. **Upload**: Drag and drop your 2:1 ratio panoramic images (equirectangular JPG/PNG) onto the upload screen.
2. **Explore**:
   - **Click-and-drag** to look around the virtual room.
   - **Scroll** to zoom in and out.
   - **Click the pulsing gold arrows** on the floor to move to the next viewpoint.
   - **Use the Room Sidebar (M)** or the **Minimap** to jump directly to any location.
3. **Controls**:
   - `R` — Toggle Auto-Rotation
   - `F` — Toggle Fullscreen
   - `M` — Toggle Rooms Sidebar
   - `Arrow Keys` — Navigate between viewpoints

## 🛠️ Built With

- **[Pannellum](https://pannellum.org/)**: Realistic 360° panorama rendering.
- **Vanilla JavaScript & CSS**: Performance-focused, lightweight core.
- **Vite**: Ultra-fast frontend tooling and development server.

## 📄 License

This project is licensed under the MIT License.
