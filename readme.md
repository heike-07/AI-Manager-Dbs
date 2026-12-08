# AIGC 数据库管理工具 - Database Manager Tools

**Author: Heike07**

基于 Flask + PostgreSQL 的 ComfyUI 资源台账，用来记录、检索 ComfyUI 的模型与插件。
当前版本提供查询、添加、搜索与 AI 翻译/扩写，暂不提供修改与删除。

## 主界面

![首页](ui1.png)

模型库（表头排序、本页筛选、全库检索、复制路径/链接）：

![模型库](ui2.png)

## 功能

- **统一导航与全站搜索**：任意页面顶栏都可按「模型 / 插件」范围搜索名称。
- **模型库 / 插件库**：分页浏览；点击表头排序；当前页任意字段即时筛选；
  「全库检索」会把全部分页加载到浏览器本地，再跨页筛选、排序（只读，不修改后端）；
  筛选与排序会写入 URL，可收藏或分享；路径、下载链接一键复制；分页窗口 + 跳页。
- **搜索页**：按名称模糊匹配，结果关键词高亮、显示数量，并可在结果内二次筛选/排序；
  模型/插件可切换且保留关键词。
- **添加模型 / 插件**：首页弹窗录入，提交后立即写入 PostgreSQL。
- **AI 翻译与扩写**：调用智谱 GLM-4-Flash，把中文描述翻译成英文提示词或扩写润色。
- **移动端适配**：窄屏下表格自动切换为卡片布局。

## 技术栈

- 后端：Python 3.10、Flask 3、Flask-WTF、psycopg2、ZhipuAI SDK
- 数据库：PostgreSQL
- 前端：Jinja2 模板 + 原生 CSS/JavaScript，无前端构建、无 CDN 依赖

## 项目结构

```
Manager/
├── app.py                  # Flask 应用与路由
├── config.ini              # 数据库配置（本地文件，勿提交）
├── config_exp.ini          # 配置模板
├── GLM4-Flash.key          # 智谱 API Key（本地文件，勿提交）
├── templates/
│   ├── base.html           # 全站布局：导航、全站搜索、flash/toast
│   ├── _macros.html        # 图标、单元格、模型/插件表格、分页宏
│   ├── _search_page.html   # 模型/插件搜索共用页
│   ├── index.html          # 首页与添加弹窗
│   ├── models.html         # 模型库
│   ├── plugins.html        # 插件库
│   ├── search1.html        # 模型搜索
│   ├── search2.html        # 插件搜索
│   └── translate.html      # AI 翻译/扩写
├── static/
│   ├── css/style.css       # 浅色设计系统
│   └── js/app.js           # 搜索、筛选、排序、全库检索、复制、弹窗
├── ui1.png / ui2.png       # 界面截图
└── readme.md
```

## 安装

### 1. 依赖

```shell
pip install flask flask-wtf psycopg2-binary wtforms zhipuai
```

需要本机可用的 PostgreSQL 服务。

### 2. 数据库配置

把 `config_exp.ini` 复制为 `config.ini`，填写 `[database]` 一段：

```ini
[database]
dbname = your_database_name
user = your_username
password = your_password
host = localhost
port = 5432
```

> 当前版本只读取 `[database]`；`[app]`、`[logging]` 为预留配置项，暂未生效。

### 3. API Key

在项目根目录新建 `GLM4-Flash.key`，内容为智谱 API Key（仅一行文本）。

> `config.ini`、`GLM4-Flash.key` 含敏感信息，不要提交到 Git。

### 4. 数据表

应用读取以下两张表（字段名保留中文，注意大小写）：

`模型信息`：`id`、`模型名称`、`模型类型`、`模型部署位置`、`模型所属`、`模型下载地址`、`模型描述`、`模型备注`

`插件信息`：`id`、`插件名称`、`插件部署位置`、`插件下载地址`、`插件所属`、`插件备注`、`安装时间`、`更新时间`

> 列表与搜索模板按 `SELECT *` 的列顺序取值；调整表字段顺序时，需要同步修改 `templates/_macros.html` 中的单元格下标。

## 运行

```shell
python app.py
```

浏览器打开 <http://127.0.0.1:5000>。

> `app.py` 使用 `app.run(debug=True)`，修改模板会自动生效。
> 如果以 `debug=False` 启动，Jinja 模板会缓存在内存中，改完模板需要重启服务。

## 查询技巧

- 按 `/` 聚焦筛选框，按 `Esc` 清空。
- 点击表头排序，再点一次反向。
- 「全库检索」会抓取当前列表的全部分页，再在浏览器本地筛选、排序；数据量很大时首次加载会稍慢。
- 列表页的筛选和排序会写入 URL，例如 `/models?filter=lora&sort=2&dir=asc`，可直接收藏或分享。
- 路径和下载地址右侧的复制图标，能直接复制完整内容。

## 路由说明

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / POST | `/` | 首页；POST 处理模型/插件添加表单 |
| GET | `/models?page=N` | 模型列表，20 条/页 |
| GET | `/plugins?page=N` | 插件列表，20 条/页 |
| GET / POST | `/search1` | 模型搜索，表单字段 `query` |
| GET / POST | `/search2` | 插件搜索，表单字段 `query` |
| GET / POST | `/translate` | AI 翻译/扩写，字段 `query`、`action=translate\|expand` |

## 已知限制

- 不提供修改与删除功能。
- 后端搜索只匹配名称；按类型、所属、路径等跨字段检索由前端「全库检索」完成。
- 插件表中的「插件所属」等字段可能为空，页面显示 `—`。
- 「全库检索」是浏览器端抓取分页快照，不会改变数据库。

## 更新记录

- 2026-12-08：前端重构——统一导航与全站搜索、表头排序、本页筛选、全库检索、URL 记忆、复制、移动端卡片；`app.py` 未改动。
- 2025-01-21：新增 AI 翻译与扩写。

## 贡献

欢迎贡献！请先 fork 本仓库，在新分支上进行开发，完成后提交 Pull Request。
