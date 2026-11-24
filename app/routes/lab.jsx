import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { lab } from "../content.js";
import { demos, labArchitecture, statuses } from "../lab/demos.js";
import { panels } from "../lab/panels.js";
import { useTick } from "../components/settings.jsx";
import { Btn, Dots, Flow, Footer, Icon, Pager, TopBar, pageMeta } from "../components/ui.jsx";

// One page for the Lab and every demo:
//   /lab            → browse all demos
//   /lab/<demoId>   → that demo takes over the page; the others move to a side rail

export const meta = ({ params }) => {
  const demo = demos.find((d) => d.id === params.demoId);
  if (demo) {
    return pageMeta({
      title: `${demo.title} demo`,
      description: `${demo.summary} An interactive demo in my Project Lab.`,
      path: `/lab/${demo.id}`,
    });
  }
  return pageMeta({
    title: "Project Lab",
    description: "Interactive demos of my projects, running on AWS infrastructure I built.",
    path: "/lab",
  });
};

const canOpen = (d) => d.panel && panels[d.id] && d.status !== "planned";

export default function Lab() {
  const { demoId } = useParams();
  const open = demoId ? demos.find((d) => d.id === demoId) : null;

  // An unknown or unavailable demo address goes back to the Lab
  if (demoId && (!open || !canOpen(open))) return <Navigate to="/lab" replace />;

  return (
    <main id="main" className="page">
      <TopBar crumb={open ? `lab / ${open.id}` : "lab"} />
      <LabBanner />
      {open ? <DemoView demo={open} /> : <Browse />}
      <Pager id="lab" />
      <Footer />
    </main>
  );
}

function LabBanner() {
  return (
    <section className="lab-banner key-card key-card--fill c-yellow" aria-labelledby="lab-title">
      <div className="lab-banner__text">
        <span className="label">04 Project Lab</span>
        <h1 id="lab-title">{lab.title}</h1>
        <p>{lab.text}</p>
      </div>
      <div className="lab-banner__art" aria-hidden="true">
        {Icon.gamepad(56)}
        <Dots />
      </div>
    </section>
  );
}

// ── Browsing: filters, demo cards, how the Lab runs ──────────
const FILTERS = ["all", "live", "building", "planned"];

function Browse() {
  const [filter, setFilter] = useState("all");
  const count = (f) => (f === "all" ? demos.length : demos.filter((d) => d.status === f).length);
  const shown = demos.filter((d) => filter === "all" || d.status === filter);

  return (
    <div className="lab-browse">
      <div className="lab-toolbar">
        <div className="filters" role="group" aria-label="Filter demos">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className="filter"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : statuses[f].label}
              <span className="filter__count">{count(f)}</span>
            </button>
          ))}
        </div>
        <span className="lab-toolbar__note">{lab.wakeNote}</span>
      </div>

      <div className="demo-grid">
        {shown.map((d) => (
          <DemoCard key={d.id} demo={d} />
        ))}
        {shown.length === 0 && <p className="demo-empty">No demos here yet.</p>}
      </div>

      <HowTheLabRuns />
    </div>
  );
}

function useTickHandlers() {
  const tick = useTick();
  return { tick: tick.onMouseEnter, tickProps: tick };
}

function StatusPill({ status, extra }) {
  const s = statuses[status];
  return (
    <span className={`status-pill c-${s.color}`}>
      <span className="status-pill__dot" aria-hidden="true" />
      {s.label}
      {extra && ` · ${extra}`}
    </span>
  );
}

