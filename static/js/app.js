/* ============================================================
   AIGC 资源管理工具 — 前端交互
   纯原生 JS，无外部依赖，不改动任何后端逻辑。
   功能：全站搜索、表格筛选/排序、全库检索、复制、弹窗、翻译页交互
   ============================================================ */
(function () {
    'use strict';

    var $ = function (selector, root) { return (root || document).querySelector(selector); };
    var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

    /* ---------------- 基础工具 ---------------- */

    var toastStack = $('[data-toast-stack]');

    function toast(message, type) {
        if (!toastStack) { return; }
        var el = document.createElement('div');
        el.className = 'toast' + (type === 'error' ? ' toast--error' : '');
        el.textContent = message;
        toastStack.appendChild(el);
        window.setTimeout(function () {
            el.classList.add('is-leaving');
            window.setTimeout(function () { el.remove(); }, 220);
        }, 2400);
    }

    function escapeRegExp(value) {
        return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function debounce(fn, wait) {
        var timer = null;
        return function () {
            var args = arguments;
            window.clearTimeout(timer);
            timer = window.setTimeout(function () { fn.apply(null, args); }, wait);
        };
    }

    async function copyText(text) {
        if (!text) { return false; }
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (err) {
            /* 降级到 execCommand */
        }
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;';
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        area.remove();
        return ok;
    }

    /* ---------------- 复制按钮（全站委托） ---------------- */

    document.addEventListener('click', async function (event) {
        var btn = event.target.closest ? event.target.closest('[data-copy], [data-copy-el]') : null;
        if (!btn) { return; }
        event.preventDefault();
        var text = btn.getAttribute('data-copy') || '';
        var targetId = btn.getAttribute('data-copy-el');
        if (!text && targetId) {
            var target = document.getElementById(targetId);
            text = target ? target.textContent : '';
        }
        var ok = await copyText(text);
        if (ok) {
            btn.classList.add('is-copied');
            window.setTimeout(function () { btn.classList.remove('is-copied'); }, 1200);
        }
        toast(ok ? '已复制到剪贴板' : '复制失败，请手动选择文本', ok ? 'success' : 'error');
    });

    /* ---------------- 全站搜索：按范围选择目标路由 ---------------- */

    $$('[data-search-scope-form]').forEach(function (form) {
        var scopeInput = $('[data-scope-input]', form);
        var queryInput = $('input[name="query"]', form);
        form.addEventListener('submit', function (event) {
            var scope = scopeInput ? scopeInput.value : 'model';
            if (scope === 'plugin' && form.dataset.pluginAction) {
                form.action = form.dataset.pluginAction;
            } else if (form.dataset.modelAction) {
                form.action = form.dataset.modelAction;
            }
            if (!queryInput || !queryInput.value.trim()) {
                event.preventDefault();
                if (queryInput) { queryInput.focus(); }
                toast('请输入搜索关键词', 'error');
            }
        });
    });

    $$('[data-set-scope]').forEach(function (tab) {
        tab.addEventListener('click', function () {
            var form = tab.closest('[data-search-scope-form]');
            var input = form ? $('[data-scope-input]', form) : null;
            if (!form || !input) { return; }
            input.value = tab.getAttribute('data-set-scope');
            $$('[data-set-scope]', form).forEach(function (item) {
                var active = item === tab;
                item.classList.toggle('is-active', active);
                item.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            var query = $('input[name="query"]', form);
            if (query) { query.focus(); }
        });
    });

    /* ---------------- 搜索页：模型 / 插件切换（保留关键词） ---------------- */

    document.addEventListener('click', function (event) {
        var tab = event.target.closest ? event.target.closest('[data-switch-scope]') : null;
        if (!tab) { return; }
        event.preventDefault();
        var targetUrl = tab.getAttribute('data-switch-scope');
        var form = tab.closest('[data-search-form]');
        if (form) {
            var input = $('input[name="query"]', form);
            if (input && input.value.trim()) {
                form.action = targetUrl;
                form.submit();
                return;
            }
        }
        window.location.href = targetUrl;
    });

    /* ---------------- 弹窗 ---------------- */

    var lastTrigger = null;

    function openModal(id, trigger) {
        var modal = document.getElementById(id);
        if (!modal) { return; }
        modal.classList.add('is-open');
        document.body.classList.add('modal-open');
        lastTrigger = trigger || null;
        var focusable = modal.querySelector('input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])')
            || modal.querySelector('button:not([disabled])');
        if (focusable) {
            window.setTimeout(function () { focusable.focus({ preventScroll: true }); }, 40);
        }
    }

    function closeModal(modal) {
        var target = modal || $('.modal.is-open');
        if (!target) { return; }
        target.classList.remove('is-open');
        if (!$('.modal.is-open')) {
            document.body.classList.remove('modal-open');
        }
        if (lastTrigger && typeof lastTrigger.focus === 'function') {
            lastTrigger.focus({ preventScroll: true });
            lastTrigger = null;
        }
    }

    document.addEventListener('click', function (event) {
        var opener = event.target.closest ? event.target.closest('[data-modal-open]') : null;
        if (opener) {
            event.preventDefault();
            openModal(opener.getAttribute('data-modal-open'), opener);
            return;
        }
        var closer = event.target.closest ? event.target.closest('[data-modal-close]') : null;
        if (closer) {
            event.preventDefault();
            closeModal(closer.closest('.modal'));
            return;
        }
        if (event.target.classList && event.target.classList.contains('modal')) {
            closeModal(event.target);
        }
    });

    document.addEventListener('keydown', function (event) {
        var open = $('.modal.is-open');
        if (!open) { return; }
        if (event.key === 'Escape') {
            event.preventDefault();
            closeModal(open);
            return;
        }
        if (event.key !== 'Tab') { return; }
        var focusables = $$('a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', open)
            .filter(function (el) { return el.offsetParent !== null; });
        if (!focusables.length) { return; }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    if (document.body.dataset.openModal) {
        openModal(document.body.dataset.openModal + 'Modal');
    }

    /* ---------------- 表单防重复提交 ---------------- */

    $$('form[data-submit-once]').forEach(function (form) {
        form.addEventListener('submit', function () {
            var btn = form.querySelector('button[type="submit"]');
            if (btn) {
                btn.disabled = true;
                btn.classList.add('is-busy');
                btn.textContent = '保存中…';
            }
        });
    });

    /* ---------------- 文本折叠 / 展开 ---------------- */

    function bindClamps(scope) {
        $$('[data-clamp]', scope || document).forEach(function (el) {
            if (el.dataset.clampBound) { return; }
            el.dataset.clampBound = '1';
            var toggle = el.nextElementSibling;
            if (!toggle || !toggle.classList.contains('text-toggle')) { return; }
            toggle.addEventListener('click', function () {
                var collapsed = el.classList.toggle('is-clamped');
                toggle.textContent = collapsed ? '展开' : '收起';
            });
        });
    }

    function refreshClamps(scope) {
        window.requestAnimationFrame(function () {
            $$('[data-clamp]', scope || document).forEach(function (el) {
                var toggle = el.nextElementSibling;
                if (!toggle || !toggle.classList.contains('text-toggle')) { return; }
                var row = el.closest('tr');
                if (row && row.hidden) { return; }
                if (el.scrollHeight > el.clientHeight + 2) {
                    toggle.hidden = false;
                }
            });
        });
    }

    /* ---------------- 路径按分隔符换行 ---------------- */

    function prettifyPaths(scope) {
        $$('.cell-path code', scope || document).forEach(function (code) {
            if (code.dataset.pathReady) { return; }
            code.dataset.pathReady = '1';
            var text = code.textContent || '';
            if (text.indexOf('\\') === -1 && text.indexOf('/') === -1) { return; }
            code.textContent = text.replace(/([\\/])/g, '$1\u200B');
        });
    }

    /* ---------------- 关键词高亮 ---------------- */    function highlightText(scope, keyword) {
        var term = (keyword || '').trim();
        if (!scope || !term) { return; }
        var test = new RegExp(escapeRegExp(term), 'i');
        var global = new RegExp(escapeRegExp(term), 'gi');
        var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                if (!node.nodeValue || !node.nodeValue.trim()) { return NodeFilter.FILTER_REJECT; }
                var parent = node.parentElement;
                if (!parent || parent.closest('mark, button, script, style, textarea, .badge, .cell-path, .cell-url, .row-id, .cell-date')) {
                    return NodeFilter.FILTER_REJECT;
                }
                return test.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });
        var nodes = [];
        while (walker.nextNode()) { nodes.push(walker.currentNode); }
        nodes.forEach(function (node) {
            var text = node.nodeValue;
            var frag = document.createDocumentFragment();
            var last = 0;
            var match;
            global.lastIndex = 0;
            while ((match = global.exec(text)) !== null) {
                if (match.index > last) {
                    frag.appendChild(document.createTextNode(text.slice(last, match.index)));
                }
                var mark = document.createElement('mark');
                mark.textContent = match[0];
                frag.appendChild(mark);
                last = match.index + match[0].length;
                if (match[0].length === 0) { global.lastIndex += 1; }
            }
            if (last < text.length) {
                frag.appendChild(document.createTextNode(text.slice(last)));
            }
            if (node.parentNode) { node.parentNode.replaceChild(frag, node); }
        });
    }

    /* ---------------- 并发抓取 ---------------- */

    async function fetchAll(urls, onProgress) {
        var results = new Array(urls.length);
        var cursor = 0;
        var done = 0;
        var worker = async function () {
            while (cursor < urls.length) {
                var index = cursor;
                cursor += 1;
                var response = await fetch(urls[index], { credentials: 'same-origin', cache: 'no-store' });
                if (!response.ok) { throw new Error('HTTP ' + response.status); }
                results[index] = await response.text();
                done += 1;
                if (onProgress) { onProgress(done, urls.length); }
            }
        };
        var workers = [];
        for (var i = 0; i < Math.min(3, urls.length); i += 1) { workers.push(worker()); }
        await Promise.all(workers);
        return results;
    }

    /* ---------------- 数据表控制器 ---------------- */

    function DataTable(root) {
        this.root = root;
        this.table = $('table[data-sortable]', root);
        this.tbody = $('[data-rows]', root);
        if (!this.table || !this.tbody) { return; }

        this.filterInput = $('[data-filter]', root);
        this.clearBtn = $('[data-filter-clear]', root);
        this.countEl = $('[data-count]', root);
        this.emptyEl = $('[data-empty]', root);
        this.pagination = $('[data-pagination]', root);
        this.fullBtn = $('[data-fullsearch]', root);
        this.fullExit = $('[data-full-exit]', root);
        this.modeEl = $('[data-mode]', root);
        this.progressEl = $('[data-full-progress]', root);
        this.resetBtn = $('[data-reset]', root);

        this.endpoint = root.getAttribute('data-endpoint') || '';
        this.totalPages = parseInt(root.getAttribute('data-total-pages'), 10) || 1;
        this.label = root.getAttribute('data-label') || '记录';
        this.highlight = root.getAttribute('data-highlight') || '';

        this.pageRows = $$(':scope > tr', this.tbody);
        this.rows = this.pageRows.slice();
        this.allRows = null;
        this.mode = 'page';
        this.sortKey = null;
        this.sortType = 'text';
        this.sortDir = 'asc';
        this.filterTerm = '';
        this.visible = this.rows.length;

        prettifyPaths(this.tbody);
        this.bind();
        this.updateHeaders();
        if (this.endpoint) { this.restoreFromUrl(); }
        this.updateCount();
        bindClamps(this.tbody);
        refreshClamps(this.tbody);
        this.syncPager();
        if (this.highlight) { highlightText(this.tbody, this.highlight); }
    }

    DataTable.prototype.bind = function () {
        var self = this;

        if (this.filterInput) {
            this.filterInput.addEventListener('input', debounce(function () {
                self.setFilter(self.filterInput.value);
            }, 110));
            this.filterInput.addEventListener('search', function () {
                self.setFilter(self.filterInput.value);
            });
        }

        if (this.clearBtn) {
            this.clearBtn.addEventListener('click', function () {
                self.setFilter('');
                if (self.filterInput) { self.filterInput.focus(); }
            });
        }

        $$('th[data-sort]', this.table).forEach(function (th) {
            th.addEventListener('click', function () {
                var index = Array.prototype.indexOf.call(th.parentNode.children, th);
                var type = th.getAttribute('data-sort') || 'text';
                var dir = 'asc';
                if (self.sortKey === index) {
                    dir = self.sortDir === 'asc' ? 'desc' : 'asc';
                }
                self.applySort(index, type, dir);
            });
        });

        if (this.resetBtn) {
            this.resetBtn.addEventListener('click', function () { self.resetAll(); });
        }

        if (this.fullBtn) {
            this.fullBtn.addEventListener('click', function () { self.enterFullMode(); });
        }

        if (this.fullExit) {
            this.fullExit.addEventListener('click', function () { self.exitFullMode(); });
        }

        var jump = this.pagination ? $('[data-page-jump]', this.pagination) : null;
        if (jump) {
            jump.addEventListener('submit', function (event) {
                event.preventDefault();
                self.goToPage(jump);
            });
        }
    };

    DataTable.prototype.rowText = function (row) {
        if (!row.dataset.searchText) {
            row.dataset.searchText = Array.prototype.map.call(row.cells, function (cell) {
                return cell.textContent;
            }).join(' ').toLowerCase();
        }
        return row.dataset.searchText;
    };

    DataTable.prototype.rowId = function (row) {
        var el = row.querySelector('.row-id');
        var value = el ? parseInt(el.textContent.replace(/[^\d]/g, ''), 10) : 0;
        return isNaN(value) ? 0 : value;
    };

    DataTable.prototype.cellValue = function (row, index) {
        var cell = row.cells[index];
        if (!cell) { return ''; }
        if (this.sortType === 'num') {
            var idEl = cell.querySelector('.row-id');
            return idEl ? parseInt(idEl.textContent.replace(/[^\d]/g, ''), 10) || 0 : cell.textContent.trim();
        }
        if (this.sortType === 'date') {
            var dateEl = cell.querySelector('.cell-date');
            var raw = dateEl ? dateEl.textContent.trim() : cell.textContent.trim();
            return Date.parse(raw) || 0;
        }
        return cell.textContent.trim().replace(/\s+/g, ' ');
    };

    DataTable.prototype.updateHeaders = function () {
        var key = this.sortKey;
        var dir = this.sortDir;
        $$('th[data-sort]', this.table).forEach(function (th, index) {
            if (key === index) {
                th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : 'descending');
            } else {
                th.removeAttribute('aria-sort');
            }
        });
    };

    DataTable.prototype.applySort = function (index, type, dir, options) {
        var self = this;
        var opts = options || {};
        this.sortKey = index;
        this.sortType = type;
        this.sortDir = dir;
        var collator = new Intl.Collator('zh-Hans-CN', { numeric: true, sensitivity: 'base' });

        var sorted = this.rows.slice().sort(function (a, b) {
            var av = self.cellValue(a, index);
            var bv = self.cellValue(b, index);
            var cmp;
            if (typeof av === 'number' && typeof bv === 'number') {
                cmp = av - bv;
            } else {
                cmp = collator.compare(String(av), String(bv));
            }
            if (cmp === 0) { cmp = self.rowId(a) - self.rowId(b); }
            return dir === 'desc' ? -cmp : cmp;
        });

        this.rows = sorted;
        var frag = document.createDocumentFragment();
        sorted.forEach(function (row) { frag.appendChild(row); });
        this.tbody.appendChild(frag);

        this.updateHeaders();
        if (!opts.silent) {
            this.syncUrl();
            this.syncPager();
        }
    };

    DataTable.prototype.setFilter = function (term) {
        this.filterTerm = (term || '').trim();
        var needle = this.filterTerm.toLowerCase();
        if (this.filterInput && this.filterInput.value !== this.filterTerm) {
            this.filterInput.value = this.filterTerm;
        }
        if (this.clearBtn) { this.clearBtn.hidden = !this.filterTerm; }

        var visible = 0;
        var self = this;
        this.rows.forEach(function (row) {
            var match = !needle || self.rowText(row).indexOf(needle) !== -1;
            row.hidden = !match;
            if (match) { visible += 1; }
        });
        this.visible = visible;
        this.updateCount();
        refreshClamps(this.tbody);
        this.syncUrl();
        this.syncPager();
    };

    DataTable.prototype.updateCount = function () {
        var total = this.rows.length;
        var visible = typeof this.visible === 'number' ? this.visible : total;
        if (this.countEl) {
            this.countEl.textContent = this.filterTerm
                ? '筛选出 ' + visible + ' / ' + total + ' 条'
                : '共 ' + total + ' 条';
        }
        if (this.modeEl) {
            this.modeEl.textContent = this.mode === 'all' ? '全库' : '本页';
            this.modeEl.classList.toggle('is-full', this.mode === 'all');
        }
        if (this.emptyEl) { this.emptyEl.hidden = visible !== 0; }
        if (this.table) { this.table.hidden = visible === 0; }
    };

    DataTable.prototype.syncUrl = function () {
        if (!this.endpoint) { return; }
        if (this.mode !== 'page') { return; }
        var params = new URLSearchParams(window.location.search);
        if (this.filterTerm) { params.set('filter', this.filterTerm); } else { params.delete('filter'); }
        if (this.sortKey !== null) {
            params.set('sort', String(this.sortKey));
            params.set('dir', this.sortDir);
        } else {
            params.delete('sort');
            params.delete('dir');
        }
        var query = params.toString();
        var next = window.location.pathname + (query ? '?' + query : '');
        window.history.replaceState(null, '', next);
    };

    DataTable.prototype.restoreFromUrl = function () {
        var params = new URLSearchParams(window.location.search);
        var filter = params.get('filter') || '';
        if (filter) { this.setFilter(filter); }
        var sort = params.get('sort');
        if (sort !== null) {
            var index = parseInt(sort, 10);
            var th = $$('th[data-sort]', this.table)[index];
            if (th) {
                var dir = params.get('dir') === 'desc' ? 'desc' : 'asc';
                this.applySort(index, th.getAttribute('data-sort') || 'text', dir, { silent: true });
            }
        }
    };

    DataTable.prototype.syncPager = function () {
        if (!this.pagination) { return; }
        var params = new URLSearchParams();
        if (this.filterTerm) { params.set('filter', this.filterTerm); }
        if (this.sortKey !== null) {
            params.set('sort', String(this.sortKey));
            params.set('dir', this.sortDir);
        }
        var pairs = params.toString().split('&').filter(Boolean);
        $$('a.page-btn', this.pagination).forEach(function (link) {
            if (!link.dataset.origHref) {
                link.dataset.origHref = link.getAttribute('href') || '';
            }
            var url = new URL(link.dataset.origHref, window.location.origin);
            pairs.forEach(function (pair) {
                var parts = pair.split('=');
                url.searchParams.set(parts[0], decodeURIComponent(parts[1] || ''));
            });
            link.setAttribute('href', url.pathname + (url.search || ''));
        });
    };

    DataTable.prototype.goToPage = function (form) {
        var input = $('input[name="page"]', form);
        var total = parseInt(form.getAttribute('data-total-pages'), 10) || this.totalPages;
        var page = input ? parseInt(input.value, 10) : NaN;
        if (!page || page < 1 || page > total) {
            toast('请输入 1 - ' + total + ' 之间的页码', 'error');
            if (input) { input.focus(); }
            return;
        }
        var url = new URL(form.getAttribute('action') || window.location.pathname, window.location.origin);
        url.searchParams.set('page', page);
        if (this.filterTerm) { url.searchParams.set('filter', this.filterTerm); }
        if (this.sortKey !== null) {
            url.searchParams.set('sort', String(this.sortKey));
            url.searchParams.set('dir', this.sortDir);
        }
        window.location.href = url.pathname + '?' + url.searchParams.toString();
    };

    DataTable.prototype.setMode = function (mode) {
        this.mode = mode;
        this.rows = (mode === 'all' ? this.allRows : this.pageRows).slice();
        this.tbody.textContent = '';
        var frag = document.createDocumentFragment();
        this.rows.forEach(function (row) { frag.appendChild(row); });
        this.tbody.appendChild(frag);

        prettifyPaths(this.tbody);

        if (this.pagination) { this.pagination.hidden = mode === 'all'; }
        if (this.fullExit) { this.fullExit.hidden = mode !== 'all'; }
        if (this.fullBtn) { this.fullBtn.hidden = mode === 'all'; }
        if (this.progressEl) { this.progressEl.hidden = true; }

        if (this.sortKey !== null) {
            this.applySort(this.sortKey, this.sortType, this.sortDir, { silent: true });
        }
        this.setFilter(this.filterTerm);
        bindClamps(this.tbody);
        refreshClamps(this.tbody);
        if (this.highlight) { highlightText(this.tbody, this.highlight); }
    };

    DataTable.prototype.enterFullMode = async function () {
        if (!this.endpoint || !this.fullBtn) { return; }
        if (this.mode === 'all') { return; }
        if (this.allRows) {
            this.setMode('all');
            return;
        }

        var self = this;
        var originalText = this.fullBtn.innerHTML;
        this.fullBtn.disabled = true;
        this.fullBtn.classList.add('is-busy');
        this.fullBtn.innerHTML = '加载中…';
        if (this.progressEl) { this.progressEl.hidden = false; }

        try {
            var urls = [];
            for (var page = 1; page <= this.totalPages; page += 1) {
                var url = new URL(this.endpoint, window.location.origin);
                url.searchParams.set('page', page);
                urls.push(url.toString());
            }
            var htmls = await fetchAll(urls, function (done, total) {
                if (self.progressEl) { self.progressEl.textContent = '加载全库 ' + done + '/' + total; }
            });

            var collected = [];
            var seen = Object.create(null);
            htmls.forEach(function (html, index) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                var rows = $$('tbody[data-rows] > tr', doc);
                rows.forEach(function (row) {
                    var imported = document.importNode(row, true);
                    var idEl = row.querySelector('.row-id');
                    var key = idEl ? idEl.textContent.trim() : (imported.cells[0] ? imported.cells[0].textContent.trim() : '');
                    if (seen[key]) { return; }
                    seen[key] = true;

                    var badge = document.createElement('a');
                    badge.className = 'source-page';
                    badge.href = new URL(self.endpoint, window.location.origin).pathname + '?page=' + (index + 1);
                    badge.textContent = 'P' + (index + 1);
                    badge.title = '来自第 ' + (index + 1) + ' 页';
                    if (imported.cells[0]) { imported.cells[0].appendChild(badge); }
                    collected.push(imported);
                });
            });

            this.allRows = collected;
            this.setMode('all');
            toast('已加载全库 ' + collected.length + ' 条' + this.label);
        } catch (err) {
            console.error(err);
            toast('全库加载失败，请确认服务在线后重试', 'error');
        } finally {
            this.fullBtn.disabled = false;
            this.fullBtn.classList.remove('is-busy');
            this.fullBtn.innerHTML = originalText;
            if (this.progressEl) { this.progressEl.hidden = true; }
        }
    };

    DataTable.prototype.exitFullMode = function () {
        if (this.mode !== 'all') { return; }
        this.setMode('page');
    };

    DataTable.prototype.resetAll = function () {
        this.mode = 'page';
        this.rows = this.pageRows.slice();
        this.tbody.textContent = '';
        var frag = document.createDocumentFragment();
        this.rows.forEach(function (row) { frag.appendChild(row); });
        this.tbody.appendChild(frag);

        if (this.pagination) { this.pagination.hidden = false; }
        if (this.fullExit) { this.fullExit.hidden = true; }
        if (this.fullBtn) { this.fullBtn.hidden = false; }
        this.sortKey = null;
        this.sortDir = 'asc';
        this.updateHeaders();
        this.setFilter('');
        if (this.filterInput) { this.filterInput.value = ''; }
        if (this.clearBtn) { this.clearBtn.hidden = true; }
        this.visible = this.rows.length;
        this.updateCount();
        refreshClamps(this.tbody);
        this.syncUrl();
        this.syncPager();
    };

    $$('[data-table-root]').forEach(function (root) {
        var controller = new DataTable(root);
        root._dataTable = controller;
    });

    /* ---------------- 键盘快捷键 ---------------- */

    document.addEventListener('keydown', function (event) {
        var target = event.target;
        var tag = (target.tagName || '').toLowerCase();
        var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;

        if (event.key === '/' && !typing) {
            var filter = $('[data-filter]') || $('#quickQuery') || $('#heroQuery');
            if (filter) {
                event.preventDefault();
                filter.focus();
                filter.select();
            }
            return;
        }

        if (event.key === 'Escape' && tag === 'input' && target.matches('[data-filter]')) {
            var panel = target.closest('[data-table-root]');
            var controller = panel ? panel._dataTable : null;
            if (controller) {
                controller.setFilter('');
                target.blur();
            }
        }
    });

    /* ---------------- 翻译页 ---------------- */

    var translateForm = $('[data-translate-form]');
    if (translateForm) {
        var source = $('[data-char-source]', translateForm);
        var counter = $('[data-char-count]', translateForm);
        var loading = $('[data-loading]');
        var submitButtons = $$('button[type="submit"]', translateForm);

        var updateCounter = function () {
            if (counter && source) {
                counter.textContent = source.value.length + ' 字';
            }
        };

        if (source) {
            source.addEventListener('input', updateCounter);
            updateCounter();
            source.addEventListener('keydown', function (event) {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                    event.preventDefault();
                    var translateBtn = translateForm.querySelector('button[name="action"][value="translate"]');
                    if (translateBtn) { translateBtn.click(); }
                }
            });
        }

        translateForm.addEventListener('reset', function () {
            window.setTimeout(updateCounter, 0);
        });

        translateForm.addEventListener('submit', function () {
            if (loading) { loading.hidden = false; }
            submitButtons.forEach(function (button) {
                button.disabled = true;
                button.classList.add('is-busy');
            });
        });
    }
})();
