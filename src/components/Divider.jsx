export default function Divider() {
  return (
    <svg aria-hidden="true" className="my-6 h-3 w-full text-futa-400/60">
      <defs>
        <pattern id="adire" width="24" height="12" patternUnits="userSpaceOnUse">
          <path
            d="M0 6 L6 0 L12 6 L6 12 Z M12 6 L18 0 L24 6 L18 12 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="12" fill="url(#adire)" />
    </svg>
  )
}