export const prerender = true;

// Apache serves directories on the public site. The test servers also support extensionless HTML.
export const trailingSlash = import.meta.env.MODE === "production" || import.meta.env.MODE === "pages" ? "always" : "never";
