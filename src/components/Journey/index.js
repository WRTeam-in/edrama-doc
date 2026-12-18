import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import {Path} from '@site/src/components/Docs';
import styles from './styles.module.css';

/**
 * A two-lane journey map: who holds the work at each step, the creator (gold, like
 * Creator Portal paths) or the review team (green, like Admin Panel paths).
 *
 *   <Journey
 *     lanes={{creator: {name: 'Creator', place: 'in the Creator Portal'}, team: {...}}}
 *     steps={[
 *       {lane: 'creator', title: 'Sign in', text: '…', to: '#step-1'},
 *       {lane: 'handoff', title: 'Send for review', text: '…', receive: 'It appears in the Review queue', to: '#step-4'},
 *       {lane: 'team', title: 'Review it', text: '…', to: '#step-5'},
 *       {lane: 'return', title: 'The decision comes back', send: 'Sent with a reason', outcomes: [{tone, label, text}], to: '#step-7'},
 *     ]}
 *     idle={{team: {row: 2, text: 'Sees nothing yet.'}}}
 *     caption="Select a step to read it."
 *     legend="A solid line means that side is working; a dashed line means it waits."
 *   />
 *
 * A "handoff" step passes the work from the creator to the team, a "return" step
 * passes it back. Each lane's line is solid while that side is working on it and
 * dashed while it waits.
 */
const LANES = ['creator', 'team'];
const ROLE = {creator: 'Creator', team: 'Review team', auto: 'Automatic'};

const OUTCOME_ICONS = {
  live: 'M20 6 9 17l-5-5',
  warn: 'M3 12a9 9 0 0 1 15.4-6.4L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.4 6.4L3 16M3 21v-5h5',
  danger: 'M18 6 6 18M6 6l12 12',
};

function Glyph({d, size = 14}) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Which side holds the work after each step. */
function holders(steps) {
  let holder = 'creator';
  return steps.map((s) => {
    if (s.lane === 'handoff') holder = 'team';
    else if (s.lane === 'return') holder = 'creator';
    else holder = s.lane;
    return holder;
  });
}

const hasDot = (step, lane) => step.lane === lane || step.lane === 'handoff' || step.lane === 'return';

