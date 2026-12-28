const fs = require('fs');
const D = 'D:/AI/lm-studio/i18n/zh-CN';
const arts = JSON.parse(fs.readFileSync(D + '/_docs_developer.json', 'utf8'));

// 按大小排序后装箱，5 批，每批尽量均衡
arts.sort((a, b) => b.size - a.size);
const N = 5;
const bins = Array.from({ length: N }, () => ({ items: [], size: 0 }));
for (const a of arts) {
  let best = 0;
  for (let i = 1; i < N; i++) if (bins[i].size < bins[best].size) best = i;
  bins[best].items.push(a);
  bins[best].size += a.size;
}

fs.mkdirSync(D + '/_batches', { recursive: true });
bins.forEach((b, i) => {
  const file = `${D}/_batches/batch${i + 1}.json`;
  fs.writeFileSync(file, JSON.stringify(b.items, null, 2), 'utf8');
  console.log(`批次 ${i + 1}: ${b.items.length} 篇, ${(b.size / 1024).toFixed(0)} KB -> ${file}`);
  for (const a of b.items) console.log('   ' + String(a.size).padStart(6) + '  ' + a.route);
});
