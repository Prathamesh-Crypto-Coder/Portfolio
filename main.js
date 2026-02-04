import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Configuration
const CONFIG = {
    cameraZ: 15,
    fov: 75,
    near: 0.1,
    far: 1000,
    mouseSensitivity: 0.05,
    floatingSpeed: 0.001,
    particleCount: 3000
};

class App {
    constructor() {
        this.canvasContainer = document.getElementById('canvas-container');
        this.scene = new THREE.Scene();
        // Fog for depth
        this.scene.fog = new THREE.FogExp2(0x000000, 0.02);

        this.camera = new THREE.PerspectiveCamera(CONFIG.fov, window.innerWidth / window.innerHeight, CONFIG.near, CONFIG.far);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

        this.mouse = new THREE.Vector2();
        this.targetRotation = new THREE.Vector2();
        this.raycaster = new THREE.Raycaster();

        this.objects = [];
        this.lightBeams = [];

        this.init();
    }

    init() {
        // Setup Renderer
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.5;
        this.canvasContainer.appendChild(this.renderer.domElement);

        // Setup Camera
        this.camera.position.z = CONFIG.cameraZ;

        // Post Processing (Bloom)
        this.composer = new EffectComposer(this.renderer);
        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
        bloomPass.threshold = 0.2;
        bloomPass.strength = 1.2; // Intense glow
        bloomPass.radius = 0.5;
        this.composer.addPass(bloomPass);

        // Add Lights
        const ambientLight = new THREE.AmbientLight(0x000000, 0.1); // Very dark ambient
        this.scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0x00f3ff, 3, 100);
        pointLight1.position.set(10, 10, 10);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xbc13fe, 3, 100);
        pointLight2.position.set(-10, -10, 10);
        this.scene.add(pointLight2);

        // Add Content
        this.createStars();
        this.createFloatingArtifacts();
        this.createHeroObject();

        // Event Listeners
        window.addEventListener('resize', this.onResize.bind(this));
        document.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('click', this.onClick.bind(this));

        // Start Loop
        this.animate();
    }

    createStars() {
        const geometry = new THREE.BufferGeometry();
        const vertices = [];

        for (let i = 0; i < CONFIG.particleCount; i++) {
            const x = (Math.random() - 0.5) * 200;
            const y = (Math.random() - 0.5) * 200;
            const z = (Math.random() - 0.5) * 200;
            vertices.push(x, y, z);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

        const material = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.08,
            transparent: true,
            opacity: 0.8
        });

        this.stars = new THREE.Points(geometry, material);
        this.scene.add(this.stars);
    }

    createHeroObject() {
        // A complex central ring structure
        const geometry = new THREE.TorusGeometry(3, 0.05, 16, 100);
        const material = new THREE.MeshBasicMaterial({ color: 0x00f3ff, wireframe: true, transparent: true, opacity: 0.3 });
        this.ring1 = new THREE.Mesh(geometry, material);
        this.scene.add(this.ring1);

        const geometry2 = new THREE.TorusGeometry(3.5, 0.02, 16, 100);
        const material2 = new THREE.MeshBasicMaterial({ color: 0xbc13fe, wireframe: true, transparent: true, opacity: 0.3 });
        this.ring2 = new THREE.Mesh(geometry2, material2);
        this.scene.add(this.ring2);
    }

    createFloatingArtifacts() {
        // High quality materials
        const standardMat = new THREE.MeshStandardMaterial({
            color: 0x222222,
            metalness: 1,
            roughness: 0.2,
        });

        const neonMat = new THREE.MeshStandardMaterial({
            color: 0x111111,
            emissive: 0x00f3ff,
            emissiveIntensity: 0.5,
            metalness: 0.8,
            roughness: 0.1
        });

        const geometries = [
            new THREE.IcosahedronGeometry(1.2, 0),
            new THREE.OctahedronGeometry(1.5, 0),
            new THREE.TetrahedronGeometry(1.2, 0),
            new THREE.TorusKnotGeometry(0.8, 0.25, 128, 16)
        ];

        const positions = [
            { x: -6, y: 3, z: -2 },
            { x: 6, y: 4, z: -5 },
            { x: -5, y: -6, z: -5 },
            { x: 5, y: -3, z: 0 },
            // Extra distant objects
            { x: 0, y: 8, z: -10 },
            { x: 0, y: -8, z: -10 }
        ];

        positions.forEach((pos, index) => {
            const isNeon = index % 2 === 0;
            const geom = geometries[index % geometries.length];
            const mesh = new THREE.Mesh(geom, isNeon ? neonMat : standardMat);
            mesh.position.set(pos.x, pos.y, pos.z);

            mesh.userData = {
                initialY: pos.y,
                speed: 0.5 + Math.random() * 0.5,
                offset: Math.random() * Math.PI * 2,
                rotationSpeed: {
                    x: (Math.random() - 0.5) * 0.02,
                    y: (Math.random() - 0.5) * 0.02
                },
                hover: false
            };

            this.scene.add(mesh);
            this.objects.push(mesh);
        });
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.composer.setSize(window.innerWidth, window.innerHeight);
    }

    onMouseMove(event) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        // Interaction with Raycaster
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.objects);

        this.objects.forEach(obj => {
            if (intersects.find(hit => hit.object === obj)) {
                // Hover effect
                document.body.style.cursor = 'pointer';
                obj.userData.hover = true;
                if (obj.material.emissive) obj.material.emissiveIntensity = 2; // Glow up
                else obj.material.color.setHex(0x555555);
            } else {
                obj.userData.hover = false;
                if (obj.material.emissive) obj.material.emissiveIntensity = 0.5;
                else obj.material.color.setHex(0x222222);
            }
        });

        if (intersects.length === 0) {
            document.body.style.cursor = 'default';
        }
    }

    onClick(event) {
        // Spin objects on click
        this.objects.forEach(obj => {
            if (obj.userData.hover) {
                obj.userData.rotationSpeed.x *= 5;
                obj.userData.rotationSpeed.y *= 5;
                // Slowly return to normal speed would be nice, but simple boost is fun
                setTimeout(() => {
                    obj.userData.rotationSpeed.x /= 5;
                    obj.userData.rotationSpeed.y /= 5;
                }, 500);
            }
        });
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        const time = performance.now() * 0.001;

        // Smooth camera movement
        this.targetRotation.x = this.mouse.y * CONFIG.mouseSensitivity;
        this.targetRotation.y = this.mouse.x * CONFIG.mouseSensitivity;

        this.camera.rotation.x += (this.targetRotation.x - this.camera.rotation.x) * 0.05;
        this.camera.rotation.y += (this.targetRotation.y - this.camera.rotation.y) * 0.05;

        // Scroll interaction
        const uiLayer = document.getElementById('ui-layer');
        // Handle case where ui-layer might not be scrollable yet
        let scrollY = 0;
        if (uiLayer) scrollY = uiLayer.scrollTop;

        // Calibrate scroll speed for longer content
        // 0.005 is slower, keeps camera within a reasonable range
        this.camera.position.y = -scrollY * 0.005;

        // Also move Z slightly to create a zoom-out/in feel
        // this.camera.position.z = CONFIG.cameraZ - scrollY * 0.002;

        // Animate Objects
        this.objects.forEach(obj => {
            const hoverMult = obj.userData.hover ? 0.2 : 1;
            obj.position.y = obj.userData.initialY + Math.sin(time * obj.userData.speed + obj.userData.offset) * 0.5 * hoverMult;

            obj.rotation.x += obj.userData.rotationSpeed.x;
            obj.rotation.y += obj.userData.rotationSpeed.y;
        });

        // Hero Ring Animation
        if (this.ring1) {
            this.ring1.rotation.x = time * 0.1;
            this.ring1.rotation.y = time * 0.05;
        }
        if (this.ring2) {
            this.ring2.rotation.x = -time * 0.15;
            this.ring2.rotation.y = time * 0.02;
        }

        // Stars rotation
        this.stars.rotation.y += 0.0001;

        // Use composer for bloom
        this.composer.render();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new App();
});
