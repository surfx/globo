import { Vector3, MathUtils } from 'three';

/**
 * Converte Latitude e Longitude para um Vector3 na superfície de uma esfera.
 * @param {number} lat - Latitude em graus (-90 a 90)
 * @param {number} lon - Longitude em graus (-180 a 180)
 * @param {number} radius - Raio da esfera
 * @returns {Vector3}
 */
export function latLonToVector3(lat, lon, radius) {
    const phi = MathUtils.degToRad(90 - lat);
    const theta = MathUtils.degToRad(lon + 180); // Ajuste para alinhar com textura padrão

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = (radius * Math.sin(phi) * Math.sin(theta));
    const y = (radius * Math.cos(phi));

    return new Vector3(x, y, z);
}
