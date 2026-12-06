# RatioCAD API 演示项目

[English](README.md) | 简体中文

[RatioCAD](https://demo.ratiocad.com/) API 的零依赖集成演示 —— **上传 CAD 模型、解析几何数据、运行 DFM（可制造性设计）检测，并在自己的网站上嵌入可交互 3D 预览器**。

**你可以用它构建：** 3D 打印报价系统、CAD 文件上传与解析流水线、面向电商 / PLM / PDM 的网页 3D 预览、面向零件设计师的可制造性反馈 —— 任何需要在浏览器中**不依赖本地 CAD 内核读取 CAD 几何**的场景。

支持格式：**STEP (.stp/.step) · IGES (.igs/.iges) · STL · 3MF · OBJ · PLY · GLB/glTF**

## 效果预览

| 上传与解析（实时进度 + 3D 预览） | 缩略图画廊 |
|---|---|
| ![上传与解析](docs/screenshots/upload-result.png) | ![缩略图画廊](docs/screenshots/gallery.png) |
| **解析结果**（几何指标 + DFM 检测） | **画廊预览弹窗**（可交互 3D） |
| ![解析结果](docs/screenshots/dfm-detail.png) | ![画廊预览弹窗](docs/screenshots/gallery-preview.png) |

**切片估重**（面向按重量报价的 FDM 估重 —— 传入打印参数，输出估算重量）：

![切片估重](docs/screenshots/slice.png)

**iframe 嵌入配置**（URL 参数 + locale + 实时预览）：

![iframe 嵌入配置](docs/screenshots/embed.png)

## 功能特性

| 能力 | 说明 |
|---|---|
| **CAD 文件解析** | 上传 STEP/IGES/STL/3MF/OBJ/PLY/GLB → 体积、包围盒、表面积、三角面数、水密性、平底面积等几何指标 |
| **DFM 检测** | 按工艺的规则集 —— FDM / SLA / SLS 3D 打印、CNC 机加工、注塑成型、钣金 —— 覆盖壁厚、孔径、悬垂、封闭空腔、拔模角、倒扣等规则，并带材料兼容性阈值 |
| **实时进度** | 轻量轮询接口：分阶段标签（网格化 → GLB 导出 → DFM → 缩略图）、ETA 预计剩余时间、多任务并行跟踪 |
| **缩略图** | 任意已解析模型的 PNG 服务端渲染图 |
| **可嵌入 3D 预览器** | 一个 `<iframe>` 即可 —— 旋转、测量、剖切、壁厚热力图、多件浏览、正交视图、截图；`postMessage` ready/error 事件；URL 参数精简 UI；GLB 走 CDN 边缘缓存，重复预览秒开 |
| **安全设计** | API Key 只存在你的后端；demo 的 Node 代理复刻了推荐的生产架构 |
| **零依赖** | 仅用 Node ≥ 20 内置能力 —— 一个 `server.mjs`，无需 `npm install` |

四个页面模拟真实的第三方集成场景（例如 3D 打印报价系统）：

| 页面 | 演示内容 |
|---|---|
| **上传与解析**（`/`） | Multipart 上传 → **实时进度**（1 秒轮询、阶段标签、ETA）→ 几何指标、DFM 检测摘要、缩略图、一体化 3D 预览。可连续提交多个文件并行跟踪。 |
| **切片估重**（`/slice.html`） | 面向按重量报价的 FDM 打印估重：上传模型并设置打印参数（材料、填充率、壁层数、层高）→ 估算重量（外壳 + 填充 + 支撑 × 材料密度）。相同文件哈希自动复用缓存结果。 |
| **iframe 嵌入配置**（`/embed.html`） | 一个 iframe 把 RatioCAD 预览器嵌入第三方网站：URL 参数（`hide_meta`、`hide_toolbar`、`hide_tools`、`locale`）、高度控制、`postMessage` 事件（`viewer:ready` / `viewer:error`）。 |
| **缩略图画廊**（`/gallery.html`） | 基于你自己已解析任务构建的模型列表：PNG 缩略图、点击弹出 3D 预览对话框（海报图预绘、iframe 池 + 串行预加载 + LRU 淘汰）。 |

## 快速开始

环境要求：**Node.js >= 20**（使用内置 `fetch`，无 npm 依赖 —— 无需 `npm install`）。

<details>
<summary>还没有安装 Node.js？</summary>

1. 从 [nodejs.org](https://nodejs.org/zh-cn) 下载 **LTS** 安装包（≥ 20）安装即可（默认选项即可）。
2. 在终端验证：

   ```bash
   node -v    # 应输出 v20.x 或更新版本
   ```
</details>

```bash
git clone https://github.com/RatioCAD/ratiocad-api-demo.git
cd ratiocad-api-demo
cp .env.example .env      # 然后编辑 .env 填入你的 API Key
node server.mjs           # 或者：npm start
```

打开 http://localhost:8123 上传 STEP / IGES / STL / 3MF / OBJ / PLY / GLB 文件 —— 仓库自带 `sample-cube.stl` 可直接测试。

## 配置

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `8123` | demo 服务器监听端口（仅回环地址） |
| `UPSTREAM` | `https://ratiocad.com` | RatioCAD API 基础地址（托管 API 或你自己的部署） |
| `API_KEY` | — | **必填。** 你的 RatioCAD API Key。仅保存在服务端 —— Node 代理注入，浏览器永远看不到 |
| `VIEWER_ORIGIN` | `https://ratiocad.com` | 预览 iframe 加载的 3D 预览器源地址 |

> demo 服务器复刻了推荐的生产架构：**API Key 保存在你的后端**并由后端代理请求，Key 不会暴露给浏览器代码，也彻底避开 CORS。

## 使用的 API 接口

| 接口 | 用途 |
|---|---|
| `POST /api/v1/upload?process=…&material=…&with_glb=true` | 上传模型并创建解析任务 |
| `GET /api/v1/task/{id}/progress` | 轻量实时进度：`{progress, stage, message, eta_seconds, done}` —— 建议每 ~1 秒轮询 |
| `GET /api/v1/task/{id}` | 任务完成（`done=true`）后获取完整结果（几何指标 + DFM 检测） |
| `GET /api/v1/task/{id}/thumbnail` | 模型 PNG 缩略图 |
| `POST /api/v1/task/{id}/share` | 幂等创建匿名分享 **token** 用于嵌入预览器 |
| `GET /api/v1/tasks` | 你的任务分页列表（画廊页数据源） |
| `GET /api/v1/rules` | 可用 DFM 工艺及兼容材料 |
| `POST /api/v1/slice` | FDM 切片估重：multipart 上传（或传 `file_hash` 免重复上传）+ 打印参数 → 估算打印重量；命中缓存即时返回 |
| `GET /api/v1/slice/{id}` | 轮询切片估重直到 `status` 为 `success` / `failed`，随后读取结果 |
| `DELETE /api/v1/task/{id}` | 删除任务 |

进度 `stage` 顺序：`queued → started → file_ready → geometry_load → tessellate → glb_export → dfm_check → thickness_map → thumbnail → done`。

## 在你的网站上嵌入 3D 预览器

```html
<iframe
  src="https://ratiocad.com/embed.html?token={token}&embed=1&locale=en-US"
  allow="fullscreen"
  width="100%" height="720" style="border:0;border-radius:10px;">
</iframe>
```

- `{token}` 由你的后端调用 `POST /api/v1/task/{task_id}/share` 获取（幂等 + 滑动过期 —— 同一任务始终返回同一 token）。
- iframe 必须带 `allow="fullscreen"`，预览器内的全屏按钮才能工作。
- 用 `hide_meta=1`、`hide_toolbar=1` 或 `hide_tools=fullscreen,measure,…` 精简 UI（工具键：`material/clay/heatmap/wireframe/edges/section/measure/meshes/ortho/view/reset/settings/screenshot/fullscreen`）。
- 监听 `viewer:ready` / `viewer:error` `postMessage` 事件即可知道模型何时渲染完成（`/embed.html` 有完整示例）。
- 生产环境 embed GLB 走 CDN 边缘缓存 —— 同一 token 重复预览秒开。

## 项目结构

```
ratiocad-api-demo/
├── server.mjs          # 零依赖 Node 服务器：静态文件 + API 代理（注入 X-API-Key）
├── public/
│   ├── index.html      # 上传 → 实时进度 → 结果 → 3D 预览
│   ├── slice.html      # FDM 切片估重（面向按重量报价）
│   ├── embed.html      # iframe 嵌入配置 + postMessage 事件
│   └── gallery.html    # 缩略图画廊 + 预览对话框（iframe 池、预加载、LRU）
├── .env.example        # 配置模板
└── package.json        # `npm start` 快捷方式；无依赖
```

## 链接

- 官网：**https://ratiocad.com**
- API 文档：**https://docs.ratiocad.com**
- 支持与反馈：遇到问题或有建议？欢迎联系 **info@ratiocad.com**
- 获取 API Key：在 https://ratiocad.com 注册并在控制台创建

## 许可证

[MIT](LICENSE) © RatioCAD
