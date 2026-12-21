# Harbor 插件市场

Harbor 的官方插件仓库。别人可以提交插件，Harbor 读取根目录的 `catalog.json` 来列出、安装和更新。

插件能用的接口见 [docs/PLUGIN_HOST.md](docs/PLUGIN_HOST.md)。

## 目录

```text
catalog.json
plugins/<id>/
  manifest.json
  index.js
```

`path` 指向插件文件夹。`id`、`name`、`version`、`author`、`description` 必须和这个文件夹里的 `manifest.json` 一致。`author` 必填。`version` 是三段数字，例如 `1.0.0`。

## 提交插件

1. 把插件放进 `plugins/<id>/`。文件夹名要等于清单里的 `id`。
2. 在 `catalog.json` 的 `plugins` 里加一条。
3. 发 Pull Request。

更新已有插件时同时升高 `manifest.json` 和 `catalog.json` 里的 `version`。
