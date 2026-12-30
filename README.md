# basic_hccl

**大话集合通信** 14 课在线学习站点与课程内容。

- 在线阅读：<https://chenyizhuohw.github.io/basic_hccl/>
- GitHub 仓库：<https://github.com/chenyizhuohw/basic_hccl>

## 欢迎 Star 与反馈

如果这个项目对你有帮助，欢迎给仓库点一个 **Star** ⭐；也欢迎通过 [Issues](https://github.com/chenyizhuohw/basic_hccl/issues) 提出问题、纠错或建议。你的 Star 和反馈都是对项目持续更新的支持。

## 功能

- **首页**：课程介绍、学习路线、14 课卡片导航
- **阅读**：保留原课程 HTML 与交互演示，课程页增加顶部导航、上一课 / 下一课切换
- **搜索**：构建时生成全文索引，浏览器本地检索，支持中文、英文、多关键词，结果带命中片段高亮
- **响应式**：手机、平板、桌面均可阅读
- **零依赖**：站点是纯静态文件，无需服务端

## 目录结构

```text
.
├── courses/                 # 大话集合通信原始课程（14 课 HTML + 总览）
│   ├── 00_总览_14课导航与主题对照.md
│   ├── lesson01/
│   └── ...
├── web/                     # 首页 / 课程页增强样式与脚本
│   ├── home.css
│   ├── home.js
│   └── lesson.css
├── scripts/
│   └── build.mjs            # 构建脚本
├── docs/                    # GitHub Pages 站点（构建产物）
│   ├── index.html
│   ├── search-index.json
│   └── lessons/01/index.html
└── README.md
```

## 本地预览

```bash
python3 -m http.server 8000 -d docs
# 打开 http://localhost:8000/
```

## 重新构建

课程 HTML 更新后，修改 `courses/` 下对应文件，然后：

```bash
node scripts/build.mjs
```

脚本会：

1. 读取 `courses/lessonNN/*.html`，提取标题、简介、时长、分类
2. 生成 `docs/lessons/NN/index.html`，注入顶部导航与上下课切换
3. 提取每课正文，生成 `docs/search-index.json`
4. 生成首页 `docs/index.html`、404 页与静态资源

## 搜索说明

- 首页搜索框按 `/` 可快速聚焦，`Esc` 清空
- 支持 URL 参数：`?q=AllReduce`、`?focus=search`
- 搜索索引为构建时生成，页面首次搜索时加载；所有匹配与高亮在浏览器本地完成

## GitHub Pages

站点发布目录为 `main` 分支的 `/docs`。仓库 Settings → Pages 中设置：

- Source：Deploy from a branch
- Branch：`main`
- Folder：`/docs`

## 课程来源

课程内容整理自 [hccl-learning](https://gitcode.com/chenyizhuo/hccl-learning)，仅供学习交流；接口、参数与实现细节请以对应版本的官方文档和源码为准。
