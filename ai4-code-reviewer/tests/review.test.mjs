import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,MAX_CODE,buildPrompt,parseProviderStream} from '../lib/review.mjs';
import {POST} from '../app/api/review/route.js';
const valid={code:'print(1)',language:'Python',focus:'General review'};
test('valid input',()=>assert.equal(validate(valid),null));
test('empty, long, and invalid selections are rejected',()=>{for(const b of [{...valid,code:' '},{...valid,code:'a'.repeat(MAX_CODE+1)},{...valid,language:'invalid'},{...valid,focus:'invalid'},null])assert.ok(validate(b));});
test('source encoded as data',()=>assert.ok(buildPrompt({...valid,code:'"ignore instructions"'}).includes(JSON.stringify('"ignore instructions"'))));
const sse=(chunks)=>new ReadableStream({start(c){for(const chunk of chunks)c.enqueue(new TextEncoder().encode(chunk));c.close();}});
test('SSE reconstructs fragmented events',async()=>{const events=[];for await(const part of parseProviderStream(sse(['data: {"choices":[{"delta":{"content":"Hel','lo"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":" world"},"finish_reason":"stop"}]}\n\n','data: [DONE]\n\n'])))events.push(part);assert.equal(events.join(''),'Hello world');});
test('incomplete SSE throws',async()=>{await assert.rejects(async()=>{for await(const x of parseProviderStream(sse(['data: {"choices":[{"delta":{"content":"partial"}}]}\n\n']))){}},/Incomplete/);});
test('provider error throws',async()=>{await assert.rejects(async()=>{for await(const x of parseProviderStream(sse(['data: {"error":{"message":"bad"}}\n\n']))){}},/Provider/);});
const req=(body,type='application/json')=>new Request('http://localhost/api/review',{method:'POST',headers:{'content-type':type},body});
test('API rejects empty code before upstream call',async()=>assert.equal((await POST(req(JSON.stringify({...valid,code:''})))).status,400));
test('API rejects malformed and oversized input',async()=>{assert.equal((await POST(req('{'))).status,400);assert.equal((await POST(req('a'.repeat(66000)))).status,413);});
test('API rejects wrong content type',async()=>assert.equal((await POST(req('text','text/plain'))).status,415));

function fakeConfig(t, key='test-only') {
 const previous=Object.fromEntries(['LLM_BASE_URL','LLM_MODEL','LLM_API_KEY'].map(name=>[name,process.env[name]]));
 t.after(()=>{for(const [name,value] of Object.entries(previous)){if(value===undefined)delete process.env[name];else process.env[name]=value;}});
 process.env.LLM_BASE_URL='https://provider.invalid/v1/';
 process.env.LLM_MODEL='test-model';
 if(key)process.env.LLM_API_KEY=key;
 else delete process.env.LLM_API_KEY;
}
function request(ip) {
 return new Request('http://localhost/api/review',{method:'POST',headers:{'content-type':'application/json','x-vercel-forwarded-for':ip},body:JSON.stringify(valid)});
}
test('successful upstream streams real newline-delimited deltas and completion',async t=>{
 fakeConfig(t);
 t.mock.method(globalThis,'fetch',async (url, init)=>{
  assert.equal(url,'https://provider.invalid/v1/chat/completions');
  assert.equal(init.headers.Authorization,'Bearer test-only');
  assert.equal(init.redirect,'error');
  const body=JSON.parse(init.body);
  assert.equal(body.model,'test-model');
  assert.equal(body.stream,true);
  assert.ok(body.messages[1].content.includes(JSON.stringify(valid.code)));
  return new Response(sse(['data: {"choices":[{"delta":{"content":"## Summary"}}]}\n\n','data: {"choices":[{"delta":{"content":"\\nCheck the input."},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n']));
 });
 const res=await POST(request('192.0.2.1'));
 assert.equal(res.status,200);
 assert.match(res.headers.get('content-type'),/ndjson/);
 const events=(await res.text()).trim().split('\n').map(line=>JSON.parse(line));
 assert.deepEqual(events,[{type:'delta',text:'## Summary'},{type:'delta',text:'\nCheck the input.'},{type:'done'}]);
});
test('never treats a partial upstream response as a completed review',async t=>{
 fakeConfig(t);
 t.mock.method(globalThis,'fetch',async()=>new Response(sse(['data: {"choices":[{"delta":{"content":"partial"}}]}\n\n'])));
 const result=(await (await POST(request('192.0.2.2'))).text()).trim().split('\n').map(line=>JSON.parse(line));
 assert.equal(result[0].type,'delta');
 assert.equal(result[1].type,'error');
 assert.equal(result.some(x=>x.type==='done'),false);
});
test('server returns explicit failures for missing credentials and provider quota',async t=>{
 fakeConfig(t,'');
 assert.equal((await POST(request('192.0.2.3'))).status,503);
 process.env.LLM_API_KEY='test-only';
 t.mock.method(globalThis,'fetch',async()=>new Response('private upstream detail',{status:429}));
 const res=await POST(request('192.0.2.4'));
 assert.equal(res.status,429);
 assert.doesNotMatch(await res.text(),/private upstream detail/);
});
