// Server only: set by Vercel at build time, not sent to the browser.
export const SITE_HOST =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    "les-esprits-de-noel.merrymate.fr";
