import { retrieve,generate,ModelError } from '../lib/rag.js';

const reply = (data,status=200) => Response.json(data,{status,headers:{'cache-control':'no-store'}});
export async function POST(request) {
  let input;
  try {
    if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({error:'Send a JSON question.'},415);
    const body = await request.text();
    if (body.length > 3500) return reply({error:'The request is too large.'},413);
    input=JSON.parse(body);
  } catch { return reply({error:'Send a valid JSON question.'},400); }
  const question=typeof input?.question==='string'?input.question.trim():'';
  if (question.length<3||question.length>480) return reply({error:'Enter a question between 3 and 480 characters.'},400);
  let hits;
  try { hits=await retrieve(question); }
  catch (err) {
    console.warn('Retrieval failure:', err?.message);
    return reply({error:'Document search is temporarily unavailable. Please try again.'},503);
  }
  if (input.mode==='search') return reply({retrieved:hits});
  try { return reply({...await generate(question,hits),retrieved:hits}); }
  catch (err) {
    console.warn('Answer generation failure:',err instanceof ModelError?err.message:err?.name);
    const error=err?.status===429?'The answer service hit a request limit. Please wait a moment or use Search documents.':
      'The answer service is unavailable. You can still read the retrieved documents below.';
    return reply({error,retrieved:hits},err?.status===429?429:503);
  }
}
