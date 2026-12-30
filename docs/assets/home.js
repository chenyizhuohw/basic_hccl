/* 大话集合通信 · 首页搜索与渲染 */
(function () {
  'use strict';

  const $ = (selector, root) => (root || document).querySelector(selector);
  const qInput = $('#q');
  const results = $('#results');
  const listTitle = $('#list-title');
  const listSub = $('#list-sub');
  const clearBtn = $('#clear');

  if (!qInput || !results) return;

  const initialCards = results.innerHTML;
  const total = results.querySelectorAll('.card').length;

  let index = null;
  let indexPromise = null;
  let seq = 0;
  let timer = null;

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch('search-index.json')
        .then((response) => {
          if (!response.ok) throw new Error('search-index ' + response.status);
          return response.json();
        })
        .then((data) => {
          index = data;
          return data;
        });
    }
    return indexPromise;
  }

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));

  const escapeRegExp = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function highlight(text, terms) {
    if (!terms.length) return escapeHtml(text);
    const pattern = terms
      .slice()
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|');
    const re = new RegExp('(' + pattern + ')', 'gi');
    return String(text)
      .split(re)
      .map((part, i) => (i % 2 ? '<mark>' + escapeHtml(part) + '</mark>' : escapeHtml(part)))
      .join('');
  }

  function countOccurrences(haystack, needle) {
    let count = 0;
    let position = 0;
    while (true) {
      const found = haystack.indexOf(needle, position);
      if (found === -1) break;
      count += 1;
      position = found + needle.length;
    }
    return count;
  }

  function snippetFor(lesson, terms) {
    const text = lesson.text || '';
    const lower = text.toLowerCase();
    let first = -1;
    for (const term of terms) {
      const at = lower.indexOf(term);
      if (at !== -1 && (first === -1 || at < first)) first = at;
    }
    if (first === -1) return lesson.desc || '';
    const start = Math.max(0, first - 55);
    const end = Math.min(text.length, first + 130);
    let snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
    if (start > 0) snippet = '…' + snippet;
    if (end < text.length) snippet += '…';
    return snippet;
  }

  function render(query) {
    const trimmed = query.trim();
    if (!trimmed) {
      results.innerHTML = initialCards;
      listTitle.textContent = '全部课程';
      listSub.textContent = total + ' 课 · 点击任意一课开始阅读';
      clearBtn.hidden = true;
      document.title = '大话集合通信 · 14 课 HCCL 集合通信入门';
      return;
    }

    clearBtn.hidden = false;

    if (!index) {
      listTitle.textContent = '搜索结果';
      listSub.textContent = '正在加载课程索引…';
      results.innerHTML =
        '<div class="empty"><b>正在加载搜索索引…</b><span>首次搜索需要加载一次课程索引</span></div>';
      return;
    }

    const terms = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = [];

    for (const lesson of index.lessons) {
      const title = (lesson.title || '').toLowerCase();
      const desc = (lesson.desc || '').toLowerCase();
      const text = (lesson.text || '').toLowerCase();
      if (!terms.every((term) => title.includes(term) || desc.includes(term) || text.includes(term))) {
        continue;
      }
      let score = 0;
      let count = 0;
      for (const term of terms) {
        if (title.includes(term)) score += 100;
        if (desc.includes(term)) score += 20;
        const occurrences = countOccurrences(text, term);
        count += occurrences;
        score += occurrences;
      }
      hits.push({ ...lesson, score, count });
    }

    hits.sort((a, b) => b.score - a.score || a.num - b.num);

    listTitle.textContent = '搜索结果';
    listSub.textContent = hits.length
      ? '找到 ' + hits.length + ' 课，按相关度排序'
      : '没有找到匹配的课程';

    if (!hits.length) {
      results.innerHTML =
        '<div class="empty"><b>没有找到“' + escapeHtml(trimmed) + '”</b>' +
        '<span>试试更短的关键词，或换一个说法。</span></div>';
    } else {
      results.innerHTML = hits
        .map((lesson) => {
          const number = String(lesson.num).padStart(2, '0');
          const matched = lesson.count ? '正文匹配 ' + lesson.count + ' 处' : '标题匹配';
          return (
            '<a class="card result" href="' + escapeHtml(lesson.url) + '">' +
              '<div class="card-top">' +
                '<span class="num">' + number + '</span>' +
                '<span class="tag">' + escapeHtml(lesson.category || '课程') + '</span>' +
              '</div>' +
              '<h3>' + highlight(lesson.title, terms) + '</h3>' +
              '<p class="desc">' + highlight(snippetFor(lesson, terms), terms) + '</p>' +
              '<div class="card-foot">' +
                '<span>' + matched + '</span>' +
                '<span class="go">阅读 →</span>' +
              '</div>' +
            '</a>'
          );
        })
        .join('');
    }

    document.title = trimmed + ' · 搜索 · 大话集合通信';
  }

  async function onInput() {
    const query = qInput.value;
    const id = ++seq;

    const url = new URL(window.location.href);
    if (query.trim()) {
      url.searchParams.set('q', query);
    } else {
      url.searchParams.delete('q');
    }
    window.history.replaceState(null, '', url);

    if (!query.trim()) {
      render('');
      return;
    }

    render(query);

    try {
      await loadIndex();
    } catch (error) {
      if (id !== seq) return;
      results.innerHTML =
        '<div class="empty"><b>搜索索引加载失败</b><span>请刷新页面后重试。</span></div>';
      return;
    }

    if (id !== seq) return;
    render(query);
  }

  qInput.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(onInput, 70);
  });

  qInput.addEventListener('focus', () => {
    loadIndex().catch(() => {});
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      qInput.value = '';
      onInput();
      qInput.focus();
    });
  }

  document.addEventListener('keydown', (event) => {
    const active = document.activeElement;
    const typing = active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
    if (event.key === '/' && !typing) {
      event.preventDefault();
      qInput.focus();
      qInput.select();
    }
    if (event.key === 'Escape' && active === qInput) {
      if (qInput.value) {
        qInput.value = '';
        onInput();
      } else {
        qInput.blur();
      }
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('focus') === 'search') qInput.focus();
  const initialQuery = params.get('q');
  if (initialQuery) {
    qInput.value = initialQuery;
    onInput();
  }

  // 空闲时预取索引，让第一次搜索更快。
  window.setTimeout(() => {
    loadIndex().catch(() => {});
  }, 800);
})();
