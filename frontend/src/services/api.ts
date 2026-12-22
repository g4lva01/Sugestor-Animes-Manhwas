export interface RecommendationItem {
  id: string;
  title: string;
  media_type: "anime" | "manhwa";
  status: string;
  score: number;
  reason: string;
}

export interface RecommendResponse {
  matched_titles: string[];
  applied_filters: {
    max_romance: number | null;
    min_darkness: number | null;
    media_type: "anime" | "manhwa" | null;
  };
  recommendations: RecommendationItem[];
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

export async function fetchRecommendations(params: {
  query: string;
  excludeIds: string[];
  limit?: number;
}): Promise<RecommendResponse> {
  const response = await fetch(`${API_BASE_URL}/api/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: params.query,
      exclude_ids: params.excludeIds,
      limit: params.limit ?? 5,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Falha na API (${response.status})`);
  }

  return (await response.json()) as RecommendResponse;
}