import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {packageCounts,additionalSections} from './model.mjs';
const data=JSON.parse(await fs.readFile('content.json','utf8'));
if(data.packages.length!==9||data.palette.length!==20)throw new Error('Ожидаются 9 пакетов и 20 цветов');
const guests=new Set(data.packages.map(p=>p.guests));if(guests.size!==9)throw new Error('Пакеты повторяются');
data.packages.forEach(p=>packageCounts(p.guests));
const assets=new Set(['fonts/montserrat-regular.ttf','fonts/cormorant.ttf','fonts/montserrat.woff2','fonts/cormorant.woff2','vendor/jspdf.umd.min.js']);
const itemIds=new Set();
for(const key of ['ceremony','tableCompositions','presidiumFlorals','presidiumBackdrops','napkins','tablecloths'])for(const item of data[key]){
  if(!item.title||!item.id||!item.image)throw new Error('У варианта нет названия или кода');
  if(itemIds.has(item.id))throw new Error('У варианта повторяется код');
  if(item.sourceType!=='provided'&&(!item.sourceUrl||!item.catalogId))throw new Error('У каталожной позиции нет источника или артикула');
  itemIds.add(item.id);
  if(item.image){if(!/^assets\/[\w.-]+$/.test(item.image))throw new Error('Используйте локальные изображения assets/');assets.add(item.image);}
  for(const photo of item.photos||[]){
    if(!/^assets\/[\w.-]+$/.test(photo.src)||!photo.alt||!photo.label)throw new Error('У фотографии нет пути, описания или подписи');
    assets.add(photo.src);
  }
}
for(const group of data.venueVisualizations||[])for(const photo of group.photos){if(!/^assets\/[\w.-]+$/.test(photo.src)||!photo.alt||!photo.label)throw new Error('Проверьте фото визуализации');assets.add(photo.src);}
for(const section of additionalSections)for(const item of data[section.key]||[]){if(!/^assets\/[\w.-]+$/.test(item.image)||!item.title||!item.alt||!item.url.startsWith('https://catalog.ameli-rental.ru/catalog/'))throw new Error('Проверьте дополнительную позицию');assets.add(item.image);}
for(const photo of data.portfolio||[]){if(!photo.alt||!photo.width||!photo.height)throw new Error('Проверьте фото портфолио');for(const src of [photo.src,photo.thumb]){if(!/^assets\/[\w.-]+$/.test(src))throw new Error('Проверьте путь портфолио');assets.add(src);}}
for(const [source,preview] of Object.entries(data.imagePreviews||{})){
  if(!assets.has(source)||!preview.variants?.length)throw new Error('Превью не связано с фотографией коллекции');
  for(const image of preview.variants){
    if(!/^assets\/preview-[\w.-]+\.webp$/.test(image.src)||!Number.isInteger(image.width)||image.width<1||!Number.isInteger(image.height)||image.height<1)throw new Error('Проверьте изображение превью');
    assets.add(image.src);
  }
}
const retained=JSON.parse(await fs.readFile('retained-assets.json','utf8'));
if(retained.schema!==1||!Array.isArray(retained.assets))throw new Error('Invalid retained asset manifest');
for(const asset of retained.assets){
  if(!/^assets\/[\w.-]+$/.test(asset.src)||!/^[a-f0-9]{64}$/.test(asset.sha256))throw new Error('Invalid retained asset path or digest');
  const bytes=await fs.readFile(asset.src);
  if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)throw new Error('Retained asset changed: '+asset.src);
  assets.add(asset.src);
}
for(const asset of assets)await fs.access(asset);
await fs.rm('dist',{recursive:true,force:true});
await fs.mkdir('dist',{recursive:true});
const sourceFiles=['index.html','styles.css','app.js','model.mjs','pdf.mjs','robots.txt'];
const sources=Object.fromEntries(await Promise.all(sourceFiles.map(async file=>[file,await fs.readFile(file,'utf8')])));
const content=JSON.stringify(data);
const version=createHash('sha256').update(Object.values(sources).join('')+content).digest('hex').slice(0,12);
for(const [file,source] of Object.entries(sources)){
  let output=source;
  if(file==='index.html')output=output.replace('href="styles.css"',`href="styles.css?v=${version}"`).replace('src="app.js"',`src="app.js?v=${version}"`);
  if(file==='app.js'||file==='pdf.mjs')output=output.replaceAll("'./model.mjs'",`'./model.mjs?v=${version}'`).replaceAll("'./pdf.mjs'",`'./pdf.mjs?v=${version}'`).replace("fetch('content.json')",`fetch('content.json?v=${version}')`);
  await fs.writeFile(path.join('dist',file),output);
}
await fs.writeFile('dist/content.json',content);
for(const asset of assets){await fs.mkdir(path.dirname(path.join('dist',asset)),{recursive:true});await fs.copyFile(asset,path.join('dist',asset));}
console.log(`Готово: 9 пакетов, 20 цветов, ${assets.size} проверенных файлов. Версия ${version}.`);

// The Timeweb release keeps the previous site's public assets available for cached pages.
// GitHub Pages and the standard ZIP still use the legacy build as a fallback.
if (process.argv.includes('--constructor') || process.env.GITHUB_WORKFLOW === 'Publish setdecor to Timeweb') {
  execFileSync('git', ['submodule', 'update', '--init', '--checkout', '--depth', '1', '--', 'constructor'], {stdio: 'inherit'});
  const constructorGit = (...args) => execFileSync('git', ['-C', 'constructor', ...args], {encoding: 'utf8'});
  const revision = constructorGit('rev-parse', 'HEAD').trim();
  constructorGit('diff-index', '--quiet', 'HEAD', '--');
  const publicPath = 'assets/constructor';
  const constructorFiles = constructorGit('ls-files', '-z').split('\0').filter(file =>
    /^(?:assets|fonts|vendor)\//.test(file) || /^[\w.-]+\.js$/.test(file),
  );
  if (constructorFiles.includes('presidium-scene.js')) {
    const { validatePublishedLayers } = await import('./constructor/scripts/presidium-layers.mjs');
    const linkedPositions = await validatePublishedLayers('constructor', constructorFiles);
    console.log(`Фотослои президиума: ${linkedPositions} позиций.`);
  }
  for (const file of constructorFiles) {
    const source = path.join('constructor', file);
    const target = path.join('dist', publicPath, file);
    if (!(await fs.lstat(source)).isFile()) throw new Error(`Expected a regular constructor file: ${file}`);
    await fs.mkdir(path.dirname(target), {recursive: true});
    await fs.copyFile(source, target);
  }

  // The root URL hosts the constructor while the existing receiver serves its files from assets/.
  const constructorPage = (await fs.readFile('constructor/index.html', 'utf8'))
    .replace('<head>', `<head>\n  <base href="/${publicPath}/">\n  <meta name="setdecor-constructor-revision" content="${revision}">`)
    .replaceAll('href="#', 'href="/#')
    .replace(/^ +<small>Тестовая версия конструктора<\/small>\n/m, '')
    .replace(/^ +<p class="hint">Тестовая подборка сохраняется у вас\.<\/p>\n/m, '');
  await fs.writeFile('dist/index.html', constructorPage);
  console.log(`Конструктор ${revision}: ${constructorFiles.length} файлов.`);
}
