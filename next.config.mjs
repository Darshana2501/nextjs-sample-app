
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  experimental: {
    outputFileTracingIncludes: {
      "/api/watches-html": ["./views/watches.html"],
    },
  },
};

export default nextConfig;




