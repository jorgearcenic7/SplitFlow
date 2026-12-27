/** What a page may do beyond its own origin. */
interface PagePolicy {
  /** Partner sites whose bridge the page loads in a hidden frame. */
  frames?: string[];
  /** Other sites the page's forms post to. */
  forms?: string[];
}

// React needs eval in development only.
const DEV_SCRIPTS = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

/**
 * The security headers of every site, for next.config.ts. When two sources set the same header, Next.js
 * keeps the last one, so the bridge replaces the page policy.
 */
export function securityHeaders({ frames = [], forms = [] }: PagePolicy = {}) {
  return [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Not no-referrer: it makes browsers send "Origin: null" on form posts, which the demo reset checks.
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        {
          key: "Content-Security-Policy",
          value: policy({
            "default-src": "'self'",
            // Next.js starts the page with inline scripts.
            "script-src": `'self' 'unsafe-inline'${DEV_SCRIPTS}`,
            "style-src": "'self' 'unsafe-inline'",
            "img-src": "'self' data: blob:",
            // The visitor's key goes straight to the model provider they choose, which may be any site or one on their machine.
            "connect-src": "'self' https: http://localhost:* http://127.0.0.1:*",
            "worker-src": "'self'",
            "frame-src": ["'self'", ...frames].join(" "),
            "form-action": ["'self'", ...forms].join(" "),
            "frame-ancestors": "'none'",
            "base-uri": "'none'",
            "object-src": "'none'",
          }),
        },
      ],
    },
    {
      // Partner sites load the bridge in a hidden frame, so it must not limit framing. Payments are safe from
      // clickjacking: the runtime only runs them in the bridge's own top-level window.
      source: "/bridge/:path*",
      headers: [
        {
          key: "Content-Security-Policy",
          value: policy({ "default-src": "'self'", "form-action": "'none'", "base-uri": "'none'", "object-src": "'none'" }),
        },
      ],
    },
  ];
}

function policy(directives: Record<string, string>): string {
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources}`)
    .join("; ");
}
