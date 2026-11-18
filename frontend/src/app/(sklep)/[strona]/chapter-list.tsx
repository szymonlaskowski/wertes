import type { Chapter } from "@/lib/wordpress-pages";

export function ChapterList({ chapters }: { chapters: Chapter[] }) {
  return (
    <nav aria-labelledby="spis-tresci">
      <h2 id="spis-tresci" className="font-semibold">
        Spis treści
      </h2>
      <ol className="mt-2 grid gap-1">
        {chapters.map((chapter, index) => (
          <li key={chapter.id}>
            <a href={`#${chapter.id}`} className="grid grid-cols-[32px_1fr] items-baseline">
              <span className="font-semibold tabular-nums">{index + 1}</span>
              <span className="link-line justify-self-start">{chapter.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
