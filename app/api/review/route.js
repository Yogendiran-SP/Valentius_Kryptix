import { getVercelOidcToken } from '@vercel/oidc';
import {MAX_BODY,validate,SYSTEM_PROMPT,buildPrompt,parseProviderStream} from '../../../lib/review.mjs';
export const runtime='nodejs';
export const maxDuration=60;
const json=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
const hits=new Map(); // best effort per warm server instance; not a distributed quota.
function allow(ip){
 const now=Date.now();
 for(const [key,value] of hits){if(value.until<=now) hits.delete(key);}
 const entry=hits.get(ip)||{count:0,until:now+60000};
 if(entry.count>=4||hits.size>=10000&&!hits.has(ip)) return false;
 entry.count++;hits.set(ip,entry);return true;
}
async function boundedJSON(request){
 const reader=request.body?.getReader();
 if(!reader) throw new Error('invalid');
 let bytes=0;const decoder=new TextDecoder();let text='';
 try{
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BODY)throw new Error('large');text+=decoder.decode(value,{stream:true});}
  return JSON.parse(text+decoder.decode());
 }finally{try{await reader.cancel();}catch{}reader.releaseLock();}
}
export async function POST(request){
 if(!request.headers.get('content-type')?.includes('application/json')) return json('Expected JSON input.',415);
 let body;
 try{body=await boundedJSON(request);}catch(e){return json(e.message==='large'?'Request is too large.':'Invalid JSON input.',e.message==='large'?413:400);}
 const error=validate(body);if(error)return json(error,400);
 const ip=request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||'local';
 if(!allow(ip))return json('Too many reviews. Please try again in one minute.',429);
 const alternate=Boolean(process.env.LLM_BASE_URL);
 let key=alternate?process.env.LLM_API_KEY:process.env.AI_GATEWAY_API_KEY;
 if(!alternate&&!key){
  // Use the provider SDK's short-lived, server-side invocation token.
  try{key=await getVercelOidcToken();}catch{/* Local development may have no OIDC context. */}
 }
 const base=alternate?process.env.LLM_BASE_URL:'https://ai-gateway.vercel.sh/v1';
 const model=process.env.LLM_MODEL?.trim()||(!alternate?'openai/gpt-4.1-mini':null);
 if(!key||!model)return json('The AI service is not configured. Contact the app administrator.',503);
 let endpoint;
 try{
  endpoint=new URL(base);
  const local=['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname);
  if((endpoint.protocol!=='https:'&&!(local&&endpoint.protocol==='http:'))||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw new Error('invalid');
  endpoint.pathname=endpoint.pathname.replace(/\/+$/,'')+'/chat/completions';
 }catch{return json('The AI service is not configured. Contact the app administrator.',503);}
 const timeout=AbortSignal.timeout(50000);
 const signal=AbortSignal.any([request.signal,timeout]);
 let upstream;
 try{
  upstream=await fetch(endpoint.toString(),{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:SYSTEM_PROMPT},{role:'user',content:buildPrompt(body)}],stream:true,max_tokens:1800,temperature:0.2}),signal,cache:'no-store',redirect:'error'});
 }catch{
  if(timeout.aborted)return json('The AI service timed out. Please retry.',504);
  return json('Could not reach the AI service. Please retry.',502);
 }
 if(!upstream.ok||!upstream.body){
  console.warn('Review provider status',upstream.status);
  return json(upstream.status===429?'AI service rate limit reached. Try again later.':'AI service unavailable or not authorized. Please try later.',upstream.status===429?429:502);
 }
 const encoder=new TextEncoder();
 const iterator=parseProviderStream(upstream.body);
 const encode=(data)=>encoder.encode(JSON.stringify(data)+'\n');
 let received=false;
 const stream=new ReadableStream({
  async pull(controller){
   try{
    const {done,value}=await iterator.next();
    if(done){controller.enqueue(encode(received?{type:'done'}:{type:'error',message:'No review was generated. Try again.'}));controller.close();}
    else{received=true;controller.enqueue(encode({type:'delta',text:value}));}
   }catch{controller.enqueue(encode({type:'error',message:'The review was interrupted or truncated. Please retry.'}));controller.close();}
  },
  async cancel(){try{await iterator.return();}catch{}}
 });
 return new Response(stream,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store, no-transform','X-Content-Type-Options':'nosniff','X-Accel-Buffering':'no'}});
}
