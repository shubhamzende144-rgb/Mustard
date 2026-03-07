import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

export class TourEngine {
    constructor(canvasContainer) {
        this.container = canvasContainer;

        // Core Three.js setup
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enableZoom = true;

        // Raycaster for clicking spheres/hotspots
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.nodes = []; // { id, mesh }
        this.edges = []; // { sourceId, targetId, lineMesh }

        this.textureLoader = new THREE.TextureLoader();

        // Resize handler
        window.addEventListener('resize', this.onWindowResize.bind(this), false);

        // Click handler mapping
        this.onNodeClick = null; // Callback for main.js

        this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown.bind(this));

        // Start loop
        this.renderer.setAnimationLoop(this.animate.bind(this));
    }

    // Define layout of nodes in 3D space
    buildGraph(nodeList) {
        // Clean old
        this.nodes.forEach(n => this.scene.remove(n.mesh));
        this.edges.forEach(e => this.scene.remove(e.lineMesh));
        this.nodes = [];
        this.edges = [];

        const radius = 500; // Radius of each panorama sphere
        const distanceMult = 1800; // Distance between spheres

        // Basic layout algorithm (Circular for simplicity)
        const n = nodeList.length;
        nodeList.forEach((nodeData, i) => {
            let x = 0, y = 0, z = 0;

            if (n > 1) {
                const angle = (i / n) * Math.PI * 2;
                x = Math.cos(angle) * distanceMult;
                z = Math.sin(angle) * distanceMult;
                // give a little height variation
                y = (i % 2 === 0 ? 200 : -200);
            }

            this.createNode(nodeData, x, y, z, radius);
        });

        // Draw edges
        nodeList.forEach(nodeData => {
            nodeData.connections.forEach(targetId => {
                // avoid drawing double edges
                const exists = this.edges.find(e =>
                    (e.sourceId === nodeData.id && e.targetId === targetId) ||
                    (e.sourceId === targetId && e.targetId === nodeData.id)
                );
                if (!exists) {
                    this.createEdge(nodeData.id, targetId);
                }
            });
        });
    }

    createNode(nodeData, x, y, z, radius) {
        const geometry = new THREE.SphereGeometry(radius, 60, 40);
        // Invert geometry so texture shows inside out
        geometry.scale(-1, 1, 1);

        const texture = this.textureLoader.load(nodeData.url);
        texture.colorSpace = THREE.SRGBColorSpace;

        const material = new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide, // Seen from inside and outside!
            transparent: true,
            opacity: 1
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);

        // Add user data for raycasting
        mesh.userData = { id: nodeData.id, name: nodeData.name, type: 'node' };

        this.scene.add(mesh);
        this.nodes.push({ id: nodeData.id, mesh, position: new THREE.Vector3(x, y, z) });
    }

    createEdge(sourceId, targetId) {
        const srcNode = this.nodes.find(n => n.id === sourceId);
        const tgtNode = this.nodes.find(n => n.id === targetId);
        if (!srcNode || !tgtNode) return;

        const points = [];
        points.push(srcNode.position);
        points.push(tgtNode.position);

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: 0xd4a853,
            linewidth: 2,
            transparent: true,
            opacity: 0.6
        });

        const line = new THREE.Line(geometry, material);
        this.scene.add(line);
        this.edges.push({ sourceId, targetId, lineMesh: line });
    }

    // Fly exactly into the center of a specific node
    flyToNode(nodeId, onComplete) {
        const targetNode = this.nodes.find(n => n.id === nodeId);
        if (!targetNode) return;

        const targetPos = targetNode.position;

        // Inside a node, we only look around (restrict zoom out so they don't break the illusion)
        this.controls.enableZoom = false;
        this.controls.enablePan = false;

        // Fade up the sphere we are entering, and fade down others slightly for focus
        this.nodes.forEach(n => {
            gsap.to(n.mesh.material, {
                opacity: n.id === nodeId ? 1 : 0.4,
                duration: 1.5,
            });
        });

        gsap.to(this.camera.position, {
            x: targetPos.x,
            y: targetPos.y,
            z: targetPos.z + 0.1, // Offset slightly to avoid gimbal lock 
            duration: 1.5,
            ease: "power2.inOut",
            onUpdate: () => this.controls.target.copy(targetPos),
            onComplete: () => {
                if (onComplete) onComplete();
            }
        });
    }

    // Fly out to see the whole 3D network
    flyToDollhouse() {
        this.controls.enableZoom = true;
        this.controls.enablePan = true;

        // Calculate bounding box of all nodes
        const box = new THREE.Box3();
        this.nodes.forEach(n => {
            box.expandByObject(n.mesh);
        });

        const center = new THREE.Vector3();
        box.getCenter(center);

        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);

        const fov = this.camera.fov * (Math.PI / 180);
        // camera distance
        let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.5;
        if (cameraZ === 0) cameraZ = 3000; // Fallback if 1 node

        // Make all spheres semi-transparent so you can see the network
        this.nodes.forEach(n => {
            gsap.to(n.mesh.material, { opacity: 0.8, duration: 1.5 });
        });

        gsap.to(this.camera.position, {
            x: center.x,
            y: center.y + (maxDim * 0.5), // look slightly down
            z: center.z + cameraZ,
            duration: 2,
            ease: "power3.inOut"
        });

        gsap.to(this.controls.target, {
            x: center.x,
            y: center.y,
            z: center.z,
            duration: 2,
            ease: "power3.inOut"
        });
    }

    onPointerDown(event) {
        if (this.nodes.length === 0) return;

        // Calc mouse vector
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Raycast only node meshes
        const meshes = this.nodes.map(n => n.mesh);
        const intersects = this.raycaster.intersectObjects(meshes);

        if (intersects.length > 0) {
            // Find the specific node touched
            const hitMesh = intersects[0].object;
            if (this.onNodeClick && hitMesh.userData.id) {
                this.onNodeClick(hitMesh.userData.id);
            }
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
