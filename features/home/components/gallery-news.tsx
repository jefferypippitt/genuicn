"use client";

import { NewsCard } from "@/features/news/components/news-card";
import { GALLERY_NEWS } from "@/features/home/gallery-snapshot";
import type { NewsRange } from "@/features/news/news-schema";

function loadSavedRange(_topic: string, range: NewsRange) {
  return Promise.resolve(GALLERY_NEWS[range]);
}

export default function GalleryNews() {
  return (
    <NewsCard
      state="ready"
      data={GALLERY_NEWS.week}
      loadRange={loadSavedRange}
    />
  );
}
