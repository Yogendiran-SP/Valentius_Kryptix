# AI-5 — LangChain Research Agent

A command-line AI agent developed for the Valentius Kryptix AI internship. It uses Gemini and LangChain's `create_agent` orchestration (built on LangGraph) to choose between live web search, precise arithmetic, and answering directly.

**Verification:** 17 local tests passed; all four live agent demonstration cases passed with `gemini-3.1-flash-lite`.

## Features

- **Calculator:** evaluates a complete arithmetic expression using a restricted Python AST. No arbitrary code execution.
- **Web search:** retrieves real web results with snippets and source URLs via DDGS.
- **Autonomous selection:** Gemini chooses whether either tool is needed based on the question and tool descriptions.
- **Multi-step research:** web search can supply a number that Gemini passes to the calculator.
- **Execution trace:** logs tool names, arguments, purposes, outcomes, final responses, and demo checks.
- **Failure handling:** returns errors as tool results, handles model API failures separately, and bounds the tool phase using middleware.

## Project structure

```text
agent.py            CLI, model setup, tools, middleware, and demonstration checks
agent_logic.py      Pure helpers for log formatting, finalization, and quota errors
tools_impl.py       Arithmetic and web search implementations
test_tools.py       Calculator tests
test_agent_logic.py Tool policy, formatting, and error-handling tests
requirements.txt    Python dependencies
.env.example        Credential and model configuration template
.gitignore          Excludes credentials, local environments, and execution logs
README.md           Documentation and demonstration evidence
```

## Architecture

```mermaid
flowchart TD
    A[User question] --> B[Gemini / LangChain agent]
    B --> C{Tool needed?}
    C -->|No| F[Final response]
    C -->|Research| D[DDGS web search]
    C -->|Arithmetic| E[AST calculator]
    D --> B
    E --> G[Finalization middleware]
    G --> H[Gemini with no new tools]
    H --> F
```

Gemini selects the initial tool and, after receiving a search result, can select the calculator using retrieved data. The guard prevents further tool requests after receiving a calculator result (success or failure), or once at least three tool results are available. This limits looping while preserving the demonstrated search-then-calculate workflow. The recursion limit is an additional safeguard.

The log's tool-purpose label describes the function of the selected tool, not hidden model reasoning.

## Setup

Python 3.11 or a compatible later version, an active Gemini API key, and internet access for live model and search requests.

From the project folder in Windows PowerShell:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
```

Set your private API key and model in `.env`:

```dotenv
GOOGLE_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.1-flash-lite
```

This model was used for all four successful live tests. Model availability and quota depend on your Google API project. Set `GEMINI_MODEL` explicitly; do not rely on the older fallback model in the Python source. Never commit `.env` or share an API key.

## Run and test

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe agent.py --case calculator
.\.venv\Scripts\python.exe agent.py --case direct
.\.venv\Scripts\python.exe agent.py --case multi
.\.venv\Scripts\python.exe agent.py --case failure
```

To run all four cases together, use `agent.py --demo`. To start an interactive CLI, run `agent.py` without arguments. Each question starts a fresh agent run. Run individual cases to conserve model quota.

Execution traces are printed and appended to `execution.log` (excluded from Git).

## Verification results

| Requirement | Observed behaviour | Result |
|---|---|---|
| Two real tools | Live web search and exact large-integer arithmetic | PASS |
| One-tool selection | Calculator called once for multiplication | PASS |
| Direct answer | No tools called for a conceptual question | PASS |
| Multi-step reasoning | Search result supplied the distance used in a calculator call | PASS |
| Visible execution trace | Tool selection, arguments, purpose, output, sequence, and final response are logged | PASS |
| Tool failure recovery | Division by zero returned an error and Gemini explained it | PASS |
| Local automated tests | 17 of 17 passed | PASS |

### Local automated tests

Actual Windows PowerShell output:

```text
python -m pytest -q
................. [100%]
17 passed in 0.03s
```

The suite includes five original calculator tests and twelve additional helper/formatting/search-error tests. Live API integration is verified separately below.

## Actual live example runs — V2

The following are excerpts from actual successful CLI runs with `gemini-3.1-flash-lite`, as recorded on the developer's machine. HTTP request noise and repeated search snippets were omitted for readability. The observed tool selections, values, URLs, final answers and case results are retained. These are not simulated outputs.

### 1. Single tool: large integer calculation

