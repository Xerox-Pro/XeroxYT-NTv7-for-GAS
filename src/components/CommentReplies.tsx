import { GlassControl } from './GlassControl';
import {useEffect, useRef, useState} from 'react';
import type {Comment} from '../types';
import {fetchJSON} from '../utils';
import RichText from './RichText';

export default function CommentReplies({comment, videoId, sort, page, onSelectChannel}: {
  comment: Comment;
  videoId: string;
  sort: string;
  page: number;
  onSelectChannel: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [replies, setReplies] = useState<Comment[]>();
  const [replyPage, setReplyPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  if (!comment.hasReplies) return null;

  async function load() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(false);
    try {
      const query = new URLSearchParams({parent:comment.id, sort, page:String(page), replyPage:String(replyPage)});
      const result = await fetchJSON(`/api/video/${videoId}/comments?${query}`, {signal:controller.signal});
      if (!Array.isArray(result.comments)) throw new Error('Missing replies');
      if (controller.signal.aborted) return;
      setReplies(previous => [...new Map<string, Comment>(
        [...previous ?? [], ...result.comments].map(reply => [reply.id, reply]),
      ).values()]);
      setHasMore(Boolean(result.hasMore));
      setReplyPage(value => value + 1);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return <div className="mt-2 text-sm">
    <GlassControl type="button" aria-expanded={open} className="font-semibold hover:underline"
      onClick={() => { setOpen(!open); if (!open && !replies) void load(); }}>
      {open ? '返信を閉じる' : '返信を表示'}
    </GlassControl>
    {open && <div className="mt-2 space-y-3 border-l border-gray-300 pl-3">
      {loading && <p role="status">返信を読み込み中…</p>}
      {error && <GlassControl type="button" className="underline" onClick={() => void load()}>返信を再取得</GlassControl>}
      {replies?.length === 0 && <p>表示できる返信がありません。</p>}
      {replies?.map(reply => <article key={reply.id}>
        <GlassControl type="button" className="text-xs font-semibold hover:underline"
          onClick={() => onSelectChannel(reply.authorId || reply.author)}>{reply.author}</GlassControl>
        <span className="ml-2 text-xs text-gray-500">{reply.publishedTime}</span>
        <p className="whitespace-pre-wrap break-words"><RichText text={reply.text} onSelectChannel={onSelectChannel}/></p>
      </article>)}
      {hasMore && !error && !loading && <GlassControl type="button" className="underline" onClick={() => void load()}>さらに返信を表示</GlassControl>}
    </div>}
  </div>;
}
