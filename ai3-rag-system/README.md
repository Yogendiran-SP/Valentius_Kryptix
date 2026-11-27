# AI-3 — RAG System | Sonoravell Studio Documentation Assistant

This project is part of my AI internship at Valentius Kryptix. I built a Retrieval-Augmented Generation (RAG) system that answers questions based on my own documents instead of relying only on the LLM's existing knowledge.

For this task, I used the engineering documentation from my [Sonoravell Studio](https://github.com/Yogendiran-SP/sonoravell-studio) project. I chose these documents because they contain project-specific information that a normal LLM may not know. This also gives the RAG system a practical use as a documentation assistant for my DAW project.

## Technologies Used

| Technology | Purpose |
| --- | --- |
| Python | Core implementation |
| PyMuPDF | PDF text extraction |
| Sentence Transformers (BGE-small) | Text embeddings |
| ChromaDB | Local vector database |
| Google Gemini API | Answer generation |
| FastAPI | Backend API |
| Streamlit | User interface |

I implemented the RAG pipeline directly in Python without using LangChain for orchestration, so I could understand how each stage works.

## How It Works

```mermaid
flowchart TD
    A[Source documents] --> B[Text extraction and chunking]
    B --> C[BGE-small embeddings]
    C --> D[(ChromaDB)]
    E[User question] --> F[Question embedding]
    F --> G[Top-k similarity search]
    D --> G
    G --> H[Retrieved context + question]
    H --> I[Gemini]
    I --> J[Grounded answer with source references]
```

1. I collect the Markdown documentation from Sonoravell Studio.
2. The documents are split into chunks of up to 400 tokens with a 60-token overlap.
3. Each chunk is converted into a normalized 384-dimensional vector using `BAAI/bge-small-en-v1.5` and stored in ChromaDB along with its text and metadata.
4. When a question is asked, the same embedding model converts it into a vector. ChromaDB retrieves the most relevant chunks using cosine distance.
5. The retrieved text is passed to Gemini along with the question and instructions to answer using only the provided evidence.
6. The generated answer and retrieved sources are displayed in the Streamlit UI.

## Setup

I tested this project on Windows using Python 3.11.15. Run the following commands from the `ai3-rag-system` folder using PowerShell:

```powershell
python --version
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Add your Gemini API key and an available Gemini model ID in `.env`:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=your_available_gemini_model_id
```

Use your own credentials. Do not commit the `.env` file. To list the available model IDs:

```powershell
python -c "from dotenv import load_dotenv; load_dotenv(); from google import genai; c=genai.Client(); print('\n'.join(m.name for m in c.models.list()))"
```

## Document Collection and Ingestion

The `prepare_corpus.py` script copies the root README and the Markdown files inside `docs/` from a local Sonoravell Studio checkout. It also records the source commit, filenames, word count and estimated page count in `source_manifest.json`.

If the document snapshot is already present in `documents/sonoravell/`, skip the cloning and preparation commands and run ingestion directly. Otherwise, use the following commands to reproduce the snapshot I tested:

```powershell
git clone https://github.com/Yogendiran-SP/sonoravell-studio.git _source_repo
git -C _source_repo checkout 2a8007ac9d04b44a8a544b33d4c6fda3dc2aa80a
python prepare_corpus.py _source_repo
```

```powershell
python rag.py ingest
```

The first ingestion downloads the embedding model. The vector database is stored locally in `chroma_db/` and is rebuilt each time ingestion is run. The application also supports `.pdf` and `.txt` files inside `documents/`. PDFs without extractable text require separate OCR, which is not implemented. Ingestion requires at least 5,000 words of content.

### Actual Ingestion Results

| Metric | Result |
| --- | --- |
| Source documents | 22 Markdown files |
| Total words | 15,912 |
| Estimated pages (500 words/page) | 31.8 |
| Total indexed chunks | 80 |
| Maximum chunk size | 400 tokens |
| Configured overlap | 60 tokens |
| Vector dimensions | 384 |
| Similarity metric | Cosine distance |

The corpus exceeds the assignment's 10–20 page requirement based on the word-count estimate. The actual ingestion statistics are saved in `ingestion_stats.json`.

## Retrieval Testing

Before testing generation, I tested whether the vector database could retrieve relevant information for a given question.

```powershell
python rag.py retrieve "Which native Session versions can Sonoravell Studio open, and what audio format does Export produce?" --k 5
```

The complete answer was found in `sonoravell/README.md`, chunk 2, at retrieval rank 3 with a cosine distance of 0.2212. This showed me why retrieving multiple chunks is useful, as the first result does not always contain the complete answer.

I also tested the question about Offline Desktop Alpha acceptance criteria. The acceptance report appeared at rank 1 with a distance of 0.2182 and contained several relevant criteria.

## With RAG vs. Without RAG

I tested both approaches using the same Gemini model, question and temperature. The difference is that the RAG mode receives the retrieved documents and additional grounding instructions. Neither mode uses web search.

```powershell
python rag.py compare "Which native Session versions can Sonoravell Studio open, and what audio format does Export produce?" --k 5
```

**Question:** Which native Session versions can Sonoravell Studio open, and what audio format does Export produce?

**Without RAG — Actual CLI response:**

> I do not know, as there is no widely recognized audio software or digital audio workstation (DAW) known as "Sonoravell Studio."

**With RAG — Actual CLI response:**

> Based on the provided documentation, Sonoravell Studio can open Sessions in versions 1 through 4 [3]. Export produces a 48 kHz, 16-bit stereo WAV format [3].

I verified the answer against the [original README at the tested commit](https://github.com/Yogendiran-SP/sonoravell-studio/blob/2a8007ac9d04b44a8a544b33d4c6fda3dc2aa80a/README.md). The citation `[3]` refers to the third retrieved result, which contains chunk 2 of the source README.

The normal LLM was unable to answer this project-specific question, whereas the RAG system provided the correct information using my documents. The actual CLI responses and retrieved excerpts are saved in [comparison.json](comparison.json) and [comparison.md](comparison.md).

### Comparison Mode — UI Output

![With RAG vs. Without RAG](screenshots/rag-comparison.png)

## Additional Testing

### Insufficient Evidence Test

I wanted to check what would happen if the user asked a question that was not answered by the retrieved documents.

**Question:** What is the official subscription price of Sonoravell Studio Enterprise Edition?

**Actual response:**

> I do not know, as the provided sources do not mention an Enterprise Edition or subscription pricing.

In this test, the model did not invent a subscription price even though five chunks were retrieved.

![Insufficient evidence test](screenshots/insufficient-evidence.png)

### Retrieval-Only Mode

**Question:** How does Sonoravell Studio recover interrupted audio recordings?

| Rank | Document | Chunk | Cosine distance |
| --- | --- | --- | --- |
| 1 | README.md | 4 | 0.235 |
| 2 | RECORDING_RECOVERY.md | 2 | 0.241 |
| 3 | README.md | 1 | 0.258 |
| 4 | HARDWARE_QUALIFICATION.md | 2 | 0.271 |
| 5 | CURRENT_BASELINE.md | 1 | 0.281 |

The system returned the dedicated recording recovery document at rank 2. The screenshot shows the retrieved source list, rather than verification of the complete recovery procedure.

![Retrieval-only mode](screenshots/retrieval-only.png)

## Running the Application

**Terminal 1 — FastAPI backend:**

```powershell
python -m uvicorn api:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Streamlit frontend:**

```powershell
.\.venv\Scripts\Activate.ps1
python -m streamlit run app.py
```

Open `http://localhost:8501` for the UI and `http://127.0.0.1:8000/docs` for the API documentation.

The UI has three modes: comparison with and without RAG, RAG answer, and retrieval only. The number of retrieved chunks can be adjusted from 1 to 10. I tested all three modes successfully on 27 November 2026.

## Unit Testing

```powershell
python -m unittest test_chunking -v
```

All four chunking tests passed: empty input, invalid overlap, overlap and coverage, and sentence boundaries. These use a simple tokenizer double; they do not measure actual retrieval or generation quality.

## What I Learned

Through this task, I learned how document chunking, embeddings, vector databases, semantic retrieval and LLM generation work together. I also understood that RAG does not train the model on my documents. It retrieves relevant information and provides it as context during answer generation.

The results showed that retrieval quality matters just as much as the generation prompt. This system works for the tested questions, but it is still a local prototype. Markdown table rows may split between chunks, source citations need verification, and more questions would be needed to measure overall accuracy and hallucination resistance.

## AI Usage

I used AI assistance during the development of this project and ran the ingestion, retrieval, generation and UI tests locally. The results and screenshots included in this README are from my actual tests.
