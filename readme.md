<div align="center">

# AIGC 数据库管理工具

**ComfyUI 模型与插件台账 · 本地部署 · 快速检索**

`Python 3.10` · `Flask 3` · `PostgreSQL` · `原生 JavaScript`

[界面预览](#界面预览) · [功能特性](#功能特性) · [快速开始](#快速开始) · [查询技巧](#查询技巧) · [路由说明](#路由说明) · [项目结构](#项目结构)

</div>

---

基于 Flask + PostgreSQL 的本地 Web 工具，用来记录、检索 ComfyUI 的模型与插件。

支持按名称搜索、表头排序、当前页即时筛选、跨页「全库检索」、一键复制路径与下载链接，
也可以调用智谱 GLM-4-Flash 把中文描述翻译成英文提示词。目前不提供修改与删除。

## 界面预览

### 首页

![首页](docs/screenshots/home.png)

统一导航、全站搜索与功能入口；Hero 区域可直接在「模型 / 插件」之间切换搜索范围。

### 模型库

![模型库](docs/screenshots/models.png)

分页浏览 20 条/页，点击表头排序，当前页任意字段即时筛选；路径与下载地址可一键复制。

### 全库检索

![全库检索](docs/screenshots/models-full-search.png)

点击「全库检索」后，全部分页会被加载到浏览器本地，实现跨页筛选与排序；
结果带来源页码，整个过程只读，不会修改数据库。

### 插件库

![插件库](docs/screenshots/plugins.png)

支持按安装时间、更新时间排序，备注过长时可折叠展开。

### 模型搜索

![模型搜索](docs/screenshots/search-model.png)

按名称模糊匹配，结果关键词高亮，并可在结果内二次筛选、排序。

### 插件搜索

![插件搜索](docs/screenshots/search-plugin.png)

交互与模型搜索一致；切换模型 / 插件时会保留关键词。

### AI 翻译与扩写

![AI 翻译与扩写](docs/screenshots/translate.png)

调用 GLM-4-Flash，把中文描述翻译成英文提示词，或扩写润色。

### 移动端

<p align="center">
  <img src="docs/screenshots/mobile-models.png" width="300" alt="移动端模型库">
</p>

窄屏下表格自动切换为卡片布局，390px 宽度下无横向滚动。

## 功能特性

- **全站搜索**：顶栏可随时按「模型 / 插件」范围搜索名称，任何页面都能直接搜索。
- **表格检索**：表头排序、当前页任意字段筛选、分页窗口与跳页、筛选/排序写入 URL。
- **全库检索**：一次点击加载全部分页，在浏览器本地完成跨页筛选和排序；只读快照，不改后端。
- **复制与打开**：路径、下载链接一键复制，下载地址可直接在新窗口打开。
- **添加记录**：首页弹窗录入模型 / 插件，提交后立即写入 PostgreSQL。
- **AI 翻译与扩写**：中文描述一键翻译为英文提示词，或扩写润色。
- **响应式布局**：桌面表格，移动端卡片。

## 快速开始

### 1. 环境

- Python 3.10+
- PostgreSQL

```bash
pip install flask flask-wtf psycopg2-binary wtforms zhipuai
```

### 2. 配置数据库

复制 `config_exp.ini` 为 `config.ini`，填写 `[database]`：

```ini
[database]
dbname = your_database_name
user = your_username
password = your_password
host = localhost
port = 5432
```

> 当前版本只读取 `[database]`；`[app]`、`[logging]` 为预留配置项，暂未生效。

### 3. 配置 API Key

在项目根目录新建 `GLM4-Flash.key`，内容为智谱 API Key（单行）。

> `config.ini`、`GLM4-Flash.key` 含敏感信息，请勿提交到 Git。

### 4. 数据表

`模型信息`：`id`、`模型名称`、`模型类型`、`模型部署位置`、`模型所属`、`模型下载地址`、`模型描述`、`模型备注`

`插件信息`：`id`、`插件名称`、`插件部署位置`、`插件下载地址`、`插件所属`、`插件备注`、`安装时间`、`更新时间`

> 模板按 `SELECT *` 的列顺序取值；调整字段顺序时，需要同步修改 `templates/_macros.html`。

### 5. 启动

```bash
python app.py
```

浏览器打开 <http://127.0.0.1:5000>。

`app.py` 使用 `debug=True`，修改模板会自动生效；如果以 `debug=False` 启动，Jinja 模板会缓存在内存中，改完模板需要重启服务。

## 查询技巧

| 操作 | 说明 |
| --- | --- |
| <kbd>/</kbd> | 聚焦筛选框 |
| <kbd>Esc</kbd> | 清空筛选 |
| 点击表头 | 排序，再点一次反向 |
| 「全库检索」 | 抓取全部分页后在本地筛选、排序；数据量大时首次加载稍慢 |
| `?filter=lora&sort=2&dir=asc` | 筛选 / 排序写入 URL，可收藏或分享 |
| 右侧复制图标 | 复制完整路径或下载链接 |

## 项目结构

```text
Manager/
├── app.py                     # Flask 应用与路由
├── config.ini                 # 数据库配置（本地文件，勿提交）
├── config_exp.ini             # 配置模板
├── GLM4-Flash.key             # 智谱 API Key（本地文件，勿提交）
├── docs/screenshots/          # README 截图
├── templates/
│   ├── base.html              # 全站布局：导航、全站搜索、flash/toast
│   ├── _macros.html           # 图标、单元格、模型/插件表格、分页宏
│   ├── _search_page.html      # 模型/插件搜索共用页
│   ├── index.html             # 首页与添加弹窗
│   ├── models.html            # 模型库
│   ├── plugins.html           # 插件库
│   ├── search1.html           # 模型搜索
│   ├── search2.html           # 插件搜索
│   └── translate.html         # AI 翻译/扩写
├── static/
│   ├── css/style.css          # 浅色设计系统
│   └── js/app.js              # 搜索、筛选、排序、全库检索、复制、弹窗
└── readme.md
```

## 路由说明

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / POST | `/` | 首页；POST 处理模型 / 插件添加表单 |
| GET | `/models?page=N` | 模型列表，20 条/页 |
| GET | `/plugins?page=N` | 插件列表，20 条/页 |
| GET / POST | `/search1` | 模型搜索，表单字段 `query` |
| GET / POST | `/search2` | 插件搜索，表单字段 `query` |
| GET / POST | `/translate` | AI 翻译 / 扩写，字段 `query`、`action=translate` 或 `expand` |

## 已知限制

- 不提供修改与删除功能。
- 后端搜索只匹配名称；按类型、所属、路径等跨字段检索由前端「全库检索」完成。
- 插件表中的「插件所属」等字段可能为空，页面显示 `—`。
- 「全库检索」是浏览器端的分页快照，数据变更后刷新页面才会更新。

## 更新记录

- 2026-12-08：前端重构——统一导航与全站搜索、表头排序、当前页筛选、全库检索、URL 记忆、复制、移动端卡片；README 与全页截图更新；`app.py` 未改动。
- 2025-01-21：新增 AI 翻译与扩写。

<div align="center">

Author [@heike07](https://github.com/heike-07)

</div>
