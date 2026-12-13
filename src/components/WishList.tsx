import { ExternalLink, Heart, Sparkles } from 'lucide-react'
import type { Wishlist } from '../types'
import { safeUrl } from '../lib/utils'
export function WishList({ wishlist }: { wishlist: Wishlist }) {
  return (
    <div className="wish-display">
      {wishlist.likes && (
        <div className="wish-preference">
          <Heart size={17} />
          <div>
            <strong>Le cose che mi fanno felice</strong>
            <p>{wishlist.likes}</p>
          </div>
        </div>
      )}
      {wishlist.avoid && (
        <div className="wish-preference">
          <Sparkles size={17} />
          <div>
            <strong>Meglio evitare</strong>
            <p>{wishlist.avoid}</p>
          </div>
        </div>
      )}
      {wishlist.items.map((item, i) => (
        <div key={item.id} className="wish-item">
          <span className="wish-index">{String(i + 1).padStart(2, '0')}</span>
          <strong>{item.title}</strong>
          {safeUrl(item.url) && (
            <a
              className="icon-button"
              href={safeUrl(item.url)!}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Apri link per ${item.title}`}
            >
              <ExternalLink size={17} />
            </a>
          )}
        </div>
      ))}
      {!wishlist.likes && !wishlist.avoid && !wishlist.items.length && (
        <p className="muted">
          La wishlist è ancora vuota. Un pensiero scelto con cura è sempre una bella idea.
        </p>
      )}
    </div>
  )
}
