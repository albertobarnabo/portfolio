/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Sub-apps that are their own Vercel projects, served under this domain.
    return [
      { source: "/intervous", destination: "https://intervous.vercel.app/intervous" },
      { source: "/intervous/:path*", destination: "https://intervous.vercel.app/intervous/:path*" },
      // OpalZero landing page is its own Vercel project (base path /opal-zero/).
      { source: "/opal-zero", destination: "https://opal-zero-landing-page.vercel.app/opal-zero/" },
      { source: "/opal-zero/:path*", destination: "https://opal-zero-landing-page.vercel.app/opal-zero/:path*" },
    ];
  },
};

module.exports = nextConfig;
