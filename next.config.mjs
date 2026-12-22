/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Reuse a visited page for 30s when the user navigates back to it. router.refresh()
    // drops this cache, so call it after any change other pages display.
    staleTimes: { dynamic: 30 },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    // Curated photos have stable URLs, so keep optimised copies for 31 days.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
        port: '',
        pathname: '/wikipedia/commons/**',
        search: '',
      },
    ],
  },
}

export default nextConfig
