import test from "node:test";
import assert from "node:assert/strict";
import { isPublicImagePath, resolveSecureCookie } from "../app/security-config.js";

test("public image path detection matches supported extensions", () => {
  for (const path of ["/assets/cover.webp", "/media/diagram.SVG", "/photo.jpeg", "/icon.avif", "/image.PNG", "/animation.gif"]) {
    assert.equal(isPublicImagePath(path), true, path);
  }
});

test("public image path detection does not match unrelated or nested suffixes", () => {
  for (const path of ["/assets/cover.webp.js", "/assets/cover.webp/extra", "/api/news", "", null]) {
    assert.equal(isPublicImagePath(path), false, String(path));
  }
});

test("secure cookies default on in production and off in development", () => {
  assert.equal(resolveSecureCookie({ nodeEnv: "production" }), true);
  assert.equal(resolveSecureCookie({ nodeEnv: "development" }), false);
});

test("explicit cookie security setting overrides the environment default", () => {
  assert.equal(resolveSecureCookie({ nodeEnv: "production", cookieSecure: "false" }), false);
  assert.equal(resolveSecureCookie({ nodeEnv: "development", cookieSecure: "true" }), true);
});
