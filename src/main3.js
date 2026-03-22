import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/**
 * Converte coordenadas geográficas em pontos 3D.
 */
function latLonToVector3(lat, lon, radius) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
    );
}

async function init() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0); // Fundo cinza claro

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 30);

    // 1. Renderizadores
    const renderer = new THREE.WebGPURenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    document.body.appendChild(labelRenderer.domElement);

    // 2. Globo Minimalista
    const radius = 10;
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Esfera base branca/cinza
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.99, 64, 64),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })
    );
    globeGroup.add(sphere);

    // Grade (Cinza claro)
    const gridMat = new THREE.LineBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.5 });
    for (let i = -80; i <= 80; i += 20) {
        const points = [];
        for (let j = -180; j <= 180; j += 5) points.push(latLonToVector3(i, j, radius));
        globeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMat));
    }

    // 3. Países e Labels
    const labels = []; // Para controle de visibilidade
    const lineMat = new THREE.LineBasicMaterial({ color: 0xcccccc });
    const brazilLineMat = new THREE.LineBasicMaterial({ color: 0xcccccc }); // Agora igual aos outros
    const stateLineMat = new THREE.LineBasicMaterial({ color: 0x009739, transparent: true, opacity: 0.3 });

    try {
        // A. Carregar Países
        const response = await fetch('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson');
        const data = await response.json();

        data.features.forEach(feature => {
            const { type, coordinates } = feature.geometry;
            const name = feature.properties.NAME;

            const drawPoly = (poly, mat, r) => {
                const vectorPoints = poly.map(p => latLonToVector3(p[1], p[0], r));
                globeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(vectorPoints), mat));
            };

            if (name === 'Brazil') {
                // Não desenhar a borda do país Brasil, pois desenharemos os estados
                // if (type === 'Polygon') coordinates.forEach(p => drawPoly(p, brazilLineMat, radius + 0.01));
                // else if (type === 'MultiPolygon') coordinates.forEach(mp => mp.forEach(p => drawPoly(p, brazilLineMat, radius + 0.01)));
            } else {
                if (type === 'Polygon') coordinates.forEach(p => drawPoly(p, lineMat, radius));
                else if (type === 'MultiPolygon') coordinates.forEach(mp => mp.forEach(p => drawPoly(p, lineMat, radius)));
            }

            // Adicionar nomes principais
            const mainCountries = ['Brazil', 'United States of America', 'China', 'Russia', 'Australia', 'Canada', 'India', 'France', 'Germany', 'South Africa', 'Japan', 'Argentina', 'Mexico', 'Egypt', 'Italy', 'United Kingdom', 'Spain'];
            
            if (mainCountries.includes(name)) {
                // Encontrar o maior polígono para calcular o centro (evita ilhas ou territórios distantes)
                let largestPoly = [];
                let maxPoints = 0;

                if (type === 'Polygon') {
                    largestPoly = coordinates[0];
                } else {
                    coordinates.forEach(polySet => {
                        if (polySet[0].length > maxPoints) {
                            maxPoints = polySet[0].length;
                            largestPoly = polySet[0];
                        }
                    });
                }

                // Calcular média das coordenadas para o centro aproximado
                let sumLat = 0, sumLon = 0;
                largestPoly.forEach(p => {
                    sumLon += p[0];
                    sumLat += p[1];
                });
                const avgLat = sumLat / largestPoly.length;
                const avgLon = sumLon / largestPoly.length;

                const div = document.createElement('div');
                div.className = 'label';
                let labelText = name.toUpperCase();
                if (name === 'Brazil') labelText = 'BRASIL';
                if (name === 'United States of America') labelText = 'USA';
                
                div.textContent = labelText;
                
                const label = new CSS2DObject(div);
                // Posicionamento levemente acima da superfície
                const pos = latLonToVector3(avgLat, avgLon, radius * 1.02);
                label.position.copy(pos);
                globeGroup.add(label);
                labels.push(label);
            }
        });

        // B. Carregar Estados do Brasil
        const resStates = await fetch('https://raw.githubusercontent.com/fititnt/gis-dataset-brasil/master/uf/geojson/uf.json');
        const statesData = await resStates.json();
        
        statesData.features.forEach(feature => {
            const { type, coordinates } = feature.geometry;
            const drawState = (poly) => {
                const vectorPoints = poly.map(p => latLonToVector3(p[1], p[0], radius + 0.005));
                globeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(vectorPoints), stateLineMat));
            };
            if (type === 'Polygon') coordinates.forEach(drawState);
            else if (type === 'MultiPolygon') coordinates.forEach(mp => mp.forEach(drawState));
        });

    } catch (e) { console.error(e); }

    // 4. Controles
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.4;

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        labelRenderer.setSize(window.innerWidth, window.innerHeight);
    });

    const tempV = new THREE.Vector3();
    const cameraDirection = new THREE.Vector3();

    renderer.setAnimationLoop(() => {
        controls.update();

        // Lógica de visibilidade dos nomes
        camera.getWorldDirection(cameraDirection);
        labels.forEach(label => {
            // Vetor da label em relação ao centro do mundo (0,0,0)
            tempV.copy(label.position).normalize();
            // Vetor do centro do mundo para a câmera
            const dot = tempV.dot(camera.position.clone().normalize());
            
            // Se dot > 0.3, o nome está na face "frontal" voltada para a câmera
            label.element.style.visibility = dot > 0.4 ? 'visible' : 'hidden';
        });

        renderer.render(scene, camera);
        labelRenderer.render(scene, camera);
    });
}

init();
