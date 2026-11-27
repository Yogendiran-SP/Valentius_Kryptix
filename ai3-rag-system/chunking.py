"""Token-aware chunks with overlap; prefer paragraph or sentence boundaries."""
import re

def split_text(text, tokenizer, size=400, overlap=60):
    if not 0 <= overlap < size:
        raise ValueError('Require 0 <= overlap < size')
    text = text.strip()
    offsets = tokenizer(text, add_special_tokens=False, return_offsets_mapping=True,
                        truncation=False, verbose=False)['offset_mapping']
    offsets = [(a,b) for a,b in offsets if b > a]
    n = len(offsets)
    start = 0
    while start < n:
        end = min(start + size, n)
        if end < n:
            # Keep the first 75% of the target window, then look backwards for a natural break.
            for j in range(end, start + max(overlap + 1, int(size * .75)), -1):
                boundary = text[offsets[j-1][1]:offsets[j][0]]
                last = text[offsets[j-1][0]:offsets[j-1][1]]
                if '\n' in boundary or (re.search(r'[.!?]$', last) and boundary):
                    end = j
                    break
        chunk = text[offsets[start][0]:offsets[end-1][1]].strip()
        if chunk:
            yield chunk, end-start
        if end == n:
            break
        start = end-overlap
