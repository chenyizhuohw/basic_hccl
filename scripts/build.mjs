#!/usr/bin/env node
/**
 * 构建“大话集合通信”GitHub Pages 站点。
 *
 *   node scripts/build.mjs
 *
 * 输入：courses/ 下的 14 课 HTML、web/ 下的样式与脚本
 * 输出：docs/（可直接作为 GitHub Pages 的 /docs 目录发布）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COURSES_DIR = path.join(ROOT, 'courses');
const WEB_DIR = path.join(ROOT, 'web');
const DOCS_DIR = path.join(ROOT, 'docs');

const REPO_URL = 'https://github.com/chenyizhuohw/basic_hccl';
const SITE_URL = 'https://chenyizhuohw.github.io/basic_hccl/';
const COURSE_SOURCE_URL = 'https://gitcode.com/chenyizhuo/hccl-learning';
const SITE_TITLE = '大话集合通信 · 14 课 HCCL 集合通信入门';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function decodeEntities(value) {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function stripTags(value) {
  return String(value).replace(/<[^>]*>/g, ' ');
}

function collapse(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

function htmlToText(value) {
  return collapse(decodeEntities(stripTags(value)));
}

function pad(number) {
  return String(number).padStart(2, '0');
}

function extractMetaSpans(html) {
  const metaMatch = html.match(/<div class="meta">([\s\S]*?)<\/div>/i);
  if (!metaMatch) return [];
  return [...metaMatch[1].matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)].map((match) =>
    htmlToText(match[1])
  );
}

function extractDuration(metaText) {
  const match = metaText.match(/(\d+)\s*(?:min|分钟)/i);
  return match ? `${match[1]} min` : '';
}

function extractCategory(spans) {
  for (const span of spans) {
    const match = span.match(/(?:分类|难度)\s*[：:]\s*(.+)$/);
    if (match) return match[1].trim();
  }
  return '';
}

function extractContentText(html) {
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
  let content = mainMatch ? mainMatch[0] : html;
  content = content
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  return htmlToText(content);
}

function loadLessons() {
  const lessonDirs = fs
    .readdirSync(COURSES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^lesson\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();

  return lessonDirs.map((dir) => {
    const num = Number(dir.slice('lesson'.length));
    const dirPath = path.join(COURSES_DIR, dir);
    const htmlFile = fs.readdirSync(dirPath).find((file) => file.toLowerCase().endsWith('.html'));
    if (!htmlFile) throw new Error(`课程目录缺少 HTML：${dirPath}`);

    const sourcePath = path.join(dirPath, htmlFile);
    const html = fs.readFileSync(sourcePath, 'utf8');
    const rawTitle = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || dir;
    const title = htmlToText(rawTitle)
      .replace(/^大话集合通信\s*[·\-—:：]\s*/, '')
      .replace(/^第\s*\d+\s*课\s*[:：]\s*/, '')
      .trim();

    const subMatch = html.match(/<p class="sub">([\s\S]*?)<\/p>/i);
    const desc = subMatch ? htmlToText(subMatch[1]) : '';
    const metaSpans = extractMetaSpans(html);
    const metaText = metaSpans.join(' ');

    return {
      num,
      dir,
      sourcePath,
      sourceFile: htmlFile,
      title: title || `第 ${num} 课`,
      desc,
      duration: extractDuration(metaText),
      category: extractCategory(metaSpans),
      url: `lessons/${pad(num)}/`,
      text: extractContentText(html),
    };
  });
}

function lessonCard(lesson) {
  return [
    `<a class="card" href="${escapeHtml(lesson.url)}">`,
    `  <div class="card-top">`,
    `    <span class="num">${pad(lesson.num)}</span>`,
    `    <span class="tag">${escapeHtml(lesson.category || '课程')}</span>`,
    `  </div>`,
    `  <h3>${escapeHtml(lesson.title)}</h3>`,
    `  <p class="desc">${escapeHtml(lesson.desc)}</p>`,
    `  <div class="card-foot">`,
    `    <span>⏱ ${escapeHtml(lesson.duration || '—')}</span>`,
    `    <span class="go">阅读 →</span>`,
    `  </div>`,
    `</a>`,
  ].join('\n');
}

