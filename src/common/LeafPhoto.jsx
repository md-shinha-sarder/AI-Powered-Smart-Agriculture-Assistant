export default function LeafPhoto({ className = 'leaf-photo' }) {
  return <svg className={className} viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Rice leaf with brown spots">
    <rect width="120" height="120" fill="#6f8f3f" />
    <rect y="84" width="120" height="36" fill="#5b3d22" />
    <path d="M28 98C44 66 72 42 106 32c2 32-18 60-54 66-12 2-21 2-24 0Z" fill="#8db054" />
    <path d="M28 98C52 76 78 56 106 32" stroke="#6f8f3f" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <circle cx="60" cy="67" r="4" fill="#8a4a24" />
    <circle cx="75" cy="58" r="3.4" fill="#8a4a24" />
    <circle cx="52" cy="80" r="3.8" fill="#8a4a24" />
    <circle cx="70" cy="78" r="3" fill="#8a4a24" />
    <circle cx="43" cy="90" r="2.6" fill="#8a4a24" />
  </svg>
}
