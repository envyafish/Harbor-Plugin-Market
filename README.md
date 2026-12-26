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

## 现有插件

- **TMDB** `1.2.2`：按电影和剧集浏览、搜索、翻页，首页有一行热门。库里有的标成「在库」，并打开媒体库详情。可以订阅到 MoviePilot。没有播放地址。需要 API Key。
- **红果短剧 · Happy Capy** `1.2.1`：连接自己的 Happy Capy。地址和密钥使用公共参数 `happycapyDomain`、`happycapyToken`。列表可以翻页和下载，分集不截断。首页有热播、短剧、漫剧、榜单四行。
- **今晚看什么** `1.1.0`：按心情、片长、评分和年代，从自己的媒体库里抽几部没看过的电影或剧集，不满意就换一批，也可以只从某一个媒体库里抽。首页每天推荐几部。按片长挑需要 Harbor 1.7.10。不访问外部网站。
- **豆瓣** `1.3.0`：按电影和剧集榜单浏览、搜索、翻页。库里有的打开媒体库详情。可以按公共参数订阅到 MoviePilot。
- **当季新番** `1.1.0`：按 Bangumi 年份和月份浏览动画。库里有的打开媒体库。可以按公共参数订阅到 MoviePilot。
- **Navidrome** `1.1.0`：连接自己的 Navidrome，浏览和搜索专辑、歌曲、歌手、歌单，支持歌词和整张连续播放，听完会记到服务器的播放次数里。需要 Harbor 1.7.15。
- **网易云音乐** `1.0.0`：直连网易云音乐官方接口，支持扫码与 Cookie 登录、每日推荐、歌单、专辑、歌手、搜索与逐字歌词（需 Harbor 1.7.15+）
- **飞牛音乐** `1.0.0`：直连飞牛 NAS 上的飞牛音乐，填写 NAS 地址和飞牛音乐账号密码即可浏览专辑、歌曲、歌手、歌单，支持搜索、播放和歌词，听完会记到飞牛的最近播放里。需要 Harbor 1.7.15。
