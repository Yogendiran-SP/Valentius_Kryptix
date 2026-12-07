import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { embed, loadTokenizer, asset, revision } from '../lib/embed.js';
import { split } from '../lib/chunk.js';

const manifest = JSON.parse(await readFile(new URL('../documents/sonoravell/source_manifest.json', import.meta.url)));
await mkdir(new URL('../lib/generated/', import.meta.url), {recursive:true});
for (const [name, remote, hash] of [
  ['tokenizer.json','tokenizer.json'], ['tokenizer_config.json','tokenizer_config.json'],
  ['model.onnx','onnx/model_quantized.onnx','6c9c6101a956d62dfb5e7190c538226c0c5bb9cb27b651234b6df063ee7dbfe4'],
]) {
  let bytes = await readFile(asset(name)).catch(() => null);
  if (!bytes) {
    const res = await fetch('https://huggingface.co/Xenova/bge-small-en-v1.5/resolve/'+revision+'/'+remote,
      {signal:AbortSignal.timeout(90000)});
    if (!res.ok) throw new Error('Model asset download failed: '+name+' ('+res.status+')');
    bytes = Buffer.from(await res.arrayBuffer());
  }
  if (hash && createHash('sha256').update(bytes).digest('hex') !== hash) throw new Error('Model hash mismatch');
  await writeFile(asset(name), bytes);
}
const tokenizer = await loadTokenizer();
const chunks = [];
for (const path of manifest.files) {
  const text = await readFile(new URL('../documents/sonoravell/'+path, import.meta.url),'utf8');
  let chunk = 0;
  for (const excerpt of split(text, s => tokenizer.encode(s, {add_special_tokens:false}).ids.length)) {
    chunks.push({path,chunk:++chunk,excerpt,vector:(await embed(excerpt)).map(x=>Number(x.toFixed(7)))});
  }
}
await writeFile(asset('index.json'),JSON.stringify({commit:manifest.commit,repo:manifest.repository,files:manifest.files,chunks}));
console.log('Indexed '+chunks.length+' chunks from '+manifest.files.length+' documents at '+manifest.commit);
