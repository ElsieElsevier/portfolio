import { useRef, useState } from "react";
import { callDemoApi } from "../api.js";
import { useSettings } from "../../components/settings.jsx";

// TEMPORARY "Try it" panel for Arrangely. The final design will replace this
// file; the API call and data format below can stay.
//
// The live API address comes from the VITE_ARRANGELY_API_URL build setting.
// Until it's set (or while the demo is a preview), the panel shows a
// clearly labelled sample result instead of calling AWS.

const API_URL = import.meta.env.VITE_ARRANGELY_API_URL || "";
const MAX_GUESTS = 40;

const SAMPLE_GUESTS = `Maya: bride's college roommate, loves hiking and photography (with Leo)
Leo: Maya's partner, an outdoorsy software engineer
Grandma Rose: groom's grandmother, prefers a quiet table
Sam: groom's coworker, big board game fan
Priya: groom's coworker, also into board games
Uncle Dave: retired pilot who loves golf (not with Sam)
Aunt June: Uncle Dave's wife, a retired teacher (with Uncle Dave)
Noah: bride's cousin, college student who plays guitar
Ellie: bride's cousin, college student and theater kid
Marcus: groom's best friend from high school, a hiking guide (with Tess)
Tess: Marcus's partner, a wildlife photographer
Mr. Alvarez: groom's old piano teacher`;

// Sample result shown in preview mode. Clearly labelled as a sample.
const SAMPLE_RESULT = {
  tables: [
    { table: 1, guests: ["Maya", "Leo", "Marcus", "Tess"].map((name) => ({ name })) },
    { table: 2, guests: ["Grandma Rose", "Uncle Dave", "Aunt June", "Mr. Alvarez"].map((name) => ({ name })) },
    { table: 3, guests: ["Sam", "Priya", "Noah", "Ellie"].map((name) => ({ name })) },
  ],
  summary: { guest_count: 12, tables_used: 3 },
};

const TABLE_COLORS = ["blue", "green", "purple", "red", "yellow", "gray"];

// "Name: description (with Partner) (not with A, B)" → API guest object
export function parseGuests(text) {
  const guests = [];
  const problems = [];
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line, i) => {
      const colon = line.indexOf(":");
      if (colon < 1) {
        problems.push(`Line ${i + 1} needs a name, a colon, then a description.`);
        return;
      }
      const name = line.slice(0, colon).trim();
      let description = line.slice(colon + 1).trim();
      const guest = { name, description };
      description = description.replace(/\(\s*not with ([^)]+)\)/i, (_, list) => {
        guest.avoid = list.split(/,| and /).map((s) => s.trim()).filter(Boolean);
        return "";
      });
      description = description.replace(/\(\s*with ([^)]+)\)/i, (_, partner) => {
        guest.partner = partner.trim();
        return "";
      });
      guest.description = description.trim();
      if (!guest.description) problems.push(`Add a description for ${name}.`);
      guests.push(guest);
    });
  return { guests, problems };
}

