import { useState } from "react";
import { RecommendationCard } from "./components/RecommendationCard";
import { SearchBar } from "./components/SearchBar";
import {
  fetchRecommendations,
  type RecommendationItem,
} from "./services/api";
import {
  clearHistoryState,
  excludeWorkId,
  loadHistoryState,
  recordRecommendations,
  type HistoryState,
} from "./services/historyStorage";
import "./App.css";

export function App() {
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<HistoryState>(() => loadHistoryState());
  const [results, setResults] = useState<RecommendationItem[]>([]);
  const [matchedTitles, setMatchedTitles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(searchQuery: string, excludeIds: string[]) {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRecommendations({
        query: searchQuery,
        excludeIds,
        limit: 5,
      });
      setMatchedTitles(data.matched_titles);
      setResults(data.recommendations);
      const updated = recordRecommendations(searchQuery, data.recommendations);
      setHistory(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao consultar recomendações."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleExclude(id: string) {
    const updated = excludeWorkId(id);
    setHistory(updated);
    setResults((prev) => prev.filter((item) => item.id !== id));
  }

  function handleClearHistory() {
    const cleared = clearHistoryState();
    setHistory(cleared);
  }

  return (
    <main className="container">
      <header className="top-bar">
        <div>
          <h1>Sugestor de Animes &amp; Manhwas</h1>
          <p className="subtitle">
            Histórico e exclusões ficam apenas no seu navegador (
            <code>localStorage</code>).
          </p>
        </div>

        <div className="privacy-controls">
          <span className="pill">
            Ocultos: {history.excludedIds.length} | Histórico:{" "}
            {history.entries.length}
          </span>
          <button
            type="button"
            className="ghost-btn"
            onClick={handleClearHistory}
            disabled={
              history.excludedIds.length === 0 && history.entries.length === 0
            }
          >
            Limpar histórico
          </button>
        </div>
      </header>

      <SearchBar
        query={query}
        onQueryChange={setQuery}
        onSubmit={(q) => runSearch(q, history.excludedIds)}
        loading={loading}
      />

      {matchedTitles.length > 0 && (
        <p className="meta">
          Referências detectadas: <strong>{matchedTitles.join(", ")}</strong>
        </p>
      )}

      {error && <div className="error-box">{error}</div>}

      <section className="grid">
        {results.map((item) => (
          <RecommendationCard
            key={item.id}
            item={item}
            onExclude={handleExclude}
          />
        ))}
      </section>
    </main>
  );
}

export default App;