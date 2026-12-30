import type { NextConfig } from "next";

const securityHeaders = [
  // Browsers ignore this over plain HTTP, so local development is unaffected.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), ambient-light-sensor=(self), microphone=()" },
];

// In GitHub Codespaces the forwarded port can report localhost as the Origin of a request
// made on the public address. These exact hosts are accepted there and nowhere else.
const { CODESPACE_NAME: name, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: domain } = process.env;
const codespaceHosts = name && domain ? [`${name}-3000.${domain}`, "localhost:3000"] : undefined;

const config: NextConfig = {
  poweredByHeader: false,
  // Photos are checked again on the server (8 MB); the extra room is for form overhead.
  experimental: { serverActions: { bodySizeLimit: "9mb", allowedOrigins: codespaceHosts } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
export default config;
