// Every page is pre-rendered to its own static HTML file at build time
// (build/client/<page>/index.html), so S3 + CloudFront can serve it with
// no server. A CloudFront Function maps /experience to /experience/index.html.
import { demos } from "./app/lab/demos.js";

// Each demo that can be opened gets its own page: /lab/<id>
const demoPages = demos.filter((d) => d.panel && d.status !== "planned").map((d) => `/lab/${d.id}`);

export default {
  ssr: false,
  prerender: [
    "/",
    "/experience",
    "/projects",
    "/lab",
    ...demoPages,
    "/skills",
    "/certifications",
    "/research",
    "/education",
    "/404",
  ],
};