function DemoCard({ demo: d }) {
  const { tickProps } = useTickHandlers();
  const openable = canOpen(d);
  return (
    <article className={`demo-card key-card lift c-${d.color}`}>
      <div className="demo-card__top">
        <span className="demo-icon" aria-hidden="true">
          {Icon.gamepad(24)}
        </span>
        <StatusPill status={d.status} />
      </div>
      <div className="demo-card__text">
        <h2>{d.title}</h2>
        <p>{d.summary}</p>
      </div>
      <div className="demo-card__try">
        <span className="eyebrow">Try it</span>
        <p>{d.tryIt}</p>
      </div>
      <div className="demo-card__foot">
        <ul className="chips" aria-label="Runs on">
          {d.runsOn.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        {openable ? (
          <Link to={`/lab/${d.id}`} className="try-btn" viewTransition {...tickProps}>
            {Icon.play()}
            Try demo
            <span className="visually-hidden"> {d.title}</span>
          </Link>
        ) : (
          <span className="try-btn try-btn--off">
            {Icon.play()}
            {d.status === "building" ? "In development" : "Not started"}
          </span>
        )}
      </div>
    </article>
  );
}

function HowTheLabRuns() {
  return (
    <section className="lab-how key-card key-card--lg" aria-labelledby="lab-how-title">
      <div className="lab-how__head">
        <h2 id="lab-how-title">How the Lab runs</h2>
        <span>{labArchitecture.note}</span>
      </div>
      <Flow steps={labArchitecture.steps.map((s) => ({ label: s.title, detail: s.text }))} />
      <div className="lab-how__points">
        {labArchitecture.points.map((p) => (
          <div key={p.title}>
            <b>{p.title}</b>
            <span>{p.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── An open demo: side rail + the demo stage ─────────────────
function DemoView({ demo }) {
  const Panel = panels[demo.id];
  const preview = demo.status !== "live";
  return (
    <div className="lab-play">
      <section className={`stage key-card key-card--lg c-${demo.color}`} aria-labelledby="demo-title">
        <header className="stage__head">
          <div className="stage__intro">
            <div className="stage__meta">
              <StatusPill status={demo.status} extra={preview ? "preview" : null} />
              <span className="stage__url">jinbai.dev/lab/{demo.id}</span>
            </div>
            <h2 id="demo-title">{demo.title}</h2>
            {demo.intro && <p>{demo.intro}</p>}
            {demo.links && (
              <div className="btn-row">
                {demo.links.map((l) =>
                  l.to ? (
                    <Btn key={l.label} to={l.to}>
                      {l.label}
                    </Btn>
                  ) : (
                    <Btn key={l.label} href={l.url} newTab>
                      {l.github && Icon.github()}
                      {l.label}
                    </Btn>
                  )
                )}
              </div>
            )}
          </div>
          <Link to="/lab" className="btn stage__close" viewTransition aria-label="Close demo and show all demos">
            {Icon.close()}
            Close
          </Link>
        </header>

        {preview && (
          <p className="stage__notice">
            <b>Preview.</b> This demo's live back end isn't switched on yet, so it shows sample results.
          </p>
        )}

        <div className="stage__panel">
          <Panel demo={demo} preview={preview} />
        </div>

        {(demo.steps || demo.specs) && (
          <div className="stage__info">
            {demo.steps && (
              <section className="info-card" aria-labelledby="hiw">
                <h3 id="hiw" className="eyebrow">
                  How it works
                </h3>
                <ol className="steps">
                  {demo.steps.map((s, i) => (
                    <li key={s.title}>
                      <span className="steps__n" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span>
                        <b>{s.title}</b>
                        <span>{s.text}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {demo.specs && (
              <section className="info-card" aria-labelledby="uth">
                <h3 id="uth" className="eyebrow">
                  Under the hood
                </h3>
                <dl className="specs">
                  {demo.specs.map((s) => (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        )}
      </section>

      <aside className="rail" aria-label="All demos">
        <div className="rail__list">
          <span className="eyebrow">Demos</span>
          <ul>
            {demos.map((d) => (
              <RailItem key={d.id} demo={d} current={d.id === demo.id} />
            ))}
          </ul>
        </div>
        <div className="rail__how">
          <span className="eyebrow">How the Lab runs</span>
          <ol>
            {labArchitecture.steps.map((s) => (
              <li key={s.title}>{s.title}</li>
            ))}
          </ol>
          <span className="rail__how-note">$0 while idle · rate-limited · nothing stored</span>
        </div>
      </aside>
    </div>
  );
}

function RailItem({ demo: d, current }) {
  const { tickProps } = useTickHandlers();
  const body = (
    <>
      <span className="rail__icon" aria-hidden="true">
        {Icon.gamepad(18)}
      </span>
      <span className="rail__text">
        <b>{d.shortTitle || d.title}</b>
        <span>
          <span className="rail__dot" aria-hidden="true" />
          {statuses[d.status].label}
          {current && " · open"}
        </span>
      </span>
    </>
  );
  const cls = `rail__item c-${d.color} status-${d.status}${current ? " is-current" : ""}`;
  return (
    <li>
      {canOpen(d) && !current ? (
        <Link to={`/lab/${d.id}`} className={cls} viewTransition {...tickProps}>
          {body}
        </Link>
      ) : (
        <span className={cls} aria-current={current ? "page" : undefined}>
          {body}
        </span>
      )}
    </li>
  );
}
