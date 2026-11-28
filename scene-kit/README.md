# Ink Studio Scene Kit

[English](README.en.md)

Инструменты для создания и публикации процедурных 3D-сцен в пиксель-арте. Сцены пишутся на JavaScript, запекаются в Gaussian splats и воспроизводятся в браузере через WebGPU.

[Открыть интерактивные демо](https://timoncool.github.io/shapeshift-labs-ink-studio/) · [Прочитать скилл](skills/ink-studio-scenes/SKILL.md) · [Разобрать воздушный причал](skills/ink-studio-scenes/references/airship-workflow.md)

| Раздел | Содержимое |
| --- | --- |
| [Плеер](player/) | Шкала времени, пауза, автооблёт, ручное вращение и зум. Запись ракурса локально и скачивание ракурса на Pages. |
| [Библиотека](scenes/lib/) | Контекст и роли палитры, лес и растительность, камни, сад, вода. |
| [Сцены](scenes/) | Воздушный причал, 120-секундная заставка с поездом и оленями, стрим-заставки, небольшие примеры использования деталей. |
| [Запекание](kit/) | Записывает сцену и движение в компактный двоичный файл, делает кадры и сравнивает результат с рендером движка. |
| [Скилл](skills/ink-studio-scenes/) | Порядок работы над сценой, рецепты и проверенные решения по камере, анимации, освещению и звуку. |

## Запуск и сборка

Нужны Node.js 22+, npm и браузер с WebGPU. Для синтеза звука нужны Python, NumPy и SciPy. Для кадра через `scenes/airship-dock/render.mjs` нужен доступный Node WebGPU-адаптер, для экспорта видео ещё и FFmpeg с `libx264`. Браузерное демо доступно по ссылке без локальной сборки.

Из каталога `scene-kit` установите зависимости плеера.

```sh
npm ci --prefix player
node scripts/bake-demo.mjs brain-on-air
node scripts/pages.mjs
node player/serve.mjs
```

Сервер откроет галерею на `http://127.0.0.1:4173/`. Чтобы собрать причал или поезд, передайте `airship-dock` или `dusk-train-long` вместо `brain-on-air`. Для синтеза звука подготовьте окружение, в котором доступны NumPy и SciPy, и передайте `--audio`.

```sh
node scripts/bake-demo.mjs airship-dock --audio
node scripts/bake-demo.mjs dusk-train-long --audio
node scripts/pages.mjs
```

Можно указать другую папку движка через `INK_STUDIO`. Без этой настройки используется корень форка. Для собственной сцены начните с [заготовки](scenes/_template.js). Добавьте запись в [каталог](demos.json), запеките сцену через `node kit/bake.cjs <сцена.js> <секунды> out/<id>/scene.bin` и положите рядом `still.png`. Затем соберите статический сайт через `node scripts/pages.mjs`. Для команд `kit` задавайте `INK_STUDIO` явно. Сборщик принимает каталоги входа и выхода как позиционные аргументы.

### Управление

- Перетащите ползунок или используйте клавиши на нём. Пауза позволяет точно осмотреть кадр.
- В ручном режиме перетаскивайте кадр мышью, приближайте колесом. Также работают стрелки и `+` / `−`.
- Нажмите «Записать ракурс». На Pages скачивается JSONL. При локальном запуске запись добавляется в `out/camera-views.jsonl`. Запись содержит углы, дистанцию и точку взгляда.
- Ссылки `?t=25` и `?camera=manual` задают начальный момент и режим камеры.

## Происхождение

Движок основан на [Ink Studio от siliconjungle](https://github.com/siliconjungle/shapeshift-labs-ink-studio/tree/8e4b878322fce7d377a208d7ca31574eac72cea9). В библиотеке есть адаптации деталей из Hush Wood, The Garden, Last Transmission и Watcher. Бейкер, базовый рендерер плеера и разбор формата происходят из [splat-scenes от Regents AI](https://github.com/regents-ai/ash-template/tree/b0782255fa5f738af1b484f00c5f9602da88ace1/skills/splat-scenes).

Лицензия дополнений — [MIT](LICENSE). Уведомления исходных авторов лежат в [licenses](licenses/). Браузерный рендерер использует vgpu, лицензии зависимостей копируются при сборке сайта.
