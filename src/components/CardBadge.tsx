import { Castle, Sparkles, Swords, X } from 'lucide-react';
import type { Card } from '../types/clash';

interface CardBadgeProps {
  card: Card;
  selected?: boolean;
  highlighted?: boolean;
  compact?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  subtitle?: string;
}

export function CardBadge({
  card,
  selected = false,
  highlighted = false,
  compact = false,
  dimmed = false,
  onClick,
  onRemove,
  subtitle,
}: CardBadgeProps) {
  const rarityClass = `rarity-${card.rarity.toLowerCase()}`;
  const TypeIcon = card.type === 'Spell' ? Sparkles : card.type === 'Building' ? Castle : Swords;

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={[
        'card-badge',
        rarityClass,
        selected ? 'is-selected' : '',
        highlighted ? 'is-highlighted' : '',
        compact ? 'is-compact' : '',
        dimmed ? 'is-dimmed' : '',
        onClick ? 'is-clickable' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      title={`${card.name} (${card.elixir} Elixir • ${card.rarity} ${card.type})`}
    >
      <div className="elixir-pill">{card.elixir}</div>
      {onRemove && (
        <button
          type="button"
          className="card-remove-btn"
          aria-label={`Remove ${card.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          <X size={12} />
        </button>
      )}
      <div className="card-icon-wrap">
        <TypeIcon size={compact ? 18 : 22} />
      </div>
      <div className="card-name">{card.name}</div>
      {!compact && <div className="card-meta">{subtitle ?? card.roles[0]}</div>}
    </div>
  );
}
