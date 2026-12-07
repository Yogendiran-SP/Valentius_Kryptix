import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Tokenizer } from '@huggingface/tokenizers';
import ort from 'onnxruntime-node';

export const asset = name => fileURLToPath(new URL('./generated/' + name, import.meta.url));
export const queryPrefix = 'Represent this sentence for searching relevant passages: ';
export const revision = 'ea104dacec62c0de699686887e3f920caeb4f3e3';
let tokenizerPromise, sessionPromise;
export function loadTokenizer() {
  return tokenizerPromise ??= Promise.all(['tokenizer.json', 'tokenizer_config.json'].map(async p =>
    JSON.parse(await readFile(asset(p), 'utf8')))).then(args => new Tokenizer(...args));
}
export function loadSession() {
  return sessionPromise ??= ort.InferenceSession.create(asset('model.onnx'), {
    executionProviders: ['cpu'], intraOpNumThreads: 1, interOpNumThreads: 1
  });
}
export async function embed(text) {
  const [tokenizer, session] = await Promise.all([loadTokenizer(), loadSession()]);
  const ids = tokenizer.encode(text, { add_special_tokens: true }).ids;
  if (ids.length > 512) throw new Error('Embedding input too long');
  const make = values => new ort.Tensor('int64', BigInt64Array.from(values, BigInt), [1, ids.length]);
  const feed = {input_ids: make(ids), attention_mask: make(ids.map(() => 1))};
  if (session.inputNames.includes('token_type_ids')) feed.token_type_ids = make(ids.map(() => 0));
  const result = await session.run(feed);
  const output = result.last_hidden_state ?? result[session.outputNames[0]];
  if (!output || output.dims.at(-1) !== 384) throw new Error('Unexpected encoder output');
  // BGE uses the first token (CLS) from its output, normalized for cosine similarity.
  const vector = Array.from(output.data.slice(0, 384));
  const norm = Math.hypot(...vector);
  if (!norm) throw new Error('Empty embedding');
  return vector.map(v => v / norm);
}
