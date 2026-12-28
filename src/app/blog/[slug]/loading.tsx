import { ArticleSkeleton, BlogStatus } from "../feedback";
import { AllPosts } from "../presentation";

export default function Loading() {
  return (
    <main id="main" className="reading">
      <AllPosts />
      <BlogStatus>Opening article…</BlogStatus>
      <div className="placeholder-title" aria-hidden="true" />
      <ArticleSkeleton />
    </main>
  );
}
