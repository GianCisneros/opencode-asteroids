# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `C`       | Cambiar skin de la nave |

## Skins

El juego incluye 5 skins para la nave, que cambian su silueta, el color del trazo y la llama del propulsor:

| Skin        | Color      |
| ----------- | ---------- |
| CLÁSICA     | Blanco     |
| DELTA       | Cian       |
| DOBLE COLA  | Dorado     |
| LANCETA     | Verde      |
| BUCLE       | Rosa       |

Pulsa `C` para ciclar entre ellas (funciona durante el juego y en la pantalla de game over). La selección se guarda en `localStorage` y se recarga automáticamente al abrir el juego de nuevo. El nombre y color de la skin activa se muestra abajo a la izquierda, y los íconos de vidas usan su color.

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad** (rayo cian): duplica la propulsión durante 5 segundos
- Power-up **Triple Shot** (tres puntos magenta): la nave dispara 3 balas paralelas en línea recta durante 5 segundos
- Power-up **Escudo** (rombo violeta): absorbe los impactos con asteroides y estrellas fugaces durante 8 segundos (cada absorción cuesta 1s de escudo)
- Los asteroides grandes y medianos tienen 15% de probabilidad de soltar un power-up (velocidad, triple shot o escudo, al azar — 1/3 de probabilidad para cada uno)
