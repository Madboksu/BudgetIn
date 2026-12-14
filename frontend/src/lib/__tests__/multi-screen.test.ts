import { describe, expect, it } from "vitest";
import {
  buildSecondaryScreenUrl,
  buildWindowFeatures,
  getExtendedScreenDefaultPath,
  isSyncableMessage,
  parseScreenQuery,
  stripScreenQueryParams,
} from "../multi-screen";

describe("multi-screen helpers", () => {
  it("parses valid screenMode and screenSession query params", () => {
    expect(
      parseScreenQuery("?screenMode=duplicate&screenSession=session-123"),
    ).toEqual({
      mode: "duplicate",
      sessionId: "session-123",
    });

    expect(
      parseScreenQuery("?foo=bar&screenMode=extended&screenSession=abc"),
    ).toEqual({
      mode: "extended",
      sessionId: "abc",
    });

    expect(parseScreenQuery("?screenMode=invalid&screenSession=")).toEqual({
      mode: null,
      sessionId: null,
    });
  });

  it("strips screen query params while preserving app query params", () => {
    expect(
      stripScreenQueryParams(
        "/recipes?category=sarapan&screenMode=duplicate&screenSession=s1",
      ),
    ).toBe("/recipes?category=sarapan");

    expect(
      stripScreenQueryParams("/?screenMode=extended&screenSession=s2"),
    ).toBe("/");
  });

  it("builds secondary screen URL without duplicating screen params", () => {
    expect(
      buildSecondaryScreenUrl(
        "/recipes?category=sarapan&screenMode=extended&screenSession=old",
        "duplicate",
        "session-99",
      ),
    ).toBe(
      "/recipes?category=sarapan&screenMode=duplicate&screenSession=session-99",
    );
  });

  it("chooses a complementary default path for extended mode", () => {
    expect(getExtendedScreenDefaultPath("/")).toBe("/ingredient-prices");
    expect(getExtendedScreenDefaultPath("/recipes")).toBe("/ingredient-prices");
    expect(getExtendedScreenDefaultPath("/ingredient-prices")).toBe("/recipes");
    expect(
      getExtendedScreenDefaultPath("/ingredient-prices/ing-beras?range=7d"),
    ).toBe("/recipes");
  });

  it("builds window.open features string", () => {
    const defaultFeatures = buildWindowFeatures("duplicate");
    expect(defaultFeatures).toContain("width=1080");
    expect(defaultFeatures).toContain("height=820");

    const externalMonitorFeatures = buildWindowFeatures("extended", {
      left: 1920,
      top: 0,
      width: 1920,
      height: 1080,
    });
    expect(externalMonitorFeatures).toContain("left=1920");
    expect(externalMonitorFeatures).toContain("width=1920");
    expect(externalMonitorFeatures).toContain("height=1080");
  });

  it("validates syncable BroadcastChannel messages", () => {
    const valid = {
      type: "NAVIGATE",
      senderId: "win-primary",
      sessionId: "session-1",
      path: "/recipes",
    };

    expect(isSyncableMessage(valid, "session-1", "win-secondary")).toBe(true);
    // Ignores messages from self
    expect(isSyncableMessage(valid, "session-1", "win-primary")).toBe(false);
    // Ignores messages from other sessions
    expect(isSyncableMessage(valid, "session-2", "win-secondary")).toBe(false);
    // Rejects malformed payloads
    expect(isSyncableMessage(null, "session-1", "win-secondary")).toBe(false);
    expect(isSyncableMessage({ type: "NAVIGATE" }, "session-1", "win-2")).toBe(
      false,
    );
  });
});
