
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  outputFileTracingIncludes: {
    "/api/watches": ["./views/watches.html"],
  },
};

export default nextConfig;

