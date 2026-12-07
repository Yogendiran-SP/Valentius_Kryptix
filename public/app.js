const $= id=>document.getElementById(id);
const form=$('ask'), field=$('question'), status=$('status'), error=$('error'), result=$('result');
const buttons=[...form.querySelectorAll('button')];
const samples=[...document.querySelectorAll('[data-question]')];
for(const btn of samples)btn.addEventListener('click',()=>{field.value=btn.dataset.question;field.focus();});

const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
function detail(item, cited){
  const d=make('details'), s=make('summary','['+item.id+'] '+item.path+' · chunk '+item.chunk);
  const a=make('a','Open pinned document ↗'); a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';
  d.append(s);
  if(cited){d.open=true;for(const quote of (item.quotes||[item.quote]))d.append(make('blockquote',quote)); const full=make('details');full.append(make('summary','Read full source excerpt'),make('p',item.excerpt));d.append(full);}
  else d.append(make('p',item.excerpt));
  d.append(a);return d;
}
function show(data,mode){
  const cited=data.sources||[], retrieved=data.retrieved||[];
  $('result-title').textContent=mode==='search'?'Search results':data.supported?'Grounded answer':data.answer?'Not in the documents':'Retrieved documents';
  $('answer').textContent=data.answer||'';
  $('sources').replaceChildren(...cited.map(s=>detail(s,true)));
  $('retrieved').replaceChildren();
  if(retrieved.length){
    if(mode==='search'||!cited.length){
      $('retrieved').append(...retrieved.map(s=>detail(s,false)));
    }else{
      const more=make('details');more.append(make('summary','Inspect all '+retrieved.length+' retrieved excerpts'),...retrieved.map(s=>detail(s,false)));
      $('retrieved').append(more);
    }
  }
  result.hidden=false;
}
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const question=field.value.trim(),mode=e.submitter?.value||'answer';
  if(question.length<3){error.textContent='Enter at least 3 characters.';error.hidden=false;return;}
  error.hidden=true;result.hidden=true;status.hidden=false;
  status.textContent=mode==='search'?'Searching the document index…':'Searching the docs and checking citations…';
  [...buttons,...samples].forEach(b=>b.disabled=true);
  field.readOnly=true;form.setAttribute('aria-busy','true');
  try{
    const response=await fetch('/api/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question,mode}),signal:AbortSignal.timeout(55000)});
    const data=await response.json();
    if(!response.ok){
      if(data.retrieved?.length)show(data,mode);
      throw new Error(data.error||'The request failed. Please try again.');
    }
    show(data,mode);
    status.textContent=mode==='search'?'Search complete.':'Answer ready.';
  }catch(err){
    status.hidden=true;
    error.textContent=err.name==='TimeoutError'?'This request took too long. Try again or search the documents.':err instanceof SyntaxError||err instanceof TypeError?'Could not reach the assistant. Please try again.':err.message;
    error.hidden=false;
  }finally{
    [...buttons,...samples].forEach(b=>b.disabled=false);
    field.readOnly=false;form.removeAttribute('aria-busy');
  }
});
