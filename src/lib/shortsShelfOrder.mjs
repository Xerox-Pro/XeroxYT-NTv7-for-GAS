// Keep the incoming relevance order, with a short lookahead for creator variety.
export function diversifyShorts(videos, previous = []) {
  const channel = video => video?.authorId || video?.author?.trim().toLowerCase() || '';
  const pending = [...new Map(videos.filter(v => v?.videoId).map(v => [v.videoId, v])).values()];
  const recent = previous.slice(-2).map(channel);
  const ordered = [];
  while (pending.length) {
    const next = pending.slice(0, 5).findIndex(video => !channel(video) || !recent.includes(channel(video)));
    const [video] = pending.splice(Math.max(0, next), 1);
    ordered.push(video);
    recent.push(channel(video));
    if (recent.length > 2) recent.shift();
  }
  return ordered;
}

export function orderHomeShorts(videos, seen, previousFirst = '') {
  const seenIds = new Set(seen);
  const candidates = videos.filter(v => v?.videoId);
  const order = group => {
    if (group.length > 1 && group[0].videoId === previousFirst) group.splice(1, 0, group.shift());
    return diversifyShorts(group);
  };
  return [...order(candidates.filter(v => !seenIds.has(v.videoId))), ...order(candidates.filter(v => seenIds.has(v.videoId)))].slice(0, 64);
}
