import assert from 'node:assert/strict';
import test from 'node:test';
import {split} from '../lib/chunk.js';
import {retrieve,validateAnswer,generate,abstention} from '../lib/rag.js';
import {POST} from '../api/ask.js';

const question='Which native Session versions can Sonoravell Studio open, and what audio format does Export produce?';
const hit={id:1,excerpt:'Export writes 48 kHz, 16-bit stereo WAV files to disk.'};
test('chunker respects the budget and retains overlap and order',()=>{
  const rows=split('one two three four five six seven eight',s=>s.split(' ').length,4,1);
  assert.deepEqual(rows,['one two three four','four five six seven','seven eight']);
});
test('semantic retrieval finds the original source in its top five',async()=>{
  const hits=await retrieve(question);
  assert.equal(hits.length,5);
  assert.ok(hits.some(h=>h.path==='README.md'&&h.excerpt.includes('48 kHz')&&h.url.includes('2a8007ac9')));
  assert.ok(hits.every((h,i)=>!i||h.score<=hits[i-1].score));
});
test('unknown answer returns abstention',()=>assert.equal(validateAnswer({supported:false},[hit]).answer,abstention));
test('reject absent or fabricated citation',()=>{
  assert.equal(validateAnswer({supported:true,answer:'Example without a citation'},[hit]).supported,false);
  assert.equal(validateAnswer({supported:true,answer:'Example [2]',evidence:[{id:1,quote:hit.excerpt}]},[hit]).supported,false);
});
test('allow exact source citation',()=>assert.equal(validateAnswer({supported:true,answer:'It exports WAV [1].',evidence:[{id:1,quote:hit.excerpt}]},[hit]).sources.length,1));
test('model request includes sources and structured schema',async()=>{
  const result=await generate(question,[hit],{key:'dummy-test-key',send:async(url,opts)=>{
    const req=JSON.parse(opts.body);
    assert.equal(opts.headers['x-goog-api-key'],'dummy-test-key');
    assert.ok(req.contents[0].parts[0].text.includes(hit.excerpt));
    assert.ok(req.generationConfig.responseJsonSchema.properties.supported);
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({supported:true,answer:'It exports WAV [1].',evidence:[{id:1,quote:hit.excerpt}]})}]}}]});
  }});
  assert.equal(result.supported,true);
});
test('empty question rejected',async()=>{
  const res=await POST(new Request('http://localhost',{method:'POST',headers:{'content-type':'application/json'},body:'{"question":"  "}'}));
  assert.equal(res.status,400);
});
test('search API hits the index without a model credential',async()=>{
  const res=await POST(new Request('http://localhost',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question,mode:'search'})}));
  assert.equal(res.status,200);assert.equal((await res.json()).retrieved.length,5);
});

test('grouped citations show unmodified source excerpts',()=>{
  const data={supported:true,answer:'Exports WAV [1, 2].'};
  const result=validateAnswer(data,[hit,{id:2,excerpt:'Another original excerpt'}]);
  assert.equal(result.answer,'Exports WAV [1] [2].');
  assert.deepEqual(result.sources.map(s=>s.id),[1,2]);
  assert.equal(result.sources[0].excerpt,hit.excerpt);
});
