import type { RecommendationItem } from "../services/api";

interface RecommendationCardProps {
  item: RecommendationItem;
  onExclude: (id: string) => void;
}

export function RecommendationCard({ item, onExclude }: RecommendationCardProps) {
  return (
    <article className="card">
      <div className="card-header">
        <div>
          <span className="badge">{item.media_type.toUpperCase()}</span>
          <span className="status">{item.status}</span>
        </div>
        <strong className="score">{item.score.toFixed(1)}</strong>
      </div>

      <h3>{item.title}</h3>
      <p className="reason">{item.reason}</p>

      <div className="card-actions">
        <button
          type="button"
          className="ghost-btn"
          onClick={() => onExclude(item.id)}
        >
          Já vi / Ocultar
        </button>
      </div>
    </article>
  );
}