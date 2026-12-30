// Рахує відбиток усіх файлів застосунку й записує його в sw.js: так телефони дізнаються про нову версію.
import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const at = f => new URL('../' + f, import.meta.url), sw = readFileSync(at('sw.js'), 'utf8'), files = JSON.parse(sw.match(/FILES = (\[.*?\])/s)[1].replaceAll("'", '"')), h = createHash('sha256');
for (const f of files) h.update(readFileSync(at(f === './' ? 'index.html' : f))); h.update(sw.replace(/VERSION = '.*?'/, ''));
const v = h.digest('hex').slice(0, 10); writeFileSync(at('sw.js'), sw.replace(/VERSION = '.*?'/, `VERSION = '${v}'`)); console.log('версія', v);
