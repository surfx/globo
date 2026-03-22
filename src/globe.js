import * as THREE from 'three';

const TEXTURE_BASE = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/';

export function createGlobe(radius = 10) {
    const globeGroup = new THREE.Group();
    const textureLoader = new THREE.TextureLoader();

    // --- 1. Terra Sólida ---
    const geometry = new THREE.SphereGeometry(radius, 64, 64);
    
    // Carregar texturas
    const albedoMap = textureLoader.load(TEXTURE_BASE + 'earth_atmos_2048.jpg');
    const specularMap = textureLoader.load(TEXTURE_BASE + 'earth_specular_2048.jpg');
    const normalMap = textureLoader.load(TEXTURE_BASE + 'earth_normal_2048.jpg');

    albedoMap.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshPhongMaterial({
        map: albedoMap,
        specularMap: specularMap,
        normalMap: normalMap,
        specular: new THREE.Color(0x333333),
        shininess: 15
    });

    const earthMesh = new THREE.Mesh(geometry, material);
    globeGroup.add(earthMesh);

    // --- 2. Nuvens ---
    const cloudGeometry = new THREE.SphereGeometry(radius * 1.005, 64, 64);
    const cloudMap = textureLoader.load(TEXTURE_BASE + 'earth_clouds_1024.png');
    
    const cloudMaterial = new THREE.MeshLambertMaterial({
        map: cloudMap,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide // Visível de dentro também, se necessário
    });

    const cloudsMesh = new THREE.Mesh(cloudGeometry, cloudMaterial);
    
    // Animação das nuvens (será chamada no loop principal)
    globeGroup.userData.update = (delta) => {
        cloudsMesh.rotation.y += 0.05 * delta; // Rotação lenta das nuvens
    };

    globeGroup.add(cloudsMesh);

    return { mesh: globeGroup, earthMesh, cloudsMesh };
}