export function Journey({steps = [], lanes = {}, idle = {}, caption, legend}) {
  const after = holders(steps);
  const span = {};
  for (const lane of LANES) {
    const rows = steps.map((s, r) => (hasDot(s, lane) ? r : null)).filter((r) => r !== null);
    span[lane] = {first: rows[0] ?? 0, last: rows[rows.length - 1] ?? -1};
  }
  const before = (r) => (r === 0 ? 'creator' : after[r - 1]);

  // The line above and below a cell's dot: "active" (that side is working), "idle" (waiting) or "none".
  const segment = (r, lane, dir) => {
    const {first, last} = span[lane];
    if (dir === 'up') {
      if (r > last) return 'none';
      if (r <= first) return lane === 'creator' ? 'none' : 'idle';
      return before(r) === lane ? 'active' : 'idle';
    }
    if (r >= last) return 'none';
    if (r < first) return 'idle';
    return after[r] === lane ? 'active' : 'idle';
  };

  const cell = (step, r, lane) => {
    const n = r + 1;
    const numbered = step.lane === lane || (step.lane === 'handoff' && lane === 'creator') || (step.lane === 'return' && lane === 'creator');
    const half = !numbered && hasDot(step, lane);
    const note = !hasDot(step, lane) && idle[lane]?.row === n ? idle[lane].text : null;

    return (
      <div key={lane} className={clsx(styles.cell, styles[`lane_${lane}`], !numbered && !half && styles.quiet)}>
        <span className={clsx(styles.seg, styles.up, styles[`seg_${segment(r, lane, 'up')}`])} aria-hidden="true" />
        <span className={clsx(styles.seg, styles.down, styles[`seg_${segment(r, lane, 'down')}`])} aria-hidden="true" />

        {numbered && (
          <Link to={step.to} className={styles.station}>
            <span className={styles.badge} aria-hidden="true">
              {n}
            </span>
            <span className={styles.body}>
              <span className={styles.tag}>{ROLE[lane]}</span>
              <span className={styles.title}>
                <span className={styles.sr}>Step {n}, {ROLE[lane]}: </span>
                {step.title}
              </span>
              {step.text && <span className={styles.text}>{step.text}</span>}
              {step.outcomes && (
                <span className={styles.outcomes}>
                  {step.outcomes.map((o) => (
                    <span key={o.label} className={clsx(styles.outcome, styles[`out_${o.tone}`])}>
                      <span className={styles.outcomeIcon}>
                        <Glyph d={OUTCOME_ICONS[o.tone] || OUTCOME_ICONS.live} />
                      </span>
                      <span>
                        <strong>{o.label}</strong> {o.text}
                      </span>
                    </span>
                  ))}
                </span>
              )}
            </span>
          </Link>
        )}

        {half && (
          <div className={styles.half}>
            <span className={styles.ring} aria-hidden="true" />
            <span className={clsx(styles.arrow, step.lane === 'return' ? styles.arrowBack : styles.arrowOn)} aria-hidden="true" />
            <span className={styles.body}>
              <span className={styles.tag}>{ROLE[lane]}</span>
              <span className={styles.halfText}>{step.lane === 'handoff' ? step.receive : step.send}</span>
            </span>
          </div>
        )}

        {note && <span className={styles.note}>{note}</span>}
      </div>
    );
  };

  return (
    <figure className={styles.journey}>
      <div className={styles.board}>
        <span className={clsx(styles.laneBg, styles.laneLeft, styles.lane_creator)} aria-hidden="true" />
        <span className={clsx(styles.laneBg, styles.laneRight, styles.lane_team)} aria-hidden="true" />
        <div className={styles.heads}>
          {LANES.map((lane) => (
            <div key={lane} className={clsx(styles.head, styles[`lane_${lane}`])}>
              <span className={styles.headName}>{lanes[lane]?.name ?? ROLE[lane]}</span>
              {lanes[lane]?.place && <span className={styles.headPlace}>{lanes[lane].place}</span>}
            </div>
          ))}
        </div>
        <ol className={styles.rows}>
          {steps.map((step, r) => (
            <li key={r} className={clsx(styles.row, styles[`row_${step.lane}`])}>
              {LANES.map((lane) => cell(step, r, lane))}
            </li>
          ))}
        </ol>
      </div>
      {(caption || legend) && (
        <figcaption className={styles.caption}>
          {caption}
          {legend && <span className={styles.legend}> {legend}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * The signpost under a step's heading: who acts, where, and how you know the step is done.
 *   <StepInfo who="creator" where="New series" done="A draft only the creator can see." />
 * `where` is a menu path (or a list of them); it opens in the creator's or the team's panel.
 */
export function StepInfo({who = 'creator', where, done}) {
  const panel = who === 'team' ? 'admin' : 'creator';
  const places = where ? (Array.isArray(where) ? where : [where]) : [];
  return (
    <div className={clsx(styles.info, styles[`lane_${who}`])}>
      <div className={styles.infoTop}>
        <span className={styles.infoWho}>
          <span className={styles.infoDot} aria-hidden="true" />
          {ROLE[who] ?? who}
        </span>
        {places.map((p) => (
          <Path key={p} panel={panel}>
            {p}
          </Path>
        ))}
      </div>
      {done && (
        <p className={styles.infoDone}>
          <span className={styles.infoDoneLabel}>Done when</span> {done}
        </p>
      )}
    </div>
  );
}

/**
 * The review team's three decisions, side by side, each linking to what follows it.
 *   <Decisions items={[{tone: 'live', title: 'Approve', text: '…', to: '#approved'}]} />
 */
export function Decisions({items = []}) {
  return (
    <div className={styles.decisions}>
      {items.map((d) => (
        <Link key={d.title} to={d.to} className={clsx(styles.decision, styles[`out_${d.tone}`])}>
          <span className={styles.decisionIcon}>
            <Glyph d={OUTCOME_ICONS[d.tone] || OUTCOME_ICONS.live} size={18} />
          </span>
          <span className={styles.decisionTitle}>{d.title}</span>
          <span className={styles.decisionText}>{d.text}</span>
          {d.after && <span className={styles.decisionAfter}>{d.after}</span>}
        </Link>
      ))}
    </div>
  );
}
