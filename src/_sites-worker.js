// Freebuff Sites worker for the A Place Beyond Time SPA.
// Uploaded static assets live under the ASSETS binding, which serves the
// project's dist-deploy/ at the CDN root. The asset namespace treats "/" as
// the default document (the index.html content) and redirects an explicit
// "/index.html" back to "/", so the SPA fallback fetches "/" rather than
// "/index.html" to avoid bouncing the client back to the root.
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const ext = path.includes(".") ? path.slice(path.lastIndexOf(".")) : "";
    const isAsset = ext !== "" && !path.endsWith("/");

    if (isAsset) {
      return env.ASSETS.fetch(request);
    }

    // Anything without a file extension (client-side routes, "/", "/letters",
    // "/memories", ...) is the SPA. Serve the default document so the client
    // router can take over. Reduced-motion users see a crossfade between the
    // cover and the archive; room-to-room turns use the same grammar.
    return env.ASSETS.fetch(new Request(new URL("/", url.origin), request));
  },
};
