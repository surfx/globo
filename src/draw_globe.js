import * as THREE from 'three';

/**
 * Converte coordenadas geográficas em pontos 3D na esfera.
 */
function latLonToVector3(lat, lon, radius) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const x = -radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.sin(theta);

    return new THREE.Vector3(x, y, z);
}

/**
 * Cria a grade de meridianos e paralelos.
 */
function createGrid(radius) {
    const group = new THREE.Group();
    const material = new THREE.LineBasicMaterial({ color: 0x004444, transparent: true, opacity: 0.3 });

    // Círculos horizontais (Latitudes)
    for (let lat = -80; lat <= 80; lat += 20) {
        const points = [];
        for (let lon = -180; lon <= 180; lon += 5) {
            points.push(latLonToVector3(lat, lon, radius));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        group.add(new THREE.Line(geometry, material));
    }

    // Círculos verticais (Longitudes)
    for (let lon = -180; lon < 180; lon += 30) {
        const points = [];
        for (let lat = -90; lat <= 90; lat += 5) {
            points.push(latLonToVector3(lat, lon, radius));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        group.add(new THREE.Line(geometry, material));
    }

    return group;
}

/**
 * Carrega GeoJSON e desenha os países com linhas.
 */
async function createCountriesLines(radius) {
    const countriesGroup = new THREE.Group();
    const material = new THREE.LineBasicMaterial({ color: 0x00ffcc });

    try {
        const response = await fetch('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson');
        const data = await response.json();

        data.features.forEach(feature => {
            const { type, coordinates } = feature.geometry;
            const properties = feature.properties;

            // Filtra o Brasil para não desenhar o contorno do país, já que vamos desenhar os estados
            // Verifica várias propriedades comuns em GeoJSONs de países
            if (properties.NAME === 'Brazil' || properties.name === 'Brazil' || properties.ADM0_A3 === 'BRA') {
                return; 
            }

            if (type === 'Polygon') {
                coordinates.forEach(poly => {
                    drawPoly(poly, countriesGroup, material, radius);
                });
            } else if (type === 'MultiPolygon') {
                coordinates.forEach(multiPoly => {
                    multiPoly.forEach(poly => {
                        drawPoly(poly, countriesGroup, material, radius);
                    });
                });
            }
        });
    } catch (err) {
        console.error("Erro ao carregar países:", err);
    }

    return countriesGroup;
}

function drawPoly(points, group, material, radius) {
    const vectorPoints = points.map(p => latLonToVector3(p[1], p[0], radius));
    const geometry = new THREE.BufferGeometry().setFromPoints(vectorPoints);
    const line = new THREE.Line(geometry, material);
    group.add(line);
}

/**
 * Carrega GeoJSON dos estados do Brasil e desenha com linhas.
 */
async function createBrazilStatesLines(radius) {
    const statesGroup = new THREE.Group();
    const material = new THREE.LineBasicMaterial({ color: 0x00ffcc }); // Verde padrão (Cyan) igual aos países

    const urls = [
        'https://raw.githubusercontent.com/fititnt/gis-dataset-brasil/master/uf/geojson/uf.json',
        'https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/brazil-states.geojson',
        'https://raw.githubusercontent.com/tbrugz/geodata-br/master/geojson/geojs-100-uf.json'
    ];

    let data = null;
    for (const url of urls) {
        try {
            console.log(`Tentando carregar estados de: ${url}`);
            const response = await fetch(url);
            if (response.ok) {
                data = await response.json();
                console.log("Estados do Brasil carregados com sucesso!");
                break;
            }
        } catch (err) {
            console.warn(`Falha ao carregar de ${url}:`, err);
        }
    }

    if (!data) {
        console.error("Não foi possível carregar os estados do Brasil de nenhuma fonte.");
        return statesGroup;
    }

    try {
        data.features.forEach(feature => {
            const geometry = feature.geometry;
            if (!geometry) return;

            const { type, coordinates } = geometry;
            // Um pouco acima do raio normal para evitar z-fighting com as linhas dos países
            const r = radius * 1.002; 

            if (type === 'Polygon') {
                coordinates.forEach(poly => {
                    drawPoly(poly, statesGroup, material, r);
                });
            } else if (type === 'MultiPolygon') {
                coordinates.forEach(multiPoly => {
                    multiPoly.forEach(poly => {
                        drawPoly(poly, statesGroup, material, r);
                    });
                });
            }
        });
    } catch (err) {
        console.error("Erro ao processar geometria dos estados:", err);
    }

    return statesGroup;
}

export async function createDrawnGlobe(radius) {
    const mainGroup = new THREE.Group();

    // 1. Grade
    const grid = createGrid(radius);
    mainGroup.add(grid);

    // 2. Países (Linhas)
    const countriesPromise = createCountriesLines(radius);

    // 3. Estados do Brasil (Linhas)
    const brazilStatesPromise = createBrazilStatesLines(radius);

    const [countries, brazilStates] = await Promise.all([countriesPromise, brazilStatesPromise]);
    
    mainGroup.add(countries);
    mainGroup.add(brazilStates);

    // 4. Esfera de base (quase invisível) para dar volume
    const sphereGeo = new THREE.SphereGeometry(radius * 0.99, 64, 64);
    const sphereMat = new THREE.MeshBasicMaterial({ 
        color: 0x000000, 
        transparent: true, 
        opacity: 0.5 
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    mainGroup.add(sphere);

    return mainGroup;
}
