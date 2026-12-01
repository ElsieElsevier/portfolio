// ─────────────────────────────────────────────────────────────
// Project Lab: the list of demos.
//
// To add a demo:
//   1. Add an entry below. `id` becomes its address: jinbai.dev/lab/<id>.
//   2. If it has a "Try it" panel, build it in app/lab/demos/, register it
//      in app/lab/panels.js under the same id, and set `panel: true`.
//   3. Set `status` when it's ready.
//
// status:
//   "live"     – works for everyone; the card shows "Try demo"
//   "building" – in development; if it has a panel, the card still shows
//                "Try demo", and the demo runs on labelled sample data
//   "planned"  – not started; listed, but can't be opened
//
// color: a keycap color ("blue", "green", "red", "yellow", "purple", "gray").
// This file is plain data (no React), so the build can read it to
// pre-render one page per demo.
// ─────────────────────────────────────────────────────────────

export const demos = [
  {
    id: "arrangely",
    title: "Arrangely Seating Planner",
    shortTitle: "Arrangely",
    status: "building",
    panel: true,
    color: "yellow",
    summary: "Seat wedding guests at tables by how they're described, with couples kept together and feuds kept apart.",
    tryIt: "Describe a few guests in plain language and watch them get seated.",
    intro: "Seat wedding guests at tables by how they're described. Built in 36 hours at e{hack}2025, where it placed 2nd.",
    runsOn: ["AWS Lambda", "API Gateway", "Python"],
    steps: [
      { title: "You describe guests", text: "One line each, in plain language." },
      { title: "Each line becomes a vector", text: "A small language model (MiniLM) runs inside the function; nothing leaves AWS." },
      { title: "Similar guests cluster", text: "Spectral clustering groups people who'd get along." },
      { title: "Groups fit the tables", text: "Seat limits, couples kept together, keep-apart requests honored." },
    ],
    specs: [
      { label: "Runs on", value: "AWS Lambda (container image)" },
      { label: "API", value: "POST /seating via API Gateway" },
      { label: "Model", value: "all-MiniLM-L6-v2, bundled" },
      { label: "Limits", value: "40 guests · 10 runs a minute" },
      { label: "Your data", value: "Processed, then discarded" },
    ],
    links: [
      { label: "Source code", url: "https://github.com/ElsieElsevier/arrange.ly-wedding-seating-optimizer", github: true },
      { label: "Project write-up", to: "/projects" },
    ],
  },
  {
    id: "cve-tracker",
    title: "CVE Exploit Risk Tracker",
    shortTitle: "CVE Risk Tracker",
    status: "building",
    color: "red",
    summary: "Which vulnerabilities are being exploited now, and which are likely next, refreshed every day.",
    tryIt: "Filter and sort today's riskiest CVEs.",
    runsOn: ["S3", "CloudFront", "Static data"],
  },
  {
    id: "sms-spam",
    title: "SMS Spam Classifier",
    status: "planned",
    color: "blue",
    summary: "A trained model that flags spam text messages.",
    tryIt: "Paste a text message and see whether it gets flagged.",
    runsOn: ["In your browser", "ONNX"],
  },
  {
    id: "income",
    title: "Income Classifier",
    status: "planned",
    color: "purple",
    summary: "A PyTorch model predicting income bracket from census data.",
    tryIt: "Change a few inputs and watch the prediction move.",
    runsOn: ["In your browser", "ONNX"],
  },
];

export const statuses = {
  live: { label: "Live", color: "green" },
  building: { label: "Building", color: "yellow" },
  planned: { label: "Planned", color: "gray" },
};

// How the Lab runs (the architecture card on the Lab page)
export const labArchitecture = {
  note: "Defined in Terraform, deployed with GitHub Actions",
  steps: [
    { title: "Your browser", text: "the demo page" },
    { title: "CloudFront + WAF", text: "jinbai.dev/lab" },
    { title: "API Gateway", text: "rate-limited per demo" },
    { title: "AWS Lambda", text: "one function per demo" },
  ],
  points: [
    { title: "$0 while idle", text: "Serverless: you only pay when someone runs a demo." },
    { title: "Protected", text: "Rate limits, WAF rules and billing alarms on every demo." },
    { title: "Private", text: "Inputs are processed and discarded, never stored or logged." },
  ],
};
