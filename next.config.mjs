/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
  // Disable strict ESM lint checks for external 3D libraries if needed
  images: {
    domains: [],
  },
};

export default nextConfig;
