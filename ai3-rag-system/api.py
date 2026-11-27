from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from rag import retrieve, generate, compare

app = FastAPI(title='Document RAG System')

class Question(BaseModel):
    question: str = Field(min_length=1,max_length=2000)
    k: int = Field(default=5,ge=1,le=10)

@app.post('/retrieve')
def retrieval(req: Question):
    try:
        return retrieve(req.question,req.k)
    except Exception as exc:
        raise HTTPException(500, detail=str(exc)) from exc

@app.post('/ask')
def ask(req: Question):
    try:
        chunks = retrieve(req.question,req.k)
        return {'answer':generate(req.question,chunks),'retrieved_chunks':chunks}
    except Exception as exc:
        raise HTTPException(500, detail=str(exc)) from exc

@app.post('/compare')
def comparison(req: Question):
    try:
        return compare(req.question,req.k)
    except Exception as exc:
        raise HTTPException(500, detail=str(exc)) from exc
