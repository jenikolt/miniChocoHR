# Источники ресурсов

## Фототекстуры
Все — [Poly Haven](https://polyhaven.com/textures), лицензия CC0 1.0 (общественное достояние, указание авторов не требуется). Версии 1k jpg, подкрашены к палитре и сжаты.

| Исходник | Автор | Где используется |
|---|---|---|
| walnut_veneer_02 | Jenelle van Heerden | `wood_desk`, рельеф всех древесин, часть плашек `floor` |
| black_walnut_veneer_02 | Jenelle van Heerden | `wood_light` |
| rosewood_veneer_02 | Jenelle van Heerden | `wood_dark` |
| oak_veneer_01 | Jenelle van Heerden | плашки `floor` |
| leather_red_02 | Rob Tuytel | рельеф `leather` |
| rough_linen | colormass, Rico Cilliers | `fabric_*` |
| concrete_wall_008 | Dario Barresi, Charlotte Baglioni | `concrete` |
| red_brick | Rob Tuytel | `brick` |
| white_stucco | Amal Kumar | рельеф `plaster`, `wall_upper` |
| dirt | Charlotte Baglioni | `soil` |

Страница ресурса: `https://polyhaven.com/a/ИМЯ`.

## Процедурные текстуры
Паркетная раскладка, обои, вагонка, потолок, ковёр, вафля, глазурь, поток шоколада, фольга, металл, плитка, бумага, картон — собственный код `tools/textures/bake.mjs`.
Графика обёртки и эмблема — `src/world/textures/labels.js`.

Пересборка: `node tools/textures/bake.mjs <папка с исходниками> [имена через запятую]`. Файлы в папке: `имя_Diffuse.jpg`, `имя_nor_gl.jpg`.

## Шрифты
Dela Gothic One, Golos Text, Caveat — пакеты `@fontsource/*`, лицензия SIL OFL 1.1.
