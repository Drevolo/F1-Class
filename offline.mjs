// Run after Vite. Bundle the compiled assets for direct offline play.
import {readFileSync,writeFileSync} from 'node:fs';
const read = path => readFileSync(path,'utf8');
const asset = kind => {
  const name=read('dist/index.html').match(new RegExp('assets/[\\w-]+\\.'+kind))[0];
  return read('dist/'+name);
};
const js=asset('js').replaceAll(/<\/script/gi,'<\\/script');
writeFileSync('JOGAR.html','<!doctype html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>F1 Class • Carreira</title><style>'+asset('css')+'</style><body><div id="root"></div><script type="module">'+js+'</script></body></html>');
