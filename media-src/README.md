# Media sources

Здесь лежат редактируемые исходники медиа, которые **не публикуются** на сайте.

```text
media-src/
  fonts/gardenscregular.ttf
  umni-uni/<page-slug>/        # .drawio, .excalidraw, исходные SVG
  umni-uni-tool/<page-slug>/
```

- Финальные файлы для сайта кладите в `static/img/<section>/<page>/`.
- Имена — латиница, kebab-case, с префиксом `diagram-`, `screenshot-` или
  `photo-`.
- GardensC используется только для заголовков на схемах. Встраивайте шрифт в
  SVG через `@font-face` с base64, чтобы схема не зависела от системы.
- Не ссылайтесь на `D:\UMNI\Posts` или другие внешние каталоги из готовых
  страниц.
