import { describe, expect, it } from "vitest";
import {
  describeLog,
  LOG_CRUMB,
  scrubCrumb,
  scrubReport,
  scrubText,
} from "./errorReport";

const CODE = "k3j9x2";
const BOARD = "mb3k2x9qa1b2c3";
const UUID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

describe("scrubText", () => {
  it("removes email addresses", () => {
    expect(scrubText("no account for anna.b+poker@example.co.uk")).toBe(
      "no account for [email]",
    );
  });

  it("removes codes and ids from links and API paths", () => {
    expect(scrubText(`pokerkit://join/${CODE}`)).toBe("pokerkit://join/[id]");
    expect(
      scrubText(`https://api.example/groups/${BOARD}/members/${UUID}`),
    ).toBe("https://api.example/groups/[id]/members/[id]");
    expect(scrubText(`https://api.example/sessions/${CODE}`)).toBe(
      "https://api.example/sessions/[id]",
    );
  });

  it("removes everything after ? and # in a link", () => {
    expect(scrubText(`pokerkit://auth?code=${CODE}&state=ab failed`)).toBe(
      "pokerkit://auth failed",
    );
  });

  it("removes ids and tokens in running text", () => {
    expect(scrubText(`Could not read board ${BOARD}: 404`)).toBe(
      "Could not read board [id]: 404",
    );
    expect(scrubText(`account ${UUID}`)).toBe("account [id]");
    expect(scrubText("sent to ExponentPushToken[abc]")).toBe("sent to [token]");
  });

  it("cuts the query from every link, and from links inside quotes", () => {
    expect(
      scrubText(`"https://a.example/x?token=${CODE}" then b://y#${CODE}.`),
    ).toBe(`"https://a.example/x" then b://y`);
    // Not a link: nothing before the ://, or no ? or # after it.
    expect(scrubText("://x?y and plain text?")).toBe("://x?y and plain text?");
  });

  it("stays fast on long hostile text", () => {
    // What CodeQL showed would stall the old pattern: runs that look like the
    // start of a link and never finish one.
    const started = Date.now();
    scrubText("a://".repeat(50_000));
    scrubText("a".repeat(200_000));
    scrubText(`${"a.".repeat(100_000)}://x`);
    scrubText("a-".repeat(100_000));
    scrubText(`${"-".repeat(200_000)}a1`);
    scrubText("a@".repeat(100_000));
    expect(Date.now() - started).toBeLessThan(1_000);
  });

  it("leaves ordinary messages readable", () => {
    for (const text of [
      "undefined is not an object (evaluating 'levels[12].small')",
      "Failed to load leaderboard",
      "Cannot read property 'bigBlind' of undefined",
      "Cognito refused 400",
    ]) {
      expect(scrubText(text)).toBe(text);
    }
  });
});

describe("scrubCrumb", () => {
  it("drops taps, console lines and unknown kinds", () => {
    for (const category of ["touch", "ui.click", "console", "new", undefined]) {
      expect(scrubCrumb({ category, message: "Anna" })).toBeNull();
    }
  });

  it("keeps a server call without its ids, headers or body", () => {
    expect(
      scrubCrumb({
        category: "fetch",
        data: {
          method: "PUT",
          status_code: 500,
          url: `https://api.example/groups/${BOARD}`,
          body: "Anna",
        },
      }),
    ).toEqual({
      category: "fetch",
      data: {
        method: "PUT",
        status_code: 500,
        url: "https://api.example/groups/[id]",
      },
    });
  });

  it("keeps the app's own log lines", () => {
    expect(scrubCrumb({ category: LOG_CRUMB, message: "Sync failed" })).toEqual(
      { category: LOG_CRUMB, message: "Sync failed" },
    );
  });
});

describe("scrubReport", () => {
  it("leaves no private data anywhere, and keeps what finds the bug", () => {
    const secrets = ["Anna", "anna@example.com", CODE, BOARD, UUID];
    const report = scrubReport({
      event_id: "abc",
      message: `failed for anna@example.com on ${BOARD}`,
      transaction: `/join/${CODE}`,
      server_name: "Anna's MacBook",
      user: { id: UUID, email: "anna@example.com", username: "Anna" },
      extra: { players: ["Anna"] },
      request: { url: `https://api.example/groups/${BOARD}` },
      tags: { where: `board ${BOARD}`, level: 3 },
      contexts: {
        device: { name: "Anna's iPhone", model: "iPhone18,3" },
        os: { name: "iOS" },
      },
      exception: {
        values: [
          { type: "TypeError", value: `no player ${UUID}`, stacktrace: "s" },
        ],
      },
      breadcrumbs: [
        { category: "touch", message: "Anna" },
        { category: "fetch", data: { url: `/invites/${CODE}` } },
      ],
    });
    const sent = JSON.stringify(report);
    for (const secret of secrets) expect(sent).not.toContain(secret);

    expect(report.event_id).toBe("abc");
    expect(report.user).toEqual({ ip_address: "0.0.0.0" });
    expect(report.contexts).toEqual({
      device: { model: "iPhone18,3" },
      os: { name: "iOS" },
    });
    expect(report.exception.values[0]).toEqual({
      type: "TypeError",
      value: "no player [id]",
      stacktrace: "s",
    });
    expect(report.breadcrumbs).toHaveLength(1);
  });

  it("sets the placeholder address on a report without a user", () => {
    expect(scrubReport({}).user).toEqual({ ip_address: "0.0.0.0" });
  });

  it("does not change the report it was given", () => {
    const report = { message: "x@example.com", extra: { a: 1 } };
    scrubReport(report);
    expect(report).toEqual({ message: "x@example.com", extra: { a: 1 } });
  });
});

describe("describeLog", () => {
  it("keeps the text from the code, numbers and the error", () => {
    const error = new Error("disk full");
    expect(describeLog(["Failed to save the game:", error])).toEqual({
      message: "Failed to save the game",
      error,
    });
    expect(describeLog(["Cognito refused:", 400, "Anna"])).toEqual({
      message: "Cognito refused 400",
    });
  });

  it("drops objects, which can hold a whole game", () => {
    expect(
      describeLog(["Refusing to record an invalid game result:", ["Anna"]]),
    ).toEqual({ message: "Refusing to record an invalid game result" });
  });

  it("survives a call without text", () => {
    const error = new Error("x");
    expect(describeLog([error])).toEqual({
      message: "Unnamed log line",
      error,
    });
    expect(describeLog([])).toEqual({ message: "Unnamed log line" });
  });
});
