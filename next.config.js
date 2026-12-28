// Files are sent to the bucket and played from it. Read here, since `env` isn't
// available yet, and as in src/env.ts.
const r2AccountId =
  process.env.R2_ACCOUNT_ID?.trim() ||
  process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const bucket =
  r2AccountId && process.env.R2_BUCKET
    ? ` https://${r2AccountId}.r2.cloudflarestorage.com`
    : "";

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,

  // Pages that are now a part of Today. The browser keeps a #panel-… by itself.
  async redirects() {
    return [
      { source: "/dashboard/info", destination: "/dashboard/today" },
      { source: "/dashboard/info/panels", destination: "/dashboard/today" },
      {
        source: "/dashboard/automations",
        destination: "/dashboard/today#later",
      },
    ].map((redirect) => ({ ...redirect, permanent: false }));
  },

  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Updates to it must reach people at once
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(self), geolocation=(), interest-cohort=()",
          },
          ...(process.env.NODE_ENV === "production"
            ? [
                {
                  key: "Content-Security-Policy",
                  value: [
                    "default-src 'self'",
                    // 'unsafe-inline' is here because Next.js streams inline
                    // hydration scripts. A nonce-based CSP is the proper fix
                    // but our prior attempt broke hydration; revisit later.
                    "script-src 'self' 'unsafe-inline'",
                    "style-src 'self' 'unsafe-inline'",
                    "img-src 'self' data: blob: https:",
                    "font-src 'self' data:",
                    `connect-src 'self' *.composio.dev${bucket}`,
                    `media-src 'self' blob:${bucket}`,
                    "frame-ancestors 'none'",
                    "object-src 'none'",
                    "base-uri 'self'",
                    "form-action 'self'",
                    "upgrade-insecure-requests",
                  ].join("; "),
                },
              ]
            : []),
        ],
      },
      {
        // Its address holds a token until the page has read it. Not
        // no-referrer: Safari may then send its requests without an origin
        source: "/reset-password",
        headers: [{ key: "Referrer-Policy", value: "same-origin" }],
      },
      // Files from users. The last match wins, and a route can't override these.
      ...["/api/chat/image/:path*", "/api/files/:path*"].map((source) => ({
        source,
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; frame-ancestors 'none'; sandbox",
          },
        ],
      })),
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "logos.composio.dev",
      },
    ],
  },

  // It loads its own files while running, which bundling would break.
  serverExternalPackages: ["playwright-core"],

  // For the worker's image, see worker/Dockerfile.
  ...(process.env.BUILD_FOR_WORKER && {
    output: "standalone",
    outputFileTracingRoot: import.meta.dirname,
    outputFileTracingIncludes: {
      "/api/**": ["./node_modules/playwright-core/**/*"],
    },
  }),

  // Transpile packages if needed
  transpilePackages: [],

  // Strict mode for better debugging
  typescript: {
    ignoreBuildErrors: false,
  },

  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default config;
