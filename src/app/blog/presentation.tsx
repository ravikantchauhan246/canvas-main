import { ArrowLeft } from "lucide-react";
import { BlogIcon, BlogLink } from "./blog-link";

export function AllPosts() {
  return (
    <BlogLink className="text-link" href="/blog">
      <BlogIcon>
        <ArrowLeft size={18} />
      </BlogIcon>
      All posts
    </BlogLink>
  );
}

export function Tags({ tags }: { tags?: string[] }) {
  if (!tags?.length) return null;
  return (
    <div className="blog-tags">
      {tags.map((tag) => (
        <span key={tag}>{tag}</span>
      ))}
    </div>
  );
}
export function Cover({ src, alt }: { src: string; alt: string }) {
  // Supabase hosts already optimized uploads on the project's own storage domain.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="blog-cover" src={src} alt={alt} />;
}
