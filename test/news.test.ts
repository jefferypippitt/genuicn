import { describe, expect, it } from "vitest";
import {
  isNewsRange,
  publishedLabel,
  rangeStart,
  summarizeNews,
} from "@/features/news/news-schema";
import { isNewsSource } from "@/features/news/news-sources";

/**
7 pm on November 4, 2026 in the reader's own time zone, when it can already be November 5 in UTC.
*/
const EVENING_DATE = new Date(2026, 10, 4, 19, 0);
const EVENING = EVENING_DATE.getTime();

describe(publishedLabel, () => {
  it("counts days from the reader's local date, not UTC's", () => {
    expect(publishedLabel("2026-11-04", EVENING)).toBe("Today");
    expect(publishedLabel("2026-11-03", EVENING)).toBe("Yesterday");
    expect(publishedLabel("2026-11-01", EVENING)).toBe("3 days ago");
  });

  it("shows the date for anything a week old or more", () => {
    expect(publishedLabel("2026-10-28", EVENING)).toBe("Oct 28");
  });

  it("shows the date before the reader's today is known", () => {
    expect(publishedLabel("2026-11-04", null)).toBe("Nov 4");
  });

  it("is empty without a usable date", () => {
    expect(publishedLabel(null, EVENING)).toBe("");
    expect(publishedLabel("soon", EVENING)).toBe("");
  });
});

describe(rangeStart, () => {
  it("goes back the range's days from now", () => {
    const now = Date.UTC(2026, 10, 4, 12);

    expect(rangeStart("day", now)).toBe("2026-11-03");
    expect(rangeStart("week", now)).toBe("2026-10-28");
  });
});

describe(isNewsRange, () => {
  it("accepts only the three ranges", () => {
    expect(isNewsRange("week")).toBeTruthy();
    expect(isNewsRange("year")).toBeFalsy();
    expect(isNewsRange(null)).toBeFalsy();
  });
});

describe(summarizeNews, () => {
  it("counts the headlines in a sentence", () => {
    const headline = {
      published: "2026-11-03",
      source: "space.com",
      title: "Starship fires up",
      url: "https://www.space.com/starship",
    };

    expect(
      summarizeNews({
        asOf: 0,
        headlines: [headline],
        range: "week",
        topic: "Starship",
      })
    ).toBe("1 headline on Starship");
  });
});

describe(isNewsSource, () => {
  it("accepts listed sites and their subdomains", () => {
    expect(isNewsSource("reuters.com")).toBeTruthy();
    expect(isNewsSource("news.bbc.co.uk")).toBeTruthy();
    expect(isNewsSource("ca.billboard.com")).toBeTruthy();
    expect(isNewsSource("www.nasa.gov")).toBeTruthy();
  });

  it("rejects sites off the list, including lookalikes", () => {
    expect(isNewsSource("random-news-blog.net")).toBeFalsy();
    expect(isNewsSource("notreuters.com")).toBeFalsy();
    expect(isNewsSource("reuters.com.example.net")).toBeFalsy();
  });
});
