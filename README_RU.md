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

- **Интерактивные заставки** — 150-секундная сцена с двумя дирижаблями и 120-секундная сцена с поездом и оленями. В обеих доступны пауза, перемотка, ручная камера, автооблёт и звук.
- **Scene Kit** — начните с [шаблона сцены](scene-kit/scenes/_template.js) и используйте лес, сад, камни и воду из [библиотеки деталей](scene-kit/scenes/lib/).
- **Воксельное моделирование** — создавайте объекты, рельеф и ландшафты из буквенных сеток, PNG, карт высот, планов и PLY. Геометрию можно экспортировать в GLB.
- **Свет и анимация** — настраивайте материалы, частицы, траектории камеры, процедурное движение и [тени отдельных объектов](#тени-по-объектам-и-источникам-света).
- **Инструменты для агентов** — используйте [скилл по созданию сцен](scene-kit/skills/ink-studio-scenes/SKILL.md) и запускайте тот же сборщик моделей через MCP.

## Быстрый старт

Для основного движка нужен Node.js 18 или новее. Для локальной сборки плеера Scene Kit нужен Node.js 22 или новее.

```sh
git clone https://github.com/timoncool/shapeshift-labs-ink-studio.git
cd shapeshift-labs-ink-studio
node cli/ink-studio.js render examples/scene.json --out studio/out/first-scene.png
```

## Использование

Соберите грузовой ящик из готового плана и отрисуйте редактируемую сцену.

```sh
node cli/ink-studio.js model-build vox examples/model-build/crate.json --out studio/out/crate
node cli/ink-studio.js render studio/out/crate/scene.json --out studio/out/crate/render.png
```

Рядом с `scene.json` появятся геометрия `model.glb`, превью `raw.png` и отчёт `model.json`. В [руководстве по моделированию](docs/model-build.ru.md) есть команды для острова, двери по двум PNG, плана склада и облака точек. Там же описано подключение `model_build` к MCP-клиенту.

### Тени по объектам и источникам света

Команда ниже построит сравнение до и после изменения теней. Результат сохраняется в `studio/out/shadows/Courtyard-shadows.png`.

```sh
node examples/tileset-pick/object-shadows-demo.cjs studio/out/shadows
```

## Документация

- [Scene Kit, локальная сборка и управление плеером](scene-kit/README.md)
- [Скилл для агентов и примеры из сцены с дирижаблями](scene-kit/skills/ink-studio-scenes/SKILL.md)
- [Рецепты моделирования и настройка MCP](docs/model-build.ru.md)
- [Справочник CLI и API](docs/reference/index.md)
- [Исходники сцен Inkwell Rebirth](examples/inkwell-rebirth/README.md)
- [Исходники и примеры экспериментального Ink Engine](https://github.com/scostavinicius/shapeshift-labs-ink-studio/tree/b942ab14e4602a29ea1383b6edaa7a999e7cfb6b/engine) для отдельной локальной исследовательской копии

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
