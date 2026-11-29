<div align="center">

# Ink Studio + Scene Kit

**Создавайте интерактивные 3D-сцены и заставки для стрима в пиксель-арте.**

[![Лицензия](https://img.shields.io/github/license/timoncool/shapeshift-labs-ink-studio?style=flat-square)](LICENSE)
[![Звёзды](https://img.shields.io/github/stars/timoncool/shapeshift-labs-ink-studio?style=flat-square)](https://github.com/timoncool/shapeshift-labs-ink-studio/stargazers)
[![Последний коммит](https://img.shields.io/github/last-commit/timoncool/shapeshift-labs-ink-studio?style=flat-square)](https://github.com/timoncool/shapeshift-labs-ink-studio/commits/main/)
[![Демо](https://img.shields.io/badge/demo-live-brightgreen?style=flat-square)](https://timoncool.github.io/shapeshift-labs-ink-studio/)

**[English](README.md)** · **Русский**

<a href="https://timoncool.github.io/shapeshift-labs-ink-studio/airship-dock/"><img width="49%" alt="Воздушный причал на закате" src="scene-kit/docs/previews/airship-dock.png"></a>
<a href="https://timoncool.github.io/shapeshift-labs-ink-studio/dusk-train-long/"><img width="49%" alt="Поезд и домик на закате" src="scene-kit/docs/previews/dusk-train-long.png"></a>

[Воздушный причал](https://timoncool.github.io/shapeshift-labs-ink-studio/airship-dock/) · [Поезд и олени на закате](https://timoncool.github.io/shapeshift-labs-ink-studio/dusk-train-long/)

</div>

Ink Studio — инструменты на JavaScript для моделирования 3D-геометрии, запекания в Gaussian splats и анимации в пиксель-арте. В этом форке есть библиотека деталей сцен, браузерный плеер и редакторские инструменты для воксельных моделей через CLI и MCP. Собирайте и рендерите сцены в Node.js или открывайте готовые демо в браузере с WebGPU.

## Возможности

- **Интерактивные заставки** — Две готовые сцены с таймлайном, паузой, ручной камерой, автооблётом и звуком.
- **Scene Kit** — Шаблон, библиотека деталей, запекание и статическая галерея с WebGPU.
- **Инструменты для агентов** — Скилл создания сцен, примеры и локальный MCP-сервер для моделирования.
- **Редактируемые модели** — Пять рецептов для сеток, карт высот, спрайтов, планов и PLY. Экспорт в GLB.
- **Рендер и анимация** — Скульптинг, анимация камер и персонажей, материалы, свет и частицы.

## Быстрый старт

Для основного движка нужен Node.js 18 или новее. Для локальной сборки плеера Scene Kit нужен Node.js 22 или новее.

```sh
git clone https://github.com/timoncool/shapeshift-labs-ink-studio.git
cd shapeshift-labs-ink-studio
node cli/ink-studio.js render examples/scene.json --out studio/out/first-scene.png
```

## Содержание

- [Создание сцены через агента](#создание-сцены-через-агента)
- [Scene Kit и браузерный плеер](#scene-kit-и-браузерный-плеер)
- [Звук и экспорт для OBS](#звук-и-экспорт-для-obs)
- [Подключение MCP-сервера моделирования](#подключение-mcp-сервера-моделирования)
- [Создание редактируемых воксельных моделей](#создание-редактируемых-воксельных-моделей)
- [Первая сцена со скульптингом](#первая-сцена-со-скульптингом)
- [Импорт и обмен 3D-ассетами](#импорт-и-обмен-3d-ассетами)
- [Геометрия и материалы](#геометрия-и-материалы)
- [Анимация, частицы и физика](#анимация-частицы-и-физика)
- [Процедурные миры и редактируемые сцены](#процедурные-миры-и-редактируемые-сцены)
- [Свет, рендер и публикация](#свет-рендер-и-публикация)
- [Живые шоу, музыка и разработка](#живые-шоу-музыка-и-разработка)
- [Экспериментальный Ink Engine](#экспериментальный-ink-engine)

## Создание сцены через агента

Попросите Claude Code или Codex клонировать репозиторий и целиком скопировать папку `scene-kit/skills/ink-studio-scenes` в `~/.claude/skills/` или `~/.codex/skills/` соответственно. Папка `references` должна остаться рядом с `SKILL.md`. Если клиент не подхватил скилл, перезапустите его. Передайте агенту референс, опишите события в петле и попросите превью в браузере перед экспортом. Скилл помогает собрать сцену, а описанный ниже MCP-сервер добавляет воксельное моделирование.

[Скилл создания сцен](scene-kit/skills/ink-studio-scenes/SKILL.md) · [Разбор воздушного причала](scene-kit/skills/ink-studio-scenes/references/airship-workflow.md)

Готовый запрос для агента.

```text
Клонируй https://github.com/timoncool/shapeshift-labs-ink-studio. Установи всю папку scene-kit/skills/ink-studio-scenes вместе с references в каталог скиллов этого клиента. Проверь, что SKILL.md на месте, и скажи, если нужно перезапустить клиент. Прочитай скилл и запусти локальное превью шаблона Scene Kit в браузере.
```

## Scene Kit и браузерный плеер

Установите Node.js 22 или новее и используйте браузер с WebGPU. Выполните команды из корня репозитория. Откройте адрес из вывода сервера, обычно `http://127.0.0.1:4173/`. Публичные демо открываются без локальной сборки.

```sh
cd scene-kit
npm ci --prefix player
node scripts/bake-demo.mjs airship-dock
node scripts/bake-demo.mjs dusk-train-long
node scripts/pages.mjs
node player/serve.mjs
```

Перетаскивайте ползунок для перемотки. На паузе можно рассмотреть кадр, а в ручном режиме — вращать камеру и приближать. «Записать ракурс» сохраняет параметры камеры в JSONL. На GitHub Pages файл скачивается, локальный сервер дописывает запись в `out/camera-views.jsonl`. Параметр `?t=25` задаёт начальный момент, `?camera=manual` включает ручной режим.

Для новой сцены возьмите заготовку, используйте детали из библиотеки и добавьте запись в каталог. Задайте в `INK_STUDIO` абсолютный путь к репозиторию и выполните из `scene-kit` команду `node kit/bake.cjs <scene.js> <seconds> out/<id>/scene.bin`. Положите `still.png` рядом с двоичным файлом, повторите `node scripts/pages.mjs` и опубликуйте содержимое папки `scene-kit/site/` на GitHub Pages.

[Шаблон сцены](scene-kit/scenes/_template.js) · [Библиотека деталей](scene-kit/scenes/lib/) · [Каталог галереи](scene-kit/demos.json)

## Звук и экспорт для OBS

Для сборки звука нужен Python с NumPy и SciPy. Переменная `PYTHON` позволяет выбрать нужный интерпретатор. Для рендера причала в MP4 установите FFmpeg с `libx264` и проверьте доступность WebGPU-адаптера для Node. Выполните команды из `scene-kit`, добавьте MP4 как источник медиа в OBS и включите повтор.

```sh
node scripts/bake-demo.mjs airship-dock --audio
node scenes/airship-dock/render.mjs out/airship-dock/scene.bin out/airship-dock/obs.mp4 out/airship-dock/ambience.wav
```

Для второй сцены запустите `node scripts/bake-demo.mjs dusk-train-long --audio`. Она тоже записывает `ambience.wav`. После сборки звука повторите сборку сайта, чтобы дорожка попала в галерею.

## Подключение MCP-сервера моделирования

Зарегистрируйте локальный сервер с транспортом stdio. Команда `node` принимает аргументы `<абсолютный путь к agent/mcp-server.js> --root <абсолютный путь к репозиторию>`. В клиентах с JSON-конфигурацией добавьте команду и аргументы в `mcpServers`. Перезапустите клиент и вызовите `model_build` с параметрами ниже. Относительные пути считаются от `--root`.

```json
{"engine":"vox","source":"examples/model-build/crate.json","out":"studio/out/crate-from-mcp"}
```

## Создание редактируемых воксельных моделей

Запустите пять примеров из корня репозитория. Каждый рецепт записывает редактируемый scene.json, сетку model.glb, превью raw.png и отчёт model.json. Параметр `--size` задаёт наибольший размер, `--overwrite` позволяет пересобрать модель. Пути внутри рецепта задаются относительно его файла.

```sh
node cli/ink-studio.js model-build vox examples/model-build/crate.json --out studio/out/crate
node cli/ink-studio.js model-build terrain examples/model-build/island.json --out studio/out/island
node cli/ink-studio.js model-build depth examples/model-build/door.json --out studio/out/door
node cli/ink-studio.js model-build level examples/model-build/room.json --out studio/out/room
node cli/ink-studio.js model-build splat examples/model-build/painted-cloud.json --out studio/out/painted-cloud
node cli/ink-studio.js render studio/out/crate/scene.json --out studio/out/crate/render.png
```

## Первая сцена со скульптингом

Сохраните пример в model.js в корне репозитория и выполните `node cli/ink-studio.js render model.js --out studio/out/model.png`. Экспортируемая функция получает инструменты движка и возвращает ID, имя, seed и функцию сборки. Завершайте сборку мира после запекания через `S.bake()`. Из Node.js локальный движок доступен как `require('./index.js').load()`.

```js
module.exports = ({ makeBuilder, makeSculpt, KIT: K }) => ({
  id: 'sculpt-example',
  name: 'Carved stone',
  seed: 7,
  build(seed) {
    const palette = [0x080b10, 0x26313d, 0x566778, 0x9baeb8, 0xe5e9dc, 0x387548, 0x8fc75e];
    const B = makeBuilder(seed, palette);
    const S = K.sculpt(makeSculpt(B));
    const stone = { r: [1, 2, 3, 4] };

    S.ground({ r: [1, 1, 2] }, { rad: 4, res: 0.18 });
    S.box([0, 1.2, 0], [1, 1.2, 1], stone, { res: 0.12 });
    S.ball([0, 1.4, 0.9], 0.65, stone, { neg: true });
    S.ball([0, 2.7, 0], 0.5, { r: [1, 5, 6] }, { res: 0.1 });
    S.bake();

    return B.finish({
      cam: { target: [0, 1.4, 0], dist: 12, pitch: 0.2, yaw: 0.45 },
      detail: 14,
      dither: 0.25,
      radius: 5
    });
  }
});
```

## Импорт и обмен 3D-ассетами

Команда `mesh` позволяет просмотреть геометрию OBJ, glTF или GLB, а `render` — отрисовать её сплатами. `export-glb` экспортирует сцену или сетку. `depth` принимает полутоновый PNG или числовую карту глубины. Через `--image` можно передать совмещённый цветной PNG. Импорт глубины может сохранить сплаты, знаковое поле расстояний и сетку OBJ. Для двустороннего обмена glTF и многослойными растрами используйте `interchange`.

```sh
node cli/ink-studio.js render lab/assets/totem.obj --out studio/out/totem.png
node cli/ink-studio.js export-glb examples/scene.json --out studio/out/scene.glb
```

[Топология сеток](docs/mesh-topology.md) · [Карты глубины](docs/depth-maps.md) · [Обмен ассетами](docs/asset-interchange.md)

## Геометрия и материалы

Сцену можно собрать из `ball`, `box`, `lathe`, `tube`, `ground` и других форм. Знаковые поля расстояний позволяют объединять и вычитать формы. Материалы выбирают ряды оттенков из палитры, а в JSON-сценах роли материала можно привязать к стилю `slate`, `moss` или `ember`. Для пиксельных текстур используйте `TexturedSurface.heightfield`, `sweep` или `grid`. Локальные тексели сохраняют привязку деталей к движущимся жёстким объектам.

[Пример сцены JSON](examples/scene.json) · [Материалы поверхности](docs/surface-materials.md) · [Тексели и покрытие](docs/texel-coverage.md) · [Подгонка формы по ракурсам](docs/turntable-shape.md)

## Анимация, частицы и физика

Точки взгляда и траектории задаются камерными ригами. Метки деформации добавляйте до запекания, если детали должны двигаться под управлением рига. Пулы частиц выделяйте до завершения мира. Подключите частицы к stage и запускайте эмиссию по событиям или заданному seed. Кадровые эффекты подходят для временных сплатов, симуляция с сохранением состояния — для следов или взаимодействия материалов. Проверяйте переходы и стык петли на конкретных отметках времени.

[Камерные риги](docs/camera-rigs.md) · [Таймлайн анимации](docs/animation-timeline.md) · [Риги персонажей](docs/character-rigs.md) · [Слои симуляции](docs/simulation-material-layers.md) · [Анимированные поля сплатов](docs/animated-splat-fields.md)

## Процедурные миры и редактируемые сцены

Используйте `KIT.procedural` для полей, размещения и процедурных композиций. `KIT.sculpt(S)` добавляет операции рисования штрихов и заливки. `KIT.authoring.document` хранит редактируемое описание сцены со стабильными ID, seed и историей отмены. Храните переиспользуемые данные и ассеты отдельно от результатов генерации, чтобы можно было править и повторно запекать сцену.

[Процедурные инструменты](docs/procedural.md) · [Примитивы рисования](docs/drawing-primitives.md) · [Справочник API](docs/reference/index.md)

## Свет, рендер и публикация

Настраивайте отбрасывание и приём теней по объектам и карту теней направленного света. Слои материалов позволяют менять отделку в зависимости от ракурса и проецировать эффекты. Можно добавить отражения, рябь, высотный туман и локальную атмосферу. CLI умеет рендерить и экспортировать без браузера. Для встраивания смотрите инструкции по WebGL2-рендереру и графам WebGPU. Галерея Scene Kit использует отдельный WebGPU-плеер, описанный выше.

```sh
node examples/tileset-pick/object-shadows-demo.cjs studio/out/shadows
```

[Браузерный рендерер](docs/browser-renderer.md) · [Публикация сцен](docs/scene-publishing.md) · [Графы WebGPU](docs/webgpu-graphs.md) · [Сравнение рендеров](docs/render-suite.md) · [Художественные проходы](docs/art-passes.md)

## Живые шоу, музыка и разработка

Signal Room поддерживает маршрутизацию звука, MIDI Clock, Ableton Link, таймкод SMPTE и проекционный мэппинг. CLI для патчей соединяет типизированные порты и показывает выходы этапов. Встроенная звуковая библиотека содержит записи инструментов и примеры исполнения. После правок кода или публичного справочника запустите проверки ниже. Чтобы обновить сгенерированный справочник после изменения интерфейсов, используйте `npm run docs:build`.

```sh
npm run docs:check
npm test
```

[Управление шоу](docs/show-control.md) · [Инструменты для патчей](docs/patch-tooling.md) · [Звуковая библиотека](docs/native-sound-library.md) · [Постобработка звука](docs/audio-post-production.md) · [Игровые сцены Inkwell Rebirth](examples/inkwell-rebirth/README.md)

## Экспериментальный Ink Engine

Чтобы попробовать игровой движок WebGL2, клонируйте исходный форк в отдельную папку и переключитесь на указанный коммит. В нём есть примеры Farol Walk, Arena и Ninho и тесты без графического интерфейса. В основной ветке нашего форка находятся плеер Scene Kit и инструменты моделирования.

```sh
git clone https://github.com/scostavinicius/shapeshift-labs-ink-studio.git ink-engine-research
cd ink-engine-research
git checkout --detach b942ab14e4602a29ea1383b6edaa7a999e7cfb6b
npm --prefix engine ci
npm --prefix engine test
node engine/cli.js play farol-walk --port 4196 --no-open
```

[Исходная версия](https://github.com/scostavinicius/shapeshift-labs-ink-studio/tree/b942ab14e4602a29ea1383b6edaa7a999e7cfb6b/engine)

## Документация

Исходные проекты: [Апстрим Ink Studio](https://github.com/siliconjungle/shapeshift-labs-ink-studio) · [splat-scenes от Regents AI](https://github.com/regents-ai/ash-template/tree/b0782255fa5f738af1b484f00c5f9602da88ace1/skills/splat-scenes) · [Моделирование и MCP от l0westbob](https://github.com/l0westbob/shapeshift-labs-ink-studio/tree/4850b82b616376cfe399c5069f964c9877181393) · [Игровой движок scostavinicius](https://github.com/scostavinicius/shapeshift-labs-ink-studio/tree/b942ab14e4602a29ea1383b6edaa7a999e7cfb6b)

[Справочник Scene Kit](scene-kit/README.md) · [Рецепты моделирования и MCP](docs/model-build.ru.md) · [Справочник API и CLI с поиском](docs/reference/index.md) · [Подробные примеры и справочник апстрима (англ.)](https://github.com/timoncool/shapeshift-labs-ink-studio/blob/0d6d96ff270d99bf05e1da6d9834bb4f670375eb/README.md)

## Другие проекты [@timoncool](https://github.com/timoncool)

| Проект | Описание |
| --- | --- |
| [ScreenSavy.com](https://www.screensavy.com) | Эмбиент-сцены для экранов |
| [VideoSOS](https://github.com/timoncool/videosos) | AI-видеопродакшн в браузере |
| [Bulka](https://github.com/timoncool/Bulka) | Музыкальный лайв-кодинг в браузере |
| [ACE-Step Studio](https://github.com/timoncool/ACE-Step-Studio) | AI-студия для песен, вокала и каверов |
| [Civitai MCP](https://github.com/timoncool/civitai-mcp-ultimate) | API Civitai для MCP-клиентов |

## Авторы и благодарности

- **Nerual Dreming** — [Telegram](https://t.me/nerual_dreming) · [neuro-cartel.com](https://neuro-cartel.com) · [ArtGeneration.me](https://artgeneration.me).
- **siliconjungle** создал [Ink Studio](https://github.com/siliconjungle/shapeshift-labs-ink-studio). Воксельный сборщик и MCP основаны на [работе l0westbob](https://github.com/l0westbob/shapeshift-labs-ink-studio/tree/feature/three-modeling).
- Запекание и плеер Scene Kit используют [splat-scenes от Regents AI](https://github.com/regents-ai/ash-template/tree/b0782255fa5f738af1b484f00c5f9602da88ace1/skills/splat-scenes). Подробности есть в [уведомлениях об авторстве](scene-kit/licenses/).

## Поддержать автора

Если проект помог вам что-то сделать, можно поддержать его развитие. [Все способы поддержки](https://github.com/timoncool/ACE-Step-Studio/blob/master/DONATE.md) · [DonationAlerts](https://dalink.to/nerual_dreming) · [Boosty](https://boosty.to/neuro_art).

## Лицензия

[MIT](LICENSE).
