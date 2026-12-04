import HomeCardGroups from './HomeCardGroups';
import React from 'react';

export default function VideoSkeleton({ count = 12, home, gridClassName = "mobile-video-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10" }: { count?: number; home?: "cards" | "featured" | "list"; gridClassName?: string }) {
  const featuredHome = home === "featured";
  const shimmer = home ? "home-loading-shape" : "animate-shimmer";
  const sizes = Array.from({length:count}, (_, i) => featuredHome && count >= 3 ? (i === 0 ? "large" : i < 3 ? "small" : "normal") : "normal");
  return (
    <div className="video-grid-region p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto bg-white min-h-screen" data-home-loading={home || undefined}>
      {home && <span className="sr-only" role="status">おすすめの動画を読み込み中</span>}
      {featuredHome && <div className="home-loading-shape home-loading-heading" aria-hidden="true"/>}
      <div className={gridClassName} data-home-cards={!!home && home !== "list" || undefined} data-feed-list={home === "list" || undefined} aria-hidden={!!home || undefined}>
        <HomeCardGroups sizes={sizes} cards={sizes.map((size, i) => (
          <div key={i} className="flex flex-col select-none" data-feed-entry={home || undefined}
            data-card-size={featuredHome ? size : undefined}>
            <div className={`w-full aspect-video rounded-xl ${shimmer}`}></div>
            <div className="flex gap-3 mt-3 pr-2">
              <div className={`w-9 h-9 rounded-full shrink-0 ${shimmer}`}></div>
              <div className="flex flex-col gap-2 w-full pt-1">
                <div className={`w-[90%] h-4 rounded ${shimmer}`}></div>
                <div className={`w-[60%] h-3.5 rounded mt-1 ${shimmer}`}></div>
              </div>
            </div>
          </div>
        ))} />
      </div>
    </div>
  );
}
