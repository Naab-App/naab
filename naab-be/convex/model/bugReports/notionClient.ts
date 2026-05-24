import type { NotionBugReportPagePayload } from "./notion";

const NOTION_VERSION = "2022-06-28";

type NotionPageRef = {
  id?: unknown;
  url?: unknown;
};

type NotionQueryResponse = {
  results?: NotionPageRef[];
};

type NotionUser = {
  id?: unknown;
  name?: unknown;
  type?: unknown;
  person?: {
    email?: unknown;
  };
};

type NotionListUsersResponse = {
  results?: NotionUser[];
  has_more?: unknown;
  next_cursor?: unknown;
};

function notionHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "Notion-Version": NOTION_VERSION,
  };
}

function parseNotionPage(page: NotionPageRef): {
  notionPageId: string;
  notionPageUrl: string;
} {
  if (typeof page.id !== "string" || typeof page.url !== "string") {
    throw new Error("Notion response did not include a page id and URL");
  }

  return {
    notionPageId: page.id,
    notionPageUrl: page.url,
  };
}

async function readNotionResponseError(response: Response): Promise<string> {
  const body = await response.text();
  return `Notion request failed (${response.status}): ${body.slice(0, 500)}`;
}

export async function findExistingNotionBugReportPage(args: {
  token: string;
  databaseId: string;
  replayUrl: string;
}): Promise<{ notionPageId: string; notionPageUrl: string } | null> {
  const response = await fetch(
    `https://api.notion.com/v1/databases/${args.databaseId}/query`,
    {
      method: "POST",
      headers: notionHeaders(args.token),
      body: JSON.stringify({
        page_size: 1,
        filter: {
          property: "Replay URL",
          url: {
            equals: args.replayUrl,
          },
        },
      }),
    },
  );
  if (!response.ok) {
    throw new Error(await readNotionResponseError(response));
  }

  const body = (await response.json()) as NotionQueryResponse;
  const existing = body.results?.[0];
  return existing ? parseNotionPage(existing) : null;
}

export async function createNotionBugReportPage(args: {
  token: string;
  payload: NotionBugReportPagePayload;
}): Promise<{ notionPageId: string; notionPageUrl: string }> {
  const response = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: notionHeaders(args.token),
    body: JSON.stringify(args.payload),
  });
  if (!response.ok) {
    throw new Error(await readNotionResponseError(response));
  }

  return parseNotionPage((await response.json()) as NotionPageRef);
}

export async function findNotionUserIdForReporter(args: {
  token: string;
  email: string;
  name: string;
}): Promise<string | null> {
  const normalizedEmail = args.email.trim().toLowerCase();
  const normalizedName = args.name.trim().toLowerCase();
  let cursor: string | undefined;
  let fallbackNameMatch: string | null = null;

  do {
    const url = new URL("https://api.notion.com/v1/users");
    url.searchParams.set("page_size", "100");
    if (cursor) {
      url.searchParams.set("start_cursor", cursor);
    }

    const response = await fetch(url, {
      method: "GET",
      headers: notionHeaders(args.token),
    });
    if (!response.ok) {
      throw new Error(await readNotionResponseError(response));
    }

    const body = (await response.json()) as NotionListUsersResponse;
    for (const user of body.results ?? []) {
      if (typeof user.id !== "string" || user.type !== "person") {
        continue;
      }

      const email =
        typeof user.person?.email === "string"
          ? user.person.email.trim().toLowerCase()
          : "";
      if (email.length > 0 && email === normalizedEmail) {
        return user.id;
      }

      const name =
        typeof user.name === "string" ? user.name.trim().toLowerCase() : "";
      if (
        fallbackNameMatch === null &&
        normalizedName.length > 0 &&
        name === normalizedName
      ) {
        fallbackNameMatch = user.id;
      }
    }

    cursor =
      typeof body.next_cursor === "string" ? body.next_cursor : undefined;
    if (body.has_more !== true) {
      cursor = undefined;
    }
  } while (cursor);

  return fallbackNameMatch;
}
