/**
 * QUOI     — la pastille « Pro », dans le dégradé du logo (Uriel, 22/10/2026).
 * POURQUOI — elle marque, partout, ce qu'une formule payante ajoute : une seule forme pour une seule
 *            idée. Elle nomme la formule qu'il faut : Éclaireur, ou Conquérant pour les Bilans.
 */
export function ProBadge({ formule = 'eclaireur' }: { formule?: 'eclaireur' | 'conquerant' }) {
  return <span className="pro-badge">{formule === 'conquerant' ? 'Conquérant' : 'Éclaireur'}</span>
}
