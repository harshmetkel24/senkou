const ANILIST_GRAPHQL_ENDPOINT = "https://graphql.anilist.co";
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 250;

type GraphQLRequestInput<V> = {
  query: string;
  variables?: V;
  operationName?: string;
};

type GraphQLResponse<T> = {
  data?: T;
  errors?: Array<{ message: string }>;
};

const sleep = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export class AniListError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AniListError";
    this.status = status;
  }
}

export async function fetchAniList<TData, TVariables = Record<string, unknown>>(
  payload: GraphQLRequestInput<TVariables>,
): Promise<TData> {
  const signal = AbortSignal.timeout(10_000);
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const response = await fetch(ANILIST_GRAPHQL_ENDPOINT, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    }).catch((error: unknown) => {
      if (signal.aborted) {
        throw new AniListError("AniList took too long to respond. Please retry.", 408);
      }
      if (error instanceof TypeError) {
        throw new AniListError("Couldn’t reach AniList. Check your connection or try again shortly.", 0);
      }
      throw error;
    });

    const isRateLimited = response.status === 429;
    const isServerError = response.status >= 500;

    if (!response.ok) {
      if (isRateLimited) {
        throw new AniListError("AniList is limiting requests. Retry in a minute.", 429);
      }
      if (isServerError && attempt < MAX_RETRIES) {
        const jitter = Math.random() * 100;
        await sleep(BASE_DELAY_MS * 2 ** attempt + jitter);
        continue;
      }

      throw new AniListError(
        response.status === 400
          ? "AniList couldn't use this request. Check your search or filters and try again."
          : "AniList couldn't complete the request. Try again in a moment.",
        response.status,
      );
    }

    const result = (await response.json()) as GraphQLResponse<TData>;

    if (result.errors?.length) {
      const errorMessage = result.errors.map((err) => err.message).join(", ");
      throw new AniListError(errorMessage, response.status);
    }

    if (!result.data) {
      throw new AniListError("AniList response missing data", response.status);
    }

    return result.data;
  }

  throw new AniListError(
    "AniList request exhausted retries without success",
    500,
  );
}
