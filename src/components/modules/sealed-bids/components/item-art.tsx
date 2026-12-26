/** The picture for a lot: an emoji, or a drawn chest (there is no treasure chest emoji). */
function ItemArt({ art, className }: { art: string; className?: string }) {
  if (art !== 'chest') {
    return (
      <span aria-hidden="true" className={className}>
        {art}
      </span>
    );
  }

  return (
    <svg aria-hidden="true" className={className} focusable="false" viewBox="0 0 64 64">
      <rect fill="#8a5a2b" height="30" rx="4" width="52" x="6" y="26" />

      <path d="M6 30 C6 12 58 12 58 30 Z" fill="#b57a3a" />

      <rect fill="#ffc21a" height="5" width="52" x="6" y="28" />

      <rect fill="#ffc21a" height="42" opacity="0.85" width="5" x="14" y="14" />

      <rect fill="#ffc21a" height="42" opacity="0.85" width="5" x="45" y="14" />

      <rect
        fill="#ffd96b"
        height="13"
        rx="2"
        stroke="#6b4420"
        strokeWidth="2"
        width="10"
        x="27"
        y="29"
      />

      <circle cx="32" cy="35" fill="#6b4420" r="1.8" />
    </svg>
  );
}

ItemArt.displayName = 'ItemArt';

export default ItemArt;