```text
QUESTION: Calculate 987654321 * 123456789.
TOOL SELECTED: calculator | arguments={'expression': '987654321 * 123456789'}
TOOL PURPOSE: Exact arithmetic
TOOL RESULT [calculator]: SUCCESS: Arithmetic result = 121932631112635269
GUARD: Tool phase complete; requesting final answer without tools.
TOOL SEQUENCE: ['calculator']
FINAL: The result of 987654321 * 123456789 is 121932631112635269.
CASE CHECK [calculator]: PASS
```

The calculator evaluated the multiplication once. The agent used its result and completed the response.

### 2. Direct answer: no tools

```text
QUESTION: Explain what a Python list is in one sentence.
TOOL SEQUENCE: []
FINAL: A Python list is a built-in, mutable, and ordered collection that can store a sequence of items of any data type.
CASE CHECK [direct]: PASS
```

The agent answered the conceptual question directly instead of consuming tool calls unnecessarily.

### 3. Multi-step research and arithmetic

```text
QUESTION: Search for the official length of a marathon in kilometres, then calculate the total distance of 17 marathons.
TOOL SELECTED: web_search | arguments={'query': 'official length of a marathon in kilometers'}
TOOL PURPOSE: Retrieve external information
TOOL RESULT [web_search]: Marathon - Wikipedia
The marathon is a long-distance foot race with a distance of 42.195 kilometres (c. 26.22 mi), [1] usually run as a road race, but the distance can be covered on trail routes.
URL: https://en.wikipedia.org/wiki/Marathon

[Additional search results omitted.]

TOOL SELECTED: calculator | arguments={'expression': '42.195 * 17'}
TOOL PURPOSE: Exact arithmetic
TOOL RESULT [calculator]: SUCCESS: Arithmetic result = 717.315
GUARD: Tool phase complete; requesting final answer without tools.
TOOL SEQUENCE: ['web_search', 'calculator']
FINAL: The official length of a marathon is 42.195 kilometres (source: [https://en.wikipedia.org/wiki/Marathon](https://en.wikipedia.org/wiki/Marathon)).

The total distance of 17 marathons is 717.315 kilometres.
CASE CHECK [multi]: PASS
```

Gemini selected the search tool first, consumed the retrieved value, then selected the calculator. The code did not supply the marathon distance or hardcode the tool sequence for execution. The demo checker checks the observed sequence and expected outcome afterward.

### 4. Graceful tool failure

```text
QUESTION: Demonstrate the calculator failure by passing 10/0 unchanged once and report the error.
TOOL SELECTED: calculator | arguments={'expression': '10/0'}
TOOL PURPOSE: Exact arithmetic
TOOL RESULT [calculator]: ERROR: division by zero
GUARD: Tool phase complete; requesting final answer without tools.
TOOL SEQUENCE: ['calculator']
FINAL: The calculator returned an error because division by zero is mathematically undefined.
CASE CHECK [failure]: PASS
```

The calculator returned an error rather than raising an uncaught arithmetic exception. Gemini explained the failure and the application completed normally.

## Reliability and limitations

- The original version repeatedly invoked the calculator until hitting the graph recursion limit. V2 adds a finalization guard; the live single-tool demonstration confirms one calculator call followed by a final answer.
- The tested workflow supports one complete calculator expression after optional research. It is not a general-purpose unrestricted autonomous agent. Parallel tool calls may occur, so the result threshold is not a strict maximum count.
- The calculator uses exact Python integers where applicable; decimal operations use ordinary floating-point arithmetic.
- DDGS is a third-party search service. Snippets can be merged, incomplete, inaccurate or unavailable. When a provider returns a relative URL, the program marks that link unavailable rather than inventing one.
- The Gemini API returned 404 for the older model configuration and 429 for an exhausted model quota during development. The final verification used an available model instead, and quota errors are reported separately.
- Logs provide observable tool decisions and outputs, not private chain-of-thought.
- Demonstration assertions validate the four chosen scenarios, not every possible input.

## References

- [LangChain Agents](https://docs.langchain.com/oss/python/langchain/agents)
- [LangChain Tools](https://docs.langchain.com/oss/python/langchain/tools)
- [LangChain Middleware](https://docs.langchain.com/oss/python/langchain/middleware/overview)

## AI usage declaration

AI tools assisted in implementing and debugging this project. The recorded local and live test runs were executed on the developer's machine. The implementation and its limitations should be understood and explainable before an interview.
