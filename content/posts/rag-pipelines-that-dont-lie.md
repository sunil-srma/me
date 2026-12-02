---
title: "RAG pipelines that don't lie: notes from production"
description: Chunking on structure, filtering by permission before ranking, and refusing answers that can't cite their sources — the practices that moved a RAG assistant from demo to trusted tool.
date: 2026-10-12
tags:
  - rag
  - ai
  - postgresql
  - architecture
draft: false
---

Most retrieval-augmented generation (RAG) demos look great for a week. Then someone asks a question
whose answer lives in a document they aren't allowed to read, or the model fills a gap with a
confident guess, and trust evaporates.

These are the practices that made the difference on a production assistant serving tens of
thousands of internal documents. None of them are exotic; they're mostly about treating RAG as a
**search system with a language model at the end**, not the other way round.

## 1. Chunk on structure, not on token counts

Fixed 512-token windows cut tables in half and separate headings from the paragraphs they
describe. Splitting on headings and carrying the heading trail as context gives the retriever —
and the model — far better material.

```python
import re

HEADING = re.compile(r"^(#{1,3})\s+(.+)$", re.MULTILINE)


def chunk_by_headings(markdown: str, max_chars: int = 2000) -> list[dict]:
    """Split Markdown on headings and keep the heading trail as context."""
    matches = list(HEADING.finditer(markdown))
    trail: list[str] = []
    chunks = []
    for i, match in enumerate(matches):
        level = len(match.group(1))
        trail = trail[: level - 1] + [match.group(2).strip()]
        end = matches[i + 1].start() if i + 1 < len(matches) else len(markdown)
        body = markdown[match.end() : end].strip()
        for start in range(0, len(body), max_chars):
            chunks.append(
                {"context": " > ".join(trail), "text": body[start : start + max_chars]}
            )
    return chunks
```

The `context` string ("Expenses > Travel > International") is embedded together with the text and
shown to the model, which noticeably reduces "right paragraph, wrong policy" answers.

## 2. Filter by permission _before_ you rank

If access control is applied after retrieval, the top-k can be filled with documents the user
can't see — so you either leak them or return nothing useful. Keeping embeddings in PostgreSQL
with `pgvector`, next to each chunk's ACL, lets one query do both:

```sql
-- $1 = query embedding, $2 = user's groups, $3 = raw query text
WITH allowed AS (
  SELECT id, embedding, tsv
  FROM   chunks
  WHERE  acl && $2::text[]
),
vector AS (
  SELECT id, row_number() OVER (ORDER BY embedding <=> $1) AS rank
  FROM   allowed
  ORDER  BY embedding <=> $1
  LIMIT  50
),
keyword AS (
  SELECT id, row_number() OVER (ORDER BY ts_rank_cd(tsv, q) DESC) AS rank
  FROM   allowed, plainto_tsquery('english', $3) AS q
  WHERE  tsv @@ q
  ORDER  BY ts_rank_cd(tsv, q) DESC
  LIMIT  50
)
SELECT   id, sum(1.0 / (60 + rank)) AS score  -- reciprocal-rank fusion
FROM     (SELECT * FROM vector UNION ALL SELECT * FROM keyword) AS ranked
GROUP BY id
ORDER BY score DESC
LIMIT    30;
```

Hybrid retrieval matters more than people expect: product codes, error messages and acronyms are
exactly where pure vector search is weakest and keyword search is strongest.

## 3. Make the model cite — and verify the citations

The system prompt is short and strict. The interesting change was removing the "be helpful"
instruction, which quietly encouraged the model to improvise:

```ts
const system = [
  'Answer using only the numbered sources below.',
  'Cite every claim inline, like [3].', // [!code ++]
  'If the sources do not contain the answer, say you do not know.', // [!code ++]
  'Be helpful and thorough.', // [!code --]
].join('\n');
```

Then the API refuses any answer whose citations don't map to chunks that were actually retrieved
for this request:

```ts
type Answer = { text: string; citations: string[] };

export class UngroundedAnswerError extends Error {
  constructor(readonly unknownCitations: string[]) {
    super('Answer is not grounded in the retrieved sources');
  }
}

export function assertGrounded(answer: Answer, retrievedIds: Set<string>): Answer {
  const unknown = answer.citations.filter((id) => !retrievedIds.has(id));
  if (answer.citations.length === 0 || unknown.length > 0) { // [!code highlight]
    throw new UngroundedAnswerError(unknown);
  }
  return answer;
}
```

A refused answer falls back to "here are the most relevant documents" — still useful, and never
wrong.

## 4. Evaluate every change

Prompt tweaks, chunk sizes and model upgrades all change behaviour in non-obvious ways. A nightly
job replays a curated set of ~300 real questions and scores:

- **Groundedness** — is every claim supported by a cited chunk?
- **Answer relevance** — does it actually address the question?
- **Retrieval recall** — did the known-good document make the top 10?

Changes ship only if none of the three regress. It's the RAG equivalent of a test suite, and it is
the single biggest reason the assistant kept improving instead of drifting.

## Takeaways

1. Structure-aware chunking beats clever embeddings.
2. Access control belongs inside the retrieval query.
3. Citations are a contract — validate them in code.
4. Without an evaluation set you're tuning by vibes.
