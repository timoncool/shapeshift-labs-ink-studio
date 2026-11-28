# Как собрать редактируемую воксельную модель

[English](model-build.md)

Команда `model-build` превращает исходные данные в сцену Ink Studio. Она также записывает GLB с отдельной сеткой на каждый материал, превью геометрии и отчёт о границах деталей. Для запуска примеров из корня репозитория нужен Node.js 18 или новее.

| Режим | Исходные данные | Пример |
| --- | --- | --- |
| `vox` | Буквенная сетка с цветом для каждой буквы | [Грузовой ящик](../examples/model-build/crate.json) |
| `terrain` | Карта высот в PNG или шум с заданным seed, уровнями воды и цветами | [Остров](../examples/model-build/island.json) |
| `depth` | Цветной спрайт и карта глубины того же размера | [Рельеф двери](../examples/model-build/door.json) |
| `level` | План из клеток или полигональных секторов с высотами пола и стен | [Причальный склад](../examples/model-build/room.json) |
| `splat` | Облако точек или Gaussian splats в PLY с необязательным JSON для настроек | [Цветное облако точек](../examples/model-build/painted-cloud.json) |

```sh
node cli/ink-studio.js model-build vox examples/model-build/crate.json --out studio/out/crate
node cli/ink-studio.js model-build terrain examples/model-build/island.json --out studio/out/island
node cli/ink-studio.js model-build depth examples/model-build/door.json --out studio/out/door
node cli/ink-studio.js model-build level examples/model-build/room.json --out studio/out/room
node cli/ink-studio.js model-build splat examples/model-build/painted-cloud.json --out studio/out/painted-cloud
node cli/ink-studio.js render studio/out/crate/scene.json --out studio/out/crate/render.png
```

`--size <число>` задаёт размер самой длинной стороны в единицах сцены. `--overwrite` позволяет повторно собрать модель в существующую папку. Пути к PNG и PLY внутри рецепта считаются от папки с этим рецептом.

В буквенной сетке точка или пробел обозначают пустую клетку. Символ `/` разделяет строки внутри слоя. `layers` перечисляет слои снизу вверх, а `front` — срезы от переднего к заднему. `cell` задаёт размер блока. Поле `role` у цвета задаёт имя палитры оттенков материала.

Геометрия в `scene.json` представлена объектом `vox`. После правки его сетки или палитры можно сразу повторить рендер. Если меняете входной рецепт и хотите обновить GLB и превью, запустите `model-build` заново.

## Подключение к MCP

Для Claude Code можно вставить в чат готовый запрос.

```text
Установи Ink Studio Scene Kit из https://github.com/timoncool/shapeshift-labs-ink-studio. Клонируй репозиторий и скопируй scene-kit/skills/ink-studio-scenes вместе с папкой references в ~/.claude/skills/. Зарегистрируй для моего проекта локальный stdio MCP-сервер на Node.js, передав абсолютный путь к agent/mcp-server.js и --root с путём к клону. Проверь, что появился model_build и через него собирается examples/model-build/crate.json в studio/out/crate-from-mcp. Напомни перезапустить Claude Code, чтобы он загрузил скилл и сервер.
```

При ручной настройке укажите в MCP-клиенте команду `node /абсолютный/путь/к/ink-studio/agent/mcp-server.js --root /абсолютный/путь/к/ink-studio` и транспорт stdio. `--root` задаёт базу для относительных путей. Передайте инструменту `model_build` следующие параметры.

```json
{
  "engine": "vox",
  "source": "examples/model-build/crate.json",
  "out": "studio/out/crate-from-mcp"
}
```

Опциональные параметры — `size` и `overwrite`. В ответе будут пути к сцене, GLB и превью, а также число блоков и треугольников.

Движки моделирования и MCP-транспорт адаптированы из [ветки l0westbob](https://github.com/l0westbob/shapeshift-labs-ink-studio/tree/4850b82b616376cfe399c5069f964c9877181393).
