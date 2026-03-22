import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createGlobe } from './globe.js';
import { MarkerManager } from './markers.js';

async function init() {
    // 1. Cena e Câmera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 35); // Distância inicial

    // 2. Renderizador WebGPU
    let renderer;
    try {
        // No Three.js 0.170.0 (build de webgpu), o renderer principal é WebGPURenderer
        renderer = new THREE.WebGPURenderer({ antialias: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setSize(window.innerWidth, window.innerHeight);
        document.body.appendChild(renderer.domElement);
    } catch (e) {
        console.warn("WebGPURenderer falhou, tentando fallback...", e);
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setPixelRatio(window.devicePixelRatio);
            renderer.setSize(window.innerWidth, window.innerHeight);
            document.body.appendChild(renderer.domElement);
        } catch (e2) {
            document.body.innerHTML = `<div style="color:white; padding: 20px;">
                <h1>Erro de Renderização</h1>
                <p>Nenhum renderizador compatível foi encontrado.</p>
            </div>`;
            return;
        }
    }


    // 3. Iluminação
    // Luz ambiente suave
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.1); // Muito fraca, espaço é escuro
    scene.add(ambientLight);

    // Luz solar (Directional)
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.5);
    sunLight.position.set(50, 20, 30);
    scene.add(sunLight);

    // 4. Globo
    const radius = 10;
    const { mesh: globeGroup, cloudsMesh } = createGlobe(radius);
    scene.add(globeGroup);

    // 5. Controles
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 12; // Zoom in máx
    controls.maxDistance = 60; // Zoom out máx
    controls.enablePan = false; // Não arrastar a terra para fora do centro

    // 6. Marcadores
    const markerManager = new MarkerManager(scene, camera, radius);

    // 7. Resize Handler
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // 8. Loop de Animação
    const clock = new THREE.Clock();

    renderer.setAnimationLoop(() => {
        const delta = clock.getDelta();

        // Atualizar controles
        controls.update();

        // Animar nuvens
        if (globeGroup.userData.update) {
            globeGroup.userData.update(delta);
        }

        // Atualizar marcadores (HTML Overlay)
        markerManager.update();

        // Renderizar
        renderer.render(scene, camera);
    });
}

init();
