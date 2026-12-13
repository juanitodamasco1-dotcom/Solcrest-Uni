import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    reactStrictMode: true,
    productionBrowserSourceMaps: false,
    experimental: {
      webpackMemoryOptimizations: true,
      webpackBuildWorker: true,
      parallelServerBuildTraces: true,
      optimizePackageImports: ['lucide-react', 'motion'],
    },
    outputFileTracingExcludes: {
      '*': [
        './.next-dev/**/*',
        './.data/**/*',
        './design/**/*',
        './src/**/*',
        './public/assets/aistudio/**/*',
        './node_modules/@swc/**/*',
        './node_modules/@esbuild/**/*',
        './node_modules/esbuild/**/*',
        './node_modules/typescript/**/*',
        './node_modules/eslint/**/*',
        './node_modules/firebase-tools/**/*',
        './node_modules/tailwindcss/**/*',
        './node_modules/@tailwindcss/**/*',
        './node_modules/lightningcss*/**/*',
        './node_modules/caniuse-lite/**/*',
        './node_modules/sharp/**/*',
        './node_modules/@img/**/*',
      ],
    },
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: false,
    },
    // Allow access to remote image placeholder and hotlinked Stitch assets.
    images: {
      unoptimized: true,
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'lh3.googleusercontent.com',
          port: '',
          pathname: '/**',
        },
      ],
    },
    output: 'standalone',
    webpack: (config, {dev}) => {
      // Avoid writing a ~200MB webpack disk cache into tmpfs during production builds.
      if (!dev) {
        config.cache = false;
      }
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      return config;
    },
  };
}
