'use client';
import {useRef,useState} from 'react';
import ReactMarkdown from 'react-markdown';
import {MAX_CODE,LANGUAGES,FOCUSES,validate} from '../lib/review.mjs';
const SAMPLE='def average(scores):\n    total = 0\n    for i in range(len(scores) + 1):\n        total += scores[i]\n    return total / len(scores)\n\nprint(average([]))';
export default function Home(){
 const [code,setCode]=useState(''),[language,setLanguage]=useState('Auto-detect'),[focus,setFocus]=useState('General review');
 const [status,setStatus]=useState('idle'),[output,setOutput]=useState(''),[error,setError]=useState(''),[copied,setCopied]=useState(false);
 const active=useRef(null);const busy=status==='loading'||status==='streaming';
 async function review(event){
  event.preventDefault();if(active.current)return;
  setError('');setCopied(false);
  const body={code,language,focus};const invalid=validate(body);
  if(invalid){setError(invalid);return;}
  const controller=new AbortController();active.current=controller;setOutput('');setStatus('loading');
  let completed=false;
  try{
   const response=await fetch('/api/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
   if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload.error||'Review request failed. Please retry.');}
   if(!response.body)throw new Error('No response stream received.');
   const reader=response.body.getReader(),decoder=new TextDecoder();let pending='';
   try{
    while(true){
     const {done,value}=await reader.read();pending+=decoder.decode(value||new Uint8Array(),{stream:!done});
     let index;
     while((index=pending.indexOf('\n'))!==-1){
      const line=pending.slice(0,index);pending=pending.slice(index+1);if(!line.trim())continue;
      const data=JSON.parse(line);
      if(data.type==='error')throw new Error(data.message);
      if(data.type==='delta'){setOutput(old=>old+data.text);setStatus('streaming');}
      if(data.type==='done')completed=true;
     }
     if(done)break;
    }
   }finally{try{await reader.cancel();}catch{}reader.releaseLock();}
   if(!completed)throw new Error('Review did not finish. Please retry.');
   setStatus('done');
  }catch(e){if(controller.signal.aborted){setStatus('stopped');}else{setError(e.message||'Unexpected error.');setStatus('error');}}
  finally{active.current=null;}
 }
 async function copy(){try{await navigator.clipboard.writeText(output);setCopied(true);}catch{setError('Clipboard access failed. Select and copy the review manually.');}}
 function clear(){setCode('');setOutput('');setError('');setStatus('idle');setCopied(false);}
 return <><header className="top"><div className="brand"><span className="logo" aria-hidden="true">CL</span><span>CodeLens<span className="tag">AI CODE REVIEW</span></span></div><span className="task">AI-4 / Internship project</span></header>
 <main><section className="intro"><div className="eyebrow">DEVELOPER WORKSPACE / 01</div><h1>Find issues before<br className="desktop"/> they become bugs.</h1><p>Get a focused, actionable review of your source code. Choose a language and review focus, then inspect the results as they arrive.</p><div className="chips"><span>Server-side AI</span><span>Live streaming</span><span>No code execution</span></div></section>
 <div className="workspace"><form className="panel" onSubmit={review}><div className="panelhead"><div><div className="eyebrow">01 / INPUT</div><h2>Source code</h2></div><button type="button" className="secondary" disabled={busy} onClick={()=>{setCode(SAMPLE);setLanguage('Python');setError('');}}>Load sample</button></div>
 <div className="fields"><label>Language<select value={language} onChange={e=>setLanguage(e.target.value)} disabled={busy}>{LANGUAGES.map(x=><option key={x}>{x}</option>)}</select></label><label>Review focus<select value={focus} onChange={e=>setFocus(e.target.value)} disabled={busy}>{FOCUSES.map(x=><option key={x}>{x}</option>)}</select></label></div>
 <label htmlFor="code">Code snippet</label><div className="editor"><div className="editorbar"><span className="dot"/> <span>source / snippet</span><span>{language}</span></div><textarea id="code" value={code} onChange={e=>{setCode(e.target.value);setError('');}} spellCheck={false} maxLength={MAX_CODE+1} disabled={busy} placeholder="// Paste your code here..." aria-describedby="count"/><div id="count" className={code.length>MAX_CODE?'count danger':'count'}>{code.length.toLocaleString()} / {MAX_CODE.toLocaleString()} characters</div></div>
 <p className="small">Only submit code you are allowed to share. Code is sent to an AI provider for analysis; remove secrets and confidential data.</p>
 {error&&<div role="alert" className="alert">{error}</div>}
 <div className="actions">{busy?<button type="button" className="primary" onClick={()=>active.current?.abort()}>Stop review</button>:<button className="primary" type="submit">Run code review <span aria-hidden="true">→</span></button>}<button className="secondary" type="button" disabled={busy} onClick={clear}>Clear</button></div></form>
 <section className="panel result" aria-label="Review report"><div className="panelhead"><div><div className="eyebrow">02 / OUTPUT</div><h2>Review report</h2></div><button type="button" className="secondary" disabled={!output} onClick={copy}>{copied?'Copied':'Copy review'}</button></div>
 <div className="status" role="status"><span className={'statusdot '+(busy?'working':status==='done'?'success':status==='error'?'failed':'')}/>{({idle:'Ready for input',loading:'Connecting to AI reviewer…',streaming:'Reviewing live…',done:'Review complete',error:'Review failed',stopped:'Review stopped'})[status]}</div>
 {output?<><div className="markdown"><ReactMarkdown>{output}</ReactMarkdown></div>{busy&&<div className="streamline"/>}{(status==='error'||status==='stopped')&&<p className="small">Partial report — not a completed review.</p>}</>:<div className="empty"><span className="symbol" aria-hidden="true">{busy?'•••':'⌘'}</span><h3>{busy?'Analyzing your code':status==='error'?'Review unavailable':'Your review appears here'}</h3><p>{busy?'The report will stream as it is generated.':status==='error'?'See the error message and try again.':'Inspect prioritized findings, suggested fixes, and verification steps in one place.'}</p><div className="previewtags"><span>01 Summary</span><span>02 Findings</span><span>03 Suggested fixes</span><span>04 Verification</span></div></div>}
 </section></div><footer><span>CodeLens / Valentius Kryptix AI Internship</span><span>AI-generated suggestions · Verify before applying</span></footer></main></>;
}