function renderHomepage(lessons) {
  const cards = lessons.map(lessonCard).join('\n');
  const total = lessons.length;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${SITE_TITLE}</title>
<meta name="description" content="大话集合通信 14 课在线阅读：从 AllReduce 原语、Ring/NHR 算法到 HCCL 源码、AICPU Launch 与排错工具箱，支持全文搜索。">
<meta name="theme-color" content="#1e3a8a">
<link rel="stylesheet" href="assets/home.css">
</head>
<body>
<a class="skip" href="#lessons">跳到课程目录</a>

<header class="hero">
  <div class="wrap hero-in">
    <span class="badge">📡 大话集合通信 · ${total} 课 · 在线阅读</span>
    <h1>把集合通信，<em>讲成人话</em></h1>
    <p class="lede">用图、动画和小规模数据推演，把 HCCL 集合通信从“是什么”讲到“怎么跑起来”。${total} 课，从原语到源码，再到排错。</p>
    <form class="search" role="search" onsubmit="return false;">
      <span class="s-icon" aria-hidden="true">🔍</span>
      <input id="q" type="search" placeholder="搜索 AllReduce、Ring、AICPU、Profiling…" autocomplete="off" spellcheck="false" aria-label="搜索课程内容">
      <kbd>/</kbd>
      <button type="button" id="clear" class="clear" hidden>清除</button>
    </form>
    <p class="hero-note">支持中文 / 英文关键词，多个关键词用空格分隔 · 按 <kbd>/</kbd> 快速聚焦搜索框</p>
    <div class="hero-stats">
      <span><b>${total}</b> 课完整内容</span>
      <span><b>${total}</b> 个主题</span>
      <span><b>本地</b> 全文搜索</span>
    </div>
  </div>
</header>

<main>
  <div class="wrap">
    <section class="paths" aria-label="学习路线">
      <div class="path">
        <b>01–05 · 建立直觉</b>
        <span>动机、原语、算法、架构与第一个 HCCL 程序</span>
      </div>
      <div class="path">
        <b>06–10 · 深入源码</b>
        <span>API、Communicator、算法模板与手写 AllReduce</span>
      </div>
      <div class="path">
        <b>11–14 · 平台与排错</b>
        <span>资源管理、传输层、AICPU Launch 与 DFX 工具箱</span>
      </div>
    </section>

    <section id="lessons" aria-labelledby="list-title">
      <div class="section-head">
        <div>
          <h2 id="list-title">全部课程</h2>
          <p id="list-sub">${total} 课 · 点击任意一课开始阅读</p>
        </div>
      </div>
      <div class="grid" id="results" aria-live="polite">
${cards}
      </div>
    </section>

    <section class="about" id="about">
      <h2>关于这个站点</h2>
      <div class="about-grid">
        <div class="about-item">
          <b>📖 在线阅读</b>
          <p>${total} 课完整内容，保留课程原有的交互演示；课程页顶部可随时回到首页、搜索或切换上下课。</p>
        </div>
        <div class="about-item">
          <b>🔍 全文搜索</b>
          <p>搜索索引在构建时生成，查询完全在浏览器本地完成，支持中文、英文与多关键词。</p>
        </div>
        <div class="about-item">
          <b>🧭 课程来源</b>
          <p>内容整理自 <a href="${COURSE_SOURCE_URL}">hccl-learning</a>，供学习交流；接口与实现细节请以对应版本的官方文档和源码为准。</p>
        </div>
      </div>
    </section>
  </div>
</main>

<footer class="site-footer">
  <div class="wrap">
    <p><b>大话集合通信</b> · ${total} 课 HCCL 集合通信入门</p>
    <p><a href="${REPO_URL}">GitHub 仓库</a> · <a href="${SITE_URL}">GitHub Pages</a> · <a href="${COURSE_SOURCE_URL}">课程原仓库</a></p>
    <p>课程内容仅供学习交流，版权归原作者所有。</p>
  </div>
</footer>

<script src="assets/home.js"></script>
</body>
</html>
`;
}

function rewriteCourseLinks(html) {
  // 课程原文件用 ../lessonNN/原文件名.html 互相引用；站点里统一成 ../NN/。
  return html.replace(
    /href="\.\.\/lesson(\d+)\/[^"]*\.html(#[^"]*)?"/g,
    (match, number, fragment) => `href="../${pad(Number(number))}/${fragment || ''}"`
  );
}

function buildLessonPage(lesson, lessons) {
  const index = lessons.findIndex((item) => item.num === lesson.num);
  const prev = lessons[index - 1];
  const next = lessons[index + 1];
  let html = fs.readFileSync(lesson.sourcePath, 'utf8');

  html = rewriteCourseLinks(html);

  html = html.replace(
    /<\/head>/i,
    () => `<link rel="stylesheet" href="../../assets/lesson.css">\n</head>`
  );

  const pager = [
    prev ? `<a href="../${pad(prev.num)}/" title="${escapeHtml(prev.title)}">← 上一课</a>` : '',
    next ? `<a href="../${pad(next.num)}/" title="${escapeHtml(next.title)}">下一课 →</a>` : '',
  ]
    .filter(Boolean)
    .join('');

  const bar = `
<div class="hc-bar" role="navigation" aria-label="站点导航">
  <div class="hc-bar-in">
    <a class="hc-brand" href="../../">📡 大话集合通信</a>
    <div class="hc-links">
      <a href="../../">首页</a>
      <a class="hc-opt" href="../../#lessons">课程目录</a>
      <a href="../../?focus=search">🔍 搜索</a>
      <a class="hc-opt" href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a>
    </div>
    <div class="hc-pager">${pager}</div>
  </div>
</div>`;

  html = html.replace(/<body([^>]*)>/i, (match, attrs) => `<body${attrs}>${bar}`);

  const foot = `
<div class="hc-footnav">
  ${
    prev
      ? `<a class="hc-fn prev" href="../${pad(prev.num)}/"><span>← 上一课</span><b>${escapeHtml(prev.title)}</b></a>`
      : '<span class="hc-fn-spacer"></span>'
  }
  ${
    next
      ? `<a class="hc-fn next" href="../${pad(next.num)}/"><span>下一课 →</span><b>${escapeHtml(next.title)}</b></a>`
      : '<span class="hc-fn-spacer"></span>'
  }
</div>`;

  html = html.replace(/<\/body>/i, () => `${foot}\n</body>`);

  return html;
}

function render404() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>页面不存在 · 大话集合通信</title>
<link rel="stylesheet" href="assets/home.css">
</head>
<body>
<main class="wrap" style="padding-top:80px;padding-bottom:80px">
  <div class="empty">
    <b style="font-size:56px;line-height:1.1">404</b>
    <p>这个页面不存在。</p>
    <p><a class="btn" href="./">回到首页</a> <a class="btn ghost" href="./?focus=search">搜索课程</a></p>
  </div>
</main>
</body>
</html>
`;
}

