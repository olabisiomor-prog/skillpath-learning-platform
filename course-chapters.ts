import { describe, expect, it } from "vitest";
import { tracks } from "../client/src/content";
import { buildChapters, chapterCompletionKey, getChapterProgress } from "../client/src/course-chapters";

describe("course chapter curriculum", () => {
  it("provides six lesson chapters and four answerable quiz questions for all tracks", () => {
    expect(tracks).toHaveLength(10);
    for (const track of tracks) {
      const chapters = buildChapters(track);
      expect(chapters).toHaveLength(6);
      expect(new Set(chapters.map((chapter) => chapter.id)).size).toBe(6);
      for (const chapter of chapters) {
        expect(chapter.questions).toHaveLength(4);
        for (const question of chapter.questions) {
          expect(question.choices).toHaveLength(4);
          expect(question.answer).toBeGreaterThanOrEqual(0);
          expect(question.answer).toBeLessThan(question.choices.length);
        }
      }
    }
  });

  it("uses stable per-course chapter keys for progress", () => {
    const chapters = buildChapters(tracks[0]);
    const saved = [chapterCompletionKey(chapters[0].id), chapterCompletionKey(chapters[2].id)];
    expect(getChapterProgress(saved, chapters.map((chapter) => chapter.id))).toBe(2);
  });

  it("keeps every added course's researched breadth", () => {
    for (const track of tracks.slice(5)) {
      expect(track.tools).toHaveLength(5);
      expect(track.workflow).toHaveLength(6);
      expect(track.scenarios).toHaveLength(3);
      expect(track.credentials?.length).toBeGreaterThan(0);
      expect(track.tools.every((tool) => tool.sources.length > 0)).toBe(true);
    }
  });
});