export default function ArrangelyDemo({ preview }) {
  const { tick } = useSettings();
  const [text, setText] = useState(SAMPLE_GUESTS);
  const [tables, setTables] = useState(3);
  const [seats, setSeats] = useState(4);
  const [state, setState] = useState({ phase: "idle" }); // idle | loading | done | error
  const [slow, setSlow] = useState(false);
  const abortRef = useRef(null);

  const { guests, problems } = parseGuests(text);
  const tooMany = guests.length > MAX_GUESTS;
  const tooFewSeats = tables * seats < guests.length;
  const inputError =
    problems[0] ||
    (tooMany && `This demo seats up to ${MAX_GUESTS} guests.`) ||
    (guests.length < 2 && "Add at least two guests.") ||
    (tooFewSeats &&
      `${tables} ${tables === 1 ? "table" : "tables"} of ${seats} seats fit only ${tables * seats} of ${guests.length} guests. Add tables or seats.`) ||
    null;

  async function run(e) {
    e.preventDefault();
    tick();
    if (inputError) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSlow(false);
    setState({ phase: "loading" });

    if (preview || !API_URL) {
      // Sample result after a short pause, so the loading state is visible
      setTimeout(() => setState({ phase: "done", result: SAMPLE_RESULT, sample: true }), 900);
      return;
    }
    try {
      const { data, ms } = await callDemoApi(
        API_URL,
        { guests, num_tables: tables, seats_per_table: seats },
        { signal: controller.signal, onSlow: () => setSlow(true) }
      );
      setState({ phase: "done", result: data, ms });
    } catch (err) {
      setState({ phase: "error", message: err.message });
    }
  }

  return (
    <form className="arr" onSubmit={run} noValidate>
      <div className="arr__head">
        <h3>Try it</h3>
        <span className="arr__status" role="status">
          <span className={`arr__dot${state.phase === "loading" ? " is-busy" : ""}`} aria-hidden="true" />
          {state.phase === "loading" ? (slow ? "Waking up" : "Working") : "Ready"}
        </span>
      </div>

      <div className="field">
        <label htmlFor="arr-guests">
          Guests, one per line
          <span className={tooMany ? "field__over" : ""}>
            {guests.length} of {MAX_GUESTS}
          </span>
        </label>
        <textarea
          id="arr-guests"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-describedby="arr-hint"
          spellCheck="false"
        />
        <p id="arr-hint" className="field__hint">
          Format: <code>Name: description</code>. Add <code>(with Name)</code> to keep a couple together, or{" "}
          <code>(not with Name)</code> to keep people apart.
        </p>
      </div>

      <div className="arr__controls">
        <div className="field field--num">
          <label htmlFor="arr-tables">Tables</label>
          <input id="arr-tables" type="number" min={1} max={10} value={tables} onChange={(e) => setTables(clamp(e.target.value, 1, 10))} />
        </div>
        <div className="field field--num">
          <label htmlFor="arr-seats">Seats per table</label>
          <input id="arr-seats" type="number" min={2} max={12} value={seats} onChange={(e) => setSeats(clamp(e.target.value, 2, 12))} />
        </div>
        <button type="submit" className="try-btn try-btn--big c-blue" disabled={state.phase === "loading"}>
          {state.phase === "loading" ? "Seating…" : "Seat my guests"}
        </button>
      </div>
      {inputError && <p className="arr__error" role="alert">{inputError}</p>}

      <div className="arr__out" aria-live="polite">
        {state.phase === "idle" && <p className="arr__empty">Your seating chart will appear here.</p>}
        {state.phase === "loading" && (
          <div className="arr__loading">
            <span className="pulse" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </span>
            <p>
              {slow
                ? "Waking the demo up. The first run after a quiet spell takes a few extra seconds."
                : "Seating your guests…"}
            </p>
          </div>
        )}
        {state.phase === "error" && (
          <p className="arr__error" role="alert">
            {state.message}
          </p>
        )}
        {state.phase === "done" && <Result result={state.result} ms={state.ms} sample={state.sample} onClear={() => setState({ phase: "idle" })} />}
      </div>
    </form>
  );
}

function Result({ result, ms, sample, onClear }) {
  const { summary } = result;
  const lift =
    summary.average_tablemate_similarity != null && summary.random_seating_similarity
      ? Math.round((summary.average_tablemate_similarity / summary.random_seating_similarity - 1) * 100)
      : null;
  return (
    <div className="arr__result">
      <div className="arr__result-head">
        <b>
          Seated {summary.guest_count} guests at {summary.tables_used} tables
        </b>
        <span>
          {sample ? <span className="tag c-yellow">Sample result</span> : ms != null && `Answered in ${(ms / 1000).toFixed(1)} s`}
          <button type="button" className="btn btn--sm" onClick={onClear}>
            Clear
          </button>
        </span>
      </div>
      <div className="arr__tables">
        {result.tables.map((t, i) => (
          <div key={t.table} className={`arr__table c-${TABLE_COLORS[i % TABLE_COLORS.length]}`}>
            <div className="arr__table-head">
              <b>Table {t.table}</b>
              <span>{t.guests.length} seated</span>
            </div>
            <ul>
              {t.guests.map((g) => (
                <li key={g.name} title={g.closest_tablemate ? `Most alike: ${g.closest_tablemate.name}` : undefined}>
                  <span className="arr__seat" aria-hidden="true" />
                  {g.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {lift != null && lift > 0 && (
        <p className="arr__note">Tablemates are {lift}% more alike than with random seating.</p>
      )}
      {summary.avoid_requests > 0 && (
        <p className="arr__note">
          {summary.avoid_conflicts === 0
            ? `All ${summary.avoid_requests} keep-apart request${summary.avoid_requests > 1 ? "s were" : " was"} honored.`
            : `${summary.avoid_conflicts} keep-apart request${summary.avoid_conflicts > 1 ? "s" : ""} couldn't be honored.`}
        </p>
      )}
    </div>
  );
}

function clamp(v, lo, hi) {
  const n = Math.round(Number(v));
  if (Number.isNaN(n)) return lo;
  return Math.min(hi, Math.max(lo, n));
}