function main() {
  const lessons = loadLessons();
  if (!lessons.length) throw new Error('courses/ 下没有找到 lessonNN 课程目录');

  fs.rmSync(DOCS_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(DOCS_DIR, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(DOCS_DIR, 'lessons'), { recursive: true });

  fs.copyFileSync(path.join(WEB_DIR, 'home.css'), path.join(DOCS_DIR, 'assets', 'home.css'));
  fs.copyFileSync(path.join(WEB_DIR, 'home.js'), path.join(DOCS_DIR, 'assets', 'home.js'));
  fs.copyFileSync(path.join(WEB_DIR, 'lesson.css'), path.join(DOCS_DIR, 'assets', 'lesson.css'));
  fs.writeFileSync(path.join(DOCS_DIR, '.nojekyll'), '');

  for (const lesson of lessons) {
    const targetDir = path.join(DOCS_DIR, 'lessons', pad(lesson.num));
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'index.html'), buildLessonPage(lesson, lessons));
  }

  const searchIndex = {
    generatedAt: new Date().toISOString(),
    count: lessons.length,
    lessons: lessons.map(({ num, title, desc, duration, category, url, text }) => ({
      num,
      title,
      desc,
      duration,
      category,
      url,
      text,
    })),
  };

  fs.writeFileSync(path.join(DOCS_DIR, 'search-index.json'), JSON.stringify(searchIndex));
  fs.writeFileSync(path.join(DOCS_DIR, 'index.html'), renderHomepage(lessons));
  fs.writeFileSync(path.join(DOCS_DIR, '404.html'), render404());

  const indexBytes = fs.statSync(path.join(DOCS_DIR, 'search-index.json')).size;
  const totalText = lessons.reduce((sum, lesson) => sum + lesson.text.length, 0);

  console.log(`已构建 ${lessons.length} 课 → ${path.relative(ROOT, DOCS_DIR)}/`);
  console.log(`搜索索引：${(indexBytes / 1024).toFixed(1)} KB，正文 ${totalText} 字符`);
  for (const lesson of lessons) {
    console.log(`  ${pad(lesson.num)}  ${lesson.title}`);
  }
}

main();
