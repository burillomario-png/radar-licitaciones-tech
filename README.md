# radar-licitaciones-tech
Prototipo para explorar, comparar y guardar licitaciones de desarrollo web, software e IA.

## Pruebas automatizadas

Con Node.js y npm instalados, ejecuta desde la raíz del repositorio:

```sh
npm ci
npx playwright install chromium
npm test
```

Playwright abre el prototipo en un servidor local. Las pruebas cubren la búsqueda y los filtros, el límite de presupuesto sin IVA, las fichas, el comparador, el guardado y la vista móvil. Usan expedientes de demostración y no requieren una cuenta ni datos en directo.

Para seleccionar y ejecutar pruebas de forma interactiva, usa `npm run test:ui`.

Si prefieres usar un Chromium ya instalado, indica la ruta de su ejecutable en la variable de entorno `RADAR_CHROMIUM_PATH` antes de ejecutar `npm test`.
