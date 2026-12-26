/** Product mark: an open book with a spark. Keep in step with src/app/icon.svg. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <rect width="64" height="64" rx="15" fill="#4b3fd6" />
      <path
        fill="#f5b32f"
        d="M32 6c1.100 5.400 3.100 7.400 8.500 8.500-5.400 1.100-7.400 3.100-8.500 8.500-1.100-5.400-3.100-7.400-8.500-8.500 5.400-1.100 7.400-3.100 8.500-8.500Z"
      />
      <path
        fill="#fff"
        d="M9 24.500c8.200-2.400 15.500-1.200 21.500 3.500v24c-6-3.800-13.300-4.800-21.500-2.800ZM55 24.500c-8.200-2.400-15.500-1.200-21.500 3.500v24c6-3.800 13.300-4.800 21.500-2.800Z"
      />
    </svg>
  )
}
