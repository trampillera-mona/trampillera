export function isPublicImagePath(pathname) {
  return typeof pathname === "string" && /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(pathname);
}

export function resolveSecureCookie({ nodeEnv = "development", cookieSecure } = {}) {
  if (cookieSecure === "true") return true;
  if (cookieSecure === "false") return false;
  return nodeEnv === "production";
}
