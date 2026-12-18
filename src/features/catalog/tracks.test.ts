import { describe, expect, it } from "vitest";
import { parseTracklistText } from "./tracks";
import { SAMPLE_CASSETTES } from "./sample-catalog";

describe("album tracklist parsing and catalog tracks", () => {
  it("parses valid Side A and Side B tracklist lines", () => {
    const tracks = parseTracklistText(
      "A | 1 | Serve the Servants | 03:36\nB | 1 | Pennyroyal Tea | 03:37"
    );
    expect(tracks).toHaveLength(2);
    expect(tracks[0]).toMatchObject({
      side: "A",
      trackNumber: 1,
      title: "Serve the Servants",
      duration: "03:36",
    });
    expect(tracks[1]?.side).toBe("B");
  });

  it("rejects invalid side identifiers or malformed lines", () => {
    expect(() => parseTracklistText("C | 1 | Invalid Side")).toThrow();
    expect(() => parseTracklistText("missing pipes")).toThrow();
  });

  it("includes authentic tracklists on featured sample cassettes", () => {
    const nirvana = SAMPLE_CASSETTES.find((c) => c.sku === "KP666-ALT-001");
    expect(nirvana?.tracks?.length).toBeGreaterThanOrEqual(10);
  });

  it("blocks dangerous previewAudioUrl schemes and path traversal while allowing https and /audio/", () => {
    expect(() =>
      parseTracklistText("A | 1 | XSS Track | 03:00 | javascript:alert(1)")
    ).toThrow();
    expect(() =>
      parseTracklistText("A | 1 | Data Track | 03:00 | data:text/html,<script>alert(1)</script>")
    ).toThrow();
    expect(() =>
      parseTracklistText("A | 1 | Traversal | 03:00 | /audio/../../etc/passwd")
    ).toThrow();

    const safe = parseTracklistText(
      "A | 1 | Safe Local | 03:00 | /audio/samples/sample-track-1.mp3\nB | 1 | Safe HTTPS | 03:10 | https://cdn.example.com/clip.mp3"
    );
    expect(safe[0]?.previewAudioUrl).toBe("/audio/samples/sample-track-1.mp3");
    expect(safe[1]?.previewAudioUrl).toBe("https://cdn.example.com/clip.mp3");
  });
});
