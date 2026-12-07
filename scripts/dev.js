import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {POST} from '../api/ask.js';

const files={'/':'index.html','/app.js':'app.js','/styles.css':'styles.css'};
const type={'index.html':'text/html','app.js':'text/javascript','styles.css':'text/css'};
const port=Number(process.env.PORT||3000);
createServer(async (req,res)=>{
  try{
    if(req.url==='/api/ask'&&req.method==='POST'){
      let body='';
      for await(const data of req){body+=data;if(body.length>3500){res.writeHead(413).end();return;}}
      const answer=await POST(new Request('http://localhost/api/ask',{method:'POST',headers:req.headers,body}));
      res.writeHead(answer.status,Object.fromEntries(answer.headers)).end(await answer.text());
      return;
    }
    const f=files[req.url];
    if(!f){res.writeHead(404).end();return;}
    res.writeHead(200,{'content-type':type[f]}).end(await readFile(new URL('../public/'+f,import.meta.url)));
  } catch {if(!res.headersSent)res.writeHead(500);res.end();}
}).listen(port,'127.0.0.1',()=>console.log('http://localhost:'+port));
