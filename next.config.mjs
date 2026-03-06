/** @type {import('next').NextConfig} */
const nextConfig = {
    transpilePackages: ['react-map-gl', 'mapbox-gl'],
    images: {
        domains: ['lh3.googleusercontent.com', 'avatars.githubusercontent.com'],
    },
    eslint: {
        ignoreDuringBuilds: true,
    },
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        serverActions: {
            bodySizeLimit: '10mb',
        },
    },
    webpack: (config, { isServer }) => {
        // Fix for transformers.js / ONNX runtime
        if (!isServer) {
            config.resolve.fallback = {
                ...config.resolve.fallback,
                fs: false,
                path: false,
                crypto: false,
            };
        }

        // Handle ONNX files
        config.module.rules.push({
            test: /\.onnx$/,
            type: 'asset/resource',
        });

        return config;
    },
};

export default nextConfig;
