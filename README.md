# Globo Terrestre WebGPU

![Visão Geral](./assets/index.png)

Este projeto exibe diferentes visualizações de globos terrestres interativos em 3D usando **WebGPU** (via Three.js `WebGPURenderer`).

## Pré-requisitos

1.  Um navegador com suporte a WebGPU (Chrome 113+, Edge, Firefox Nightly).
2.  Um servidor local para servir os arquivos (devido às restrições de segurança de módulos ES e WebGPU).

## Como Rodar

Você pode usar qualquer servidor estático simples. Exemplos:

### Opção 1: VS Code Live Server
Se estiver usando o VS Code, instale a extensão "Live Server" e clique em "Go Live" no `index.html`.

### Opção 2: Python
Abra o terminal na pasta do projeto e execute:
```bash
python -m http.server
```
Acesse `http://localhost:8000` no navegador.

### Opção 3: Node.js (http-server)
```bash
npx http-server .
```

## Visualizações Disponíveis

Este repositório contém diferentes implementações e estilos de globo terrestre.

### 1. Globo Realista (`index.html` e `index2.html`)
Um globo texturizado com mapas de cor, especular e normal para realismo, incluindo camada de nuvens animadas e rótulos HTML.

![Mapa Realista](./assets/mapa_realista.png)

### 2. Globo Vetorial (`index3.html`)
Uma representação estilizada "wireframe" com linhas de grade, contornos de países em ciano e **destaque para os estados do Brasil** (também em ciano). Focado em estética tecnológica/futurista.

![Globo Vetorial](./assets/globo_vetorial.png)

### 3. Mapa Minimalista (`index4.html`)
Uma versão limpa e monocromática, ideal para interfaces modernas. Inclui contornos de países simplificados e rótulos CSS 2D para os principais países (incluindo **Brasil** com estados e **USA**).

![Mapa Minimalista](./assets/mapa_minimalista.png)

*(Nota: A imagem `index.png` na pasta assets refere-se à visão geral do projeto)*

## Funcionalidades

-   **WebGPU Render:** Renderização de alta performance usando a nova API gráfica da web.
-   **Texturas PBR:** Mapas de cor, especular e normal para realismo (nos modos realistas).
-   **GeoJSON:** Renderização de fronteiras de países e estados baseada em dados reais (nos modos vetoriais).
-   **Nuvens:** Camada de nuvens com animação independente.
-   **Rótulos:** Nomes de países e oceanos sobrepostos em HTML que acompanham a rotação e respeitam a oclusão (somem quando vão para trás do globo).
-   **Controles:** Zoom e rotação com mouse/touch.

## Estrutura de Arquivos

-   `src/main.js` / `src/globe.js`: Lógica do globo realista.
-   `src/main2.js` / `src/draw_globe.js`: Lógica do globo vetorial (linhas).
-   `src/main3.js`: Lógica do mapa minimalista.
-   `src/markers.js`: Gerenciamento dos rótulos e cálculo de visibilidade.
-   `assets/`: Imagens e capturas de tela do projeto.
