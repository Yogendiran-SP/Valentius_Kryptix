# AI-C1 · Sonoravell Docs Assistant

A deployed knowledge-base assistant for the Valentius Kryptix AI internship. It uses the exact 22 Markdown documents from [AI-3](https://github.com/Yogendiran-SP/Valentius_Kryptix/tree/ai-3_rag_system/ai3-rag-system), pinned to the [Sonoravell alpha snapshot](https://github.com/Yogendiran-SP/sonoravell-studio/tree/2a8007ac9d04b44a8a544b33d4c6fda3dc2aa80a). It does not query the live repository or the general web.

## Verify retrieval
1. Ask **Which native Session versions can Sonoravell Studio open, and what audio format does Export produce?** Expect versions 1–4 and 48 kHz, 16-bit stereo WAV. Follow the cited excerpt to the pinned README.
2. Ask **How much does a Sonoravell Enterprise subscription cost per month?** Expect the assistant to say it does not know from this snapshot.
3. Choose **Search documents only** to inspect semantic retrieval separately from Gemini.

## How it works
- AI-1: the backend calls Gemini with a server-only API key. AI-2: a system prompt restricts answers to provided excerpts; a JSON schema requests citations, which the backend checks against the retrieved chunk IDs. The UI shows the original excerpts, not model-written quotes.
- AI-3: the same corpus and BGE-small-en-v1.5 model family, with overlapping chunks (up to 400 tokens, target 60 overlap) and CLS-pooled, normalized ONNX embeddings. The hosting adaptation replaces the local Chroma service with a build-generated immutable vector index. At request time it embeds the question and ranks all vectors by cosine similarity, taking the top five.
- AI-4: a responsive web UI with example questions, expanded sources, loading feedback, a search-only mode and visible errors. This is a separate app; CodeLens is unchanged.

## Run locally
Install Node 24, run `npm ci`, then `npm run build`. The build downloads the pinned BGE ONNX model from Hugging Face and creates the vector index. Copy `.env.example` to `.env` and set your key privately. Run `node --env-file=.env scripts/dev.js` and open http://localhost:3000. Without a key, document search still works. `npm test` runs after the index build.

## Deploy
Use Vercel with framework preset **Other** and the repository root. `vercel.json` configures the build, public assets and Node API. Set `GEMINI_API_KEY` as a sensitive Production variable and redeploy. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`. Never commit secrets or generated files.

The app relays the question and retrieved public excerpts to Gemini. Don't enter confidential information. The generated answer is constrained and its citations checked, but not a substitute for reading the cited source and verifying a claim.
