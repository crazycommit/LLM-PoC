export default function BotAvatar({ size = 34 }) {
  return (
    <div className="bot-avatar" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={Math.round(size * 0.72)} height={Math.round(size * 0.72)} viewBox="0 0 32 32" fill="none">
        <rect x="4" y="6" width="24" height="20" rx="8" fill="#18182B" />
        <rect x="7" y="10" width="18" height="11" rx="5.5" fill="#2A275A" />
        <circle cx="12.5" cy="15.5" r="2.2" fill="#818CF8" />
        <circle cx="19.5" cy="15.5" r="2.2" fill="#818CF8" />
        <path d="M16 3v3" stroke="#5B4CEB" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="16" cy="2.5" r="1.6" fill="#5B4CEB" />
      </svg>
    </div>
  );
}
