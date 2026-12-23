import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Cache Components: 'use cache', cacheLife, cacheTag, updateTag.
  // Do not turn this off — the starter's data functions use 'use cache'.
  cacheComponents: true,
  partialPrefetching: true,
}

export default nextConfig
