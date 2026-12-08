const visitorTypes = { anime: '动画', movie: '电影', manga: '漫画' };
let visitorRecords = [];
let visitorFilter = 'all';

const visitorEsc = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const visitorDate = value => {
  try {
    return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
  } catch {
    return '';
  }
};

function visibleVisitorRecords() {
  const query = document.getElementById('visitorSearch').value.trim().toLowerCase();
  return visitorRecords.filter(record => {
    const matchesType = visitorFilter === 'all' || record.type === visitorFilter;
    const text = [record.title, record.subtitle, record.content, (record.tags || []).join(' ')].join(' ').toLowerCase();
    return matchesType && (!query || text.includes(query));
  });
}

function openVisitorDetail(record) {
  if (!record) return;
  document.getElementById('visitorDetailType').textContent = visitorTypes[record.type] || '作品';
  document.getElementById('visitorDetailTitle').textContent = record.title || '';
  document.getElementById('visitorDetailSubtitle').textContent = record.subtitle || '';
  document.getElementById('visitorDetailMeta').textContent = [
    visitorDate(record.updatedAt), (record.tags || []).join(' · ')
  ].filter(Boolean).join('　·　');
  document.getElementById('visitorDetailContent').textContent = record.content || '';

  const links = [];
  if (record.bgmUrl) links.push('<a href="' + visitorEsc(record.bgmUrl) + '" target="_blank" rel="noopener noreferrer">在 Bangumi 查看 ↗</a>');
  if (record.imdbUrl) links.push('<a href="' + visitorEsc(record.imdbUrl) + '" target="_blank" rel="noopener noreferrer">在 IMDb 查看 ↗</a>');
  document.getElementById('visitorDetailLinks').innerHTML = links.join('');
  document.getElementById('visitorDetail').showModal();
}

function drawVisitorRecords() {
  const query = document.getElementById('visitorSearch').value.trim();
  const list = visibleVisitorRecords();
  const title = visitorFilter === 'all' ? '公开作品' : (visitorTypes[visitorFilter] || '作品') + '记录';
  document.getElementById('visitorTitle').textContent = title;
  document.getElementById('visitorCount').textContent = visitorFilter === 'all' && !query
    ? '共 ' + visitorRecords.length + ' 条公开记录'
    : '找到 ' + list.length + ' 条 · 共 ' + visitorRecords.length + ' 条公开记录';

  const root = document.getElementById('visitorRecords');
  if (!list.length) {
    const message = visitorRecords.length === 0
      ? '这里还没有公开作品。作者选择公开的动画、电影和漫画会出现在这里；私密记录不会显示。'
      : '没有找到符合条件的公开作品，试试其他分类或关键词。';
    root.innerHTML = '<p class="visitor-empty">' + visitorEsc(message) + '</p>';
    return;
  }

  root.innerHTML = list.map(record => '<article class="visitor-card" data-id="' + visitorEsc(record.id) + '" tabindex="0" role="button" aria-label="查看：' + visitorEsc(record.title) + '">' +
    '<div class="visitor-card-image visitor-art-' + visitorEsc(record.type) + '">' +
      (record.image ? '<img src="' + visitorEsc(record.image) + '" alt="' + visitorEsc(record.title) + ' 封面" loading="lazy">' : '<span class="visitor-card-symbol" aria-hidden="true">✦</span>') +
    '</div><div class="visitor-card-copy"><div class="record-type">' + visitorEsc(visitorTypes[record.type] || '作品') + ' · ' + visitorDate(record.updatedAt) + '</div>' +
      '<h3>' + visitorEsc(record.title) + '</h3><p>' + visitorEsc(record.subtitle || record.content || '') + '</p>' +
      '<div class="visitor-card-tags">' + (record.tags || []).slice(0, 4).map(visitorEsc).join(' · ') + '</div></div></article>'
  ).join('');

  root.querySelectorAll('.visitor-card').forEach(card => {
    const showRecord = () => openVisitorDetail(visitorRecords.find(record => record.id === card.dataset.id));
    card.addEventListener('click', showRecord);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        showRecord();
      }
    });
  });
}

document.querySelectorAll('.visitor-filter').forEach(button => button.addEventListener('click', () => {
  visitorFilter = button.dataset.type;
  document.querySelectorAll('.visitor-filter').forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  drawVisitorRecords();
}));

document.getElementById('visitorSearch').addEventListener('input', drawVisitorRecords);
document.getElementById('visitorClose').addEventListener('click', () => document.getElementById('visitorDetail').close());

fetch('./public-records.json')
  .then(async response => {
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || '暂时无法载入公开记录。');
    return body;
  })
  .then(list => {
    visitorRecords = Array.isArray(list) ? list : [];
    drawVisitorRecords();
  })
  .catch(() => {
    document.getElementById('visitorRecords').innerHTML = '<p class="visitor-empty">公开记录暂时无法载入，请稍后重试。</p>';
    document.getElementById('visitorCount').textContent = '暂时无法载入';
  });

