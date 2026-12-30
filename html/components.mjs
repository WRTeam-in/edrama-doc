/**
 * The page components of the documentation as plain HTML, without JavaScript.
 *
 * The website draws the same components with React (src/components). Here each one is a small
 * function that returns ordinary elements; css/style.css gives them their look.
 */
import {Children, Fragment, createElement as h} from 'react';

const PANELS = {admin: 'Admin Panel', creator: 'Creator Portal', app: 'App', server: 'Server'};
const ROLES = {creator: 'Creator', team: 'Review team', auto: 'Automatic'};
const SERVER = 'https://admin.your-domain.com';
const COMMON_GUIDE = 'https://wrteam-in.github.io/common_app_doc/';

/**
 * @param {object} page
 * @param {(target: string) => string} page.link      Turns a link of the page into one that works from its HTML file.
 * @param {string} page.root                          The way back to the documentation's folder: "" or "../".
 * @param {Record<string, {src: string, w: number, h: number}>} page.screens  Every screenshot with its size.
 */
export function pageComponents({link, root, screens}) {
  const shown = {};

  const Link = ({href = '', children}) => h('a', {href: link(href)}, children);

  /** A menu path: <Path panel="creator">My series › New series</Path> */
  const Path = ({children, panel = 'admin'}) => {
    const parts = Children.toArray(children).join('').split('›').map((part) => part.trim()).filter(Boolean);
    return h('span', {className: `path path-${panel}`}, h('b', null, PANELS[panel]), ` › ${parts.join(' › ')}`);
  };

  const Pill = ({children, tone = 'neutral'}) => h('span', {className: `pill pill-${tone}`}, children);

  const Steps = ({children}) => h('div', {className: 'steps'}, children);

  const Flow = ({steps = [], caption}) =>
    h(
      'div',
      {className: 'flow'},
      h(
        'ol',
        null,
        steps.map((step, i) => {
          const {label, tone = 'neutral', note} = typeof step === 'string' ? {label: step} : step;
          return h('li', {key: i}, h(Pill, {tone}, label), note && h('small', null, ` ${note}`));
        }),
      ),
      caption && h('p', {className: 'caption'}, caption),
    );

  const Cards = ({items = []}) =>
    h(
      'ul',
      {className: 'cards'},
      items.map((card, i) =>
        h(
          'li',
          {key: i},
          h('h3', null, card.to ? h(Link, {href: card.to}, card.title) : card.title),
          card.text && h('p', null, card.text),
        ),
      ),
    );

  const HelpBanner = ({title = 'Want us to set it up for you?', text, to = '/docs/help/support/', cta = 'Contact support'}) =>
    h(
      'aside',
      {className: 'help-banner'},
      h('h2', null, title),
      h('p', null, text || 'WRTeam can install the Admin Panel on your server, connect Firebase, the stores and AdMob, and publish your branded app.'),
      h('p', null, h(Link, {href: to}, cta)),
    );

  const Access = ({area, view, edit, owner}) =>
    h(
      'div',
      {className: 'access'},
      h('p', null, h('strong', null, `Permission area: ${area}`)),
      h(
        'ul',
        null,
        view && h('li', null, h(Pill, null, 'View'), ` ${view}`),
        edit && h('li', null, h(Pill, {tone: 'accent'}, 'Edit'), ` ${edit}`),
        owner && h('li', null, h(Pill, {tone: 'vip'}, 'Owner'), ` ${owner}`),
      ),
    );

  const Defaults = ({rows = [], title = 'Out of the box'}) =>
    h(
      'div',
      {className: 'table'},
      h(
        'table',
        null,
        h('caption', null, title),
        h('tbody', null, rows.map(([name, value]) => h('tr', {key: name}, h('th', {scope: 'row'}, name), h('td', null, value)))),
      ),
    );

  /** A screenshot with numbered markers, and what each number is below it. A number links to its explanation. */
  const Screen = ({id, type = 'browser', url = '', title, caption, markers = []}) => {
    const shot = screens[id];
    if (!shot) throw new Error(`No screenshot for <Screen id="${id}">`);
    shown[id] = (shown[id] || 0) + 1;
    const name = shown[id] > 1 ? `${id}-${shown[id]}` : id;
    const tall = shot.h / shot.w > (type === 'phone' ? 2.3 : 0.8);
    return h(
      'figure',
      {className: `screen screen-${type}`},
      type === 'browser' && h('p', {className: 'screen-address'}, `your-domain.com${url}`),
      h(
        'div',
        tall ? {className: 'screen-view screen-tall', tabIndex: 0} : {className: 'screen-view'},
        h(
          'div',
          {className: 'screen-picture'},
          h('img', {src: `${root}images/screens/${shot.src}`, alt: title ? `${title} screen` : 'Screenshot', width: shot.w, height: shot.h, loading: 'lazy'}),
          markers.map((marker, i) =>
            h(
              'a',
              {key: i, className: 'marker', href: `#${name}-${i + 1}`, title: marker.title, style: {left: `${marker.x}%`, top: `${marker.y}%`}},
              i + 1,
            ),
          ),
        ),
      ),
      markers.length > 0 &&
        h(
          'ol',
          {className: 'screen-notes'},
          markers.map((marker, i) =>
            h('li', {key: i, id: `${name}-${i + 1}`}, h('strong', null, marker.text && /[^.?!:…]$/.test(marker.title) ? `${marker.title}:` : marker.title), marker.text && ` ${marker.text}`),
          ),
        ),
      caption && h('figcaption', null, caption),
    );
  };

  /** Every tab one below the other, each under its own name, so nothing is hidden. */
  const Tabs = ({children}) => h('div', {className: 'tabs'}, children);
  const TabItem = ({label, value, children}) => h('section', {className: 'tab'}, h('p', {className: 'tab-name'}, label || value), children);

  const Checklist = ({children}) => h('div', {className: 'checklist'}, children);
  const ChecklistGroup = ({title, children}) => h('section', null, h('h3', null, title), h('ul', null, children));
  const ChecklistItem = ({children}) =>
    h('li', null, h('input', {type: 'checkbox', 'aria-label': 'Done'}), ' ', h('span', null, children));

  /** The website fills in the reader's own domain here; a plain page names the example address to replace. */
  const DomainInput = () =>
    h(
      'p',
      {className: 'domain'},
      'Replace ',
      h('code', null, 'admin.your-domain.com'),
      " below with your Admin Panel's domain.",
    );
  const ServerUrl = ({path = ''}) => h('code', null, `${SERVER}${path}`);

  /** The website has a calculator here; a plain page shows its formula and its starting values worked out. */
  const EarningsCalculator = () => {
    const rows = [
      ['Paid coins spent', 'coins per episode × episodes unlocked', '60 × 1,000 = 60,000'],
      ['Gross money', 'paid coins × coin value', '60,000 × 0.0099 = 594.00 USD'],
      ['Net money', 'gross money × (100% − store fee)', '594.00 × 85% = 504.90 USD'],
      ['The creator gets', 'net money × creator share', '504.90 × 50% = 252.45 USD'],
      ['You keep', 'net money − the creator’s part', '504.90 − 252.45 = 252.45 USD'],
    ];
    return h(
      'div',
      {className: 'table'},
      h(
        'table',
        null,
        h('thead', null, h('tr', null, ['Step', 'How to work it out', 'With the starting values'].map((name) => h('th', {key: name}, name)))),
        h('tbody', null, rows.map((row) => h('tr', {key: row[0]}, h('th', {scope: 'row'}, row[0]), h('td', null, row[1]), h('td', null, row[2])))),
      ),
    );
  };

  const CommonGuide = ({to = '', title = 'Common app guide', text}) =>
    h(
      'aside',
      {className: 'common-guide'},
      h('p', null, 'WRTeam common app guide: ', h('a', {href: `${COMMON_GUIDE}${to}`}, title)),
      text && h('p', null, text),
    );

  /** The review workflow: each step with who has the series, linked to its explanation. */
  const Journey = ({steps = [], lanes = {}, idle = {}, caption}) =>
    h(
      'figure',
      {className: 'journey'},
      h('p', null, ['creator', 'team'].map((lane) => h(Fragment, {key: lane}, h('span', {className: `role role-${lane}`}, lanes[lane].name), ` ${lanes[lane].place}. `))),
      h(
        'ol',
        null,
        steps.map((step, i) => {
          const role = step.lane === 'team' ? 'team' : 'creator';
          const waiting = Object.values(idle).find((note) => note.row === i + 1);
          const other = Object.keys(idle).find((lane) => idle[lane] === waiting);
          return h(
            'li',
            {key: i, className: `step-${role}`},
            h('p', null, h('span', {className: `role role-${role}`}, ROLES[role]), ' ', h('strong', null, h(Link, {href: step.to}, step.title))),
            step.text && h('p', null, step.text),
            (step.receive || step.send) && h('p', null, h('span', {className: 'role role-team'}, ROLES.team), ` ${step.receive || step.send}`),
            step.outcomes && h('ul', null, step.outcomes.map((outcome) => h('li', {key: outcome.label}, h('strong', null, outcome.label), ` ${outcome.text}`))),
            waiting && h('p', null, h('span', {className: `role role-${other}`}, ROLES[other]), ` ${waiting.text}`),
          );
        }),
      ),
      caption && h('figcaption', null, caption),
    );

  /** Who does a step, where, and how you know it is done. */
  const StepInfo = ({who = 'creator', where, done}) =>
    h(
      'div',
      {className: 'step-info'},
      h(
        'p',
        null,
        h('span', {className: `role role-${who}`}, ROLES[who]),
        [where].flat().filter(Boolean).map((place) => h(Fragment, {key: place}, ' ', h(Path, {panel: who === 'team' ? 'admin' : 'creator'}, place))),
      ),
      done && h('p', null, h('strong', null, 'Done when: '), done),
    );

  const Decisions = ({items = []}) =>
    h(
      'ul',
      {className: 'cards'},
      items.map((item) =>
        h('li', {key: item.title, className: `card-${item.tone}`}, h('h3', null, h(Link, {href: item.to}, item.title)), h('p', null, item.text), item.after && h('p', null, item.after)),
      ),
    );

  return {
    a: Link,
    Access,
    Cards,
    Checklist,
    ChecklistGroup,
    ChecklistItem,
    CommonGuide,
    Decisions,
    Defaults,
    DomainInput,
    EarningsCalculator,
    Flow,
    HelpBanner,
    Journey,
    Path,
    Pill,
    Screen,
    ServerUrl,
    StepInfo,
    Steps,
    TabItem,
    Tabs,
  };
}
