import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3105";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login"],
        disallow: ["/api/", "/ghost", "/merchant", "/payments"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
