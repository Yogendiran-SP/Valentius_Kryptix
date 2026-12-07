export function split(text, count, max = 400, overlap = 60) {
  if (max < 1 || overlap < 0 || overlap >= max) throw new Error('Invalid chunk bounds');
  const words = Array.from(text.matchAll(/\S+/gu), m => [m.index, m.index + m[0].length]);
  const slice = (a,b) => text.slice(words[a][0], words[b-1][1]);
  const rows = [];
  for (let start=0; start < words.length;) {
    let lo = start + 1, hi = Math.min(words.length, start + max + 10);
    if (count(slice(start,lo)) > max) throw new Error('Single word exceeds token limit');
    while (lo < hi) {
      const mid = Math.ceil((lo+hi)/2);
      if (count(slice(start,mid)) <= max) lo = mid; else hi = mid-1;
    }
    let end = lo;
    if (end < words.length) {
      for (let j=end; j>start+Math.floor((end-start)*0.75); j--) {
        const boundary = text.slice(words[j-1][1], words[j][0]);
        if (boundary.includes('\n') || /[.!?]$/.test(text.slice(...words[j-1]))) {
          end=j; break;
        }
      }
    }
    rows.push(slice(start,end));
    if (end === words.length) break;
    let next = end;
    while (next>start+1 && count(slice(next-1,end)) <= overlap) next--;
    start = next;
  }
  return rows;
}
