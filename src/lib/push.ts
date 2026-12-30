/* The server posts to the address a browser gives it, so only the known push
   services are accepted. Anything else could aim the server at a private host. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];

export function isPushEndpoint(value: string) {
  if (value.length > 2000 || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.port && HOSTS.some((host) => host.test(url.hostname));
}
