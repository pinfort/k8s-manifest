(function () {
  'use strict';

  var itemPrefix = 'dashboard.shopping.item.';
  var historyPrefix = 'dashboard.shopping.name.';
  var form = document.getElementById('shopping-form');
  var nameInput = document.getElementById('shopping-name');
  var historyList = document.getElementById('shopping-history');
  var list = document.getElementById('shopping-list');
  var error = document.getElementById('shopping-error');

  // A local calendar day expressed as an integer, independent of DST.
  function today() {
    var now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  }

  function updateDeadlines() {
    var day = today();
    list.querySelectorAll('[data-due]').forEach(function (label) {
      var remaining = Number(label.dataset.due) - day;
      if (remaining < 0) label.textContent = '期限を' + (-remaining) + '日過ぎています';
      else if (remaining === 0) label.textContent = label.dataset.immediate === 'true' ? 'すぐに' : '今日まで';
      else if (remaining === 1) label.textContent = '明日まで';
      else label.textContent = 'あと' + remaining + '日';
    });
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
  }

  // A stored item, or null if the entry is broken. A broken entry is skipped so the
  // rest of the list still shows; the storage error message is only for when
  // localStorage itself can't be read.
  function parseItem(raw) {
    var item;
    try {
      item = JSON.parse(raw);
    } catch (e) {
      return null;
    }
    if (!item || typeof item !== 'object') return null;
    if (typeof item.name !== 'string' || !item.name) return null;
    if (typeof item.store !== 'string') return null;
    if (typeof item.due !== 'number' || !isFinite(item.due)) return null;
    return item;
  }

  function render() {
    var items = [];
    var names = new Set();
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key) continue;
        if (key.startsWith(historyPrefix)) names.add(key.slice(historyPrefix.length));
        if (key.startsWith(itemPrefix)) {
          var item = parseItem(localStorage.getItem(key));
          if (!item) continue;
          items.push({ key: key, item: item });
          names.add(item.name);
        }
      }
    } catch (e) {
      showError('このブラウザの買い物リストを読み込めませんでした。');
      return;
    }
    showError('');
    list.textContent = '';
    items.sort(function (a, b) { return a.item.due - b.item.due || a.key.localeCompare(b.key); });
    items.forEach(function (entry) {
      var item = entry.item;
      var row = document.createElement('li');
      var details = document.createElement('div');
      details.textContent = item.name;
      var meta = document.createElement('small');
      meta.textContent = item.store + ' ・ ';
      var deadline = document.createElement('span');
      deadline.dataset.due = item.due;
      deadline.dataset.immediate = item.immediate;
      meta.appendChild(deadline);
      details.appendChild(meta);
      row.appendChild(details);
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '削除';
      remove.setAttribute('aria-label', item.name + 'を削除');
      remove.addEventListener('click', function () {
        try {
          localStorage.setItem(historyPrefix + item.name, '1');
          localStorage.removeItem(entry.key);
        } catch (e) {
          showError('削除できませんでした。ブラウザの保存設定と空き容量を確認してください。');
          return;
        }
        render();
      });
      row.appendChild(remove);
      list.appendChild(row);
    });
    document.getElementById('shopping-empty').hidden = items.length > 0;
    historyList.textContent = '';
    Array.from(names).sort(function (a, b) { return a.localeCompare(b, 'ja'); }).forEach(function (name) {
      var option = document.createElement('option');
      option.value = name;
      historyList.appendChild(option);
    });
    updateDeadlines();
  }

  nameInput.addEventListener('input', function () { nameInput.setCustomValidity(''); });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = nameInput.value.trim();
    if (!name) {
      nameInput.setCustomValidity('品名を入力してください。');
      nameInput.reportValidity();
      return;
    }
    var days = Number(document.getElementById('shopping-deadline').value);
    var item = { name: name, store: document.getElementById('shopping-store').value,
      due: today() + days, immediate: days === 0 };
    try {
      var key = itemPrefix + Date.now() + '.' + Math.random().toString(36).slice(2);
      localStorage.setItem(key, JSON.stringify(item));
    } catch (e) {
      showError('登録できませんでした。ブラウザの保存設定と空き容量を確認してください。');
      return;
    }
    nameInput.value = '';
    render();
  });

  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
  setInterval(updateDeadlines, 30000);
  render();
})();
