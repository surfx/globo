import * as THREE from 'three';
import { latLonToVector3 } from './utils.js';

const LOCATIONS = [
    // Países
    { name: "Brasil", lat: -14.235, lon: -51.925, type: "country" },
    { name: "Estados Unidos", lat: 37.090, lon: -95.712, type: "country" },
    { name: "China", lat: 35.861, lon: 104.195, type: "country" },
    { name: "Rússia", lat: 61.524, lon: 105.318, type: "country" },
    { name: "Austrália", lat: -25.274, lon: 133.775, type: "country" },
    { name: "Índia", lat: 20.593, lon: 78.962, type: "country" },
    { name: "África do Sul", lat: -30.559, lon: 22.937, type: "country" },
    { name: "França", lat: 46.227, lon: 2.213, type: "country" },
    { name: "Japão", lat: 36.204, lon: 138.252, type: "country" },
    
    // Oceanos
    { name: "Oceano Atlântico", lat: 14.599, lon: -28.673, type: "ocean" },
    { name: "Oceano Pacífico", lat: -8.783, lon: -124.508, type: "ocean" },
    { name: "Oceano Índico", lat: -33.137, lon: 81.826, type: "ocean" },
    
    // Continentes (Centróides aproximados)
    { name: "África", lat: 8.783, lon: 34.508, type: "continent" },
    { name: "Antártida", lat: -82.862, lon: 135.000, type: "continent" }
];

export class MarkerManager {
    constructor(scene, camera, radius, containerId = 'labels-container') {
        this.scene = scene;
        this.camera = camera;
        this.radius = radius;
        this.container = document.getElementById(containerId);
        this.markers = [];
        this.raycaster = new THREE.Raycaster();
        
        this.init();
    }

    init() {
        LOCATIONS.forEach(loc => {
            const pos = latLonToVector3(loc.lat, loc.lon, this.radius);
            
            // Cria o elemento DOM
            const div = document.createElement('div');
            div.textContent = loc.name;
            div.className = `label ${loc.type}`;
            this.container.appendChild(div);

            // Armazena referência
            this.markers.push({
                element: div,
                position: pos, // Posição 3D relativa ao centro (0,0,0)
                data: loc
            });
        });
    }

    update() {
        // Assume que o globo está na origem (0,0,0)
        // Se o globo girar, os pontos devem girar junto. 
        // IMPORTANTE: Como os pontos são calculados estaticamente, eles não acompanham a rotação do Group do globo se não forem filhos dele.
        // Solução: Adicionar objetos 3D invisíveis ao grupo do globo e usar a posição mundial deles.
        
        // Porém, aqui, vamos assumir que o globo NÃO gira sua geometria, mas sim a câmera gira ao redor (OrbitControls).
        // Se o usuário rotacionar o globo em si, precisaremos atualizar a lógica.
        // Com OrbitControls, a câmera se move, o objeto fica parado. Isso simplifica.
        
        // ATUALIZAÇÃO: Se usarmos 'autoRotate' no controls, a camera gira. Se girarmos a mesh, é diferente.
        // Vamos assumir OrbitControls padrão (camera gira).

        const tempV = new THREE.Vector3();

        for (const marker of this.markers) {
            // Copia a posição original
            tempV.copy(marker.position);
            
            // Projeção para coordenadas de tela
            // IMPORTANTE: Precisamos da posição em World Space. Se o globo não foi rotacionado, é igual a local.
            // Se o globo for rotacionado, marker.position precisa ser transformado pela matrixWorld do globo.
            // Como passamos apenas 'scene' aqui, vamos assumir que os markers são filhos da cena ou estáticos.
            // Se o globo girar (auto-rotation), isso vai quebrar.
            // CORREÇÃO: O ideal é que os markers sigam a rotação da Terra se ela girar.
            // Mas com OrbitControls, geralmente a Terra fica parada e a câmera gira.
            
            // Verifica oclusão
            // Raycast da câmera até o ponto
            tempV.project(this.camera);

            const x = (tempV.x * .5 + .5) * this.container.clientWidth;
            const y = (tempV.y * -.5 + .5) * this.container.clientHeight;

            marker.element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
            marker.element.style.zIndex = (-tempV.z * 1000) | 0;

            // Oclusão simples baseada na distância ou produto escalar não basta se tiver zoom.
            // Vamos usar Raycaster para robustez contra a própria Terra.
            
            // Direção: Camera -> Ponto
            const dir = new THREE.Vector3().copy(marker.position).sub(this.camera.position).normalize();
            this.raycaster.set(this.camera.position, dir);
            
            // Intersecta com a Terra? Precisamos da mesh da terra.
            // Para performance, vamos usar uma aproximação matemática simples:
            // O ponto está visível se o ângulo entre (Ponto - CentroTerra) e (Camera - CentroTerra) for < 90 graus?
            // Não, isso é para faces.
            // Teste de Oclusão de Esfera:
            // Distância Camera-Ponto < Distância Camera-Horizonte?
            
            // Melhor abordagem visual simples: Dot Product da Normal do Ponto com Vetor Camera
            // Normal do ponto (em esfera na origem) é normalize(pos).
            // Vetor Camera->Ponto.
            // Se normal dot viewDir < 0, está virado para a câmera?
            // ViewDir = CameraPosition - MarkerPosition
            
            const normal = new THREE.Vector3().copy(marker.position).normalize();
            const viewDir = new THREE.Vector3().copy(this.camera.position).sub(marker.position).normalize();
            const dot = normal.dot(viewDir);

            // Se dot > 0, a face está virada para a câmera (visível, sem considerar curvatura extrema/horizonte)
            // Com margem pequena para bordas
            if (dot > 0.1) {
                marker.element.classList.remove('hidden');
            } else {
                marker.element.classList.add('hidden');
            }
        }
    }
}
