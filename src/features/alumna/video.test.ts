import { expect, it } from "vitest";
import { externalVideo } from "./video";

it.each([
  ["https://www.youtube.com/watch?v=abc_-123&t=9", "iframe", "https://www.youtube-nocookie.com/embed/abc_-123?rel=0"],
  ["https://youtu.be/abc123?si=x", "iframe", "https://www.youtube-nocookie.com/embed/abc123?rel=0"],
  ["https://m.youtube.com/shorts/abc123", "iframe", "https://www.youtube-nocookie.com/embed/abc123?rel=0"],
  ["https://vimeo.com/123456/a1b2c3", "iframe", "https://player.vimeo.com/video/123456?h=a1b2c3"],
  ["https://player.vimeo.com/video/123456?h=a1b2", "iframe", "https://player.vimeo.com/video/123456?h=a1b2"],
  ["https://vimeo.com/123456", "iframe", "https://player.vimeo.com/video/123456"],
  ["https://cdn.ejemplo.com/clase.mp4?token=1", "file", "https://cdn.ejemplo.com/clase.mp4?token=1"],
  ["https://www.youtube.com/@canal", "link", "https://www.youtube.com/@canal"],
  ["https://noyoutube.com/watch?v=abc", "link", "https://noyoutube.com/watch?v=abc"],
])("%s", (address, kind, url) => {
  expect(externalVideo(address)).toEqual({ kind, url });
});
