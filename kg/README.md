# 酷狗本地听歌同步用到的离线组件

- `sql-wasm.js` / `sql-wasm.wasm`：sql.js 1.10.3（MIT，见 `LICENSE-sqljs`），在浏览器里解析 SQLite。
- `umc/loader.js` / `umc/um_wasm_bg.wasm`：Project Unlock Music 的酷狗数据库解密模块（MIT + Apache-2.0，见 `umc/LICENSE-*`），取自开源项目 dsh-kugou-music 的 `lib/umc/`。

用法：只读取用户自己电脑上酷狗客户端的 `%APPDATA%\KuGou8\KGMusicV3.db`，解密和解析全部在浏览器本地完成，不上传任何数据。
