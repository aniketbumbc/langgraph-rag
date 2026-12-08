export const getRff = (resultList, k = 5) => {
  const c = 60;
  const scores = new Map(); // id -> score
  const chunks = new Map(); // id -> chunk

  for (const list of resultList) {
    list.forEach((item, rank) => {
      const id = String(item.id);
      scores.set(id, (scores.get(id) ?? 0) + 1 / (c + rank + 1));
      if (!chunks.has(id)) {
        // give BM25 results the same { payload } shape as Qdrant points
        chunks.set(id, item.payload ? item : { id: item.id, payload: { text: item.text, ...item.metadata } });
      }
    });
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([id, score]) => ({ ...chunks.get(id), rrfScore: score }));
};
