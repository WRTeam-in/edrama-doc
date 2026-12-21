import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useHistory} from '@docusaurus/router';
import styles from './styles.module.css';

/**
 * Search for the offline copy. The index is bundled as a script, because a page opened from disk
 * can't fetch files. scripts/build-offline.mjs writes ../../search-index.json before the build.
 * An entry is {u: page address, h: '#heading' or '', p: page title, t: heading, b: text}.
 */
const LIMIT = 12;
let indexPromise = null;
const loadIndex = () => {
  indexPromise = indexPromise || import('../../search-index.json').then((m) => m.default || m);
  return indexPromise;
};

function score(entry, words) {
  let total = 0;
  const page = entry.p.toLowerCase();
  const heading = entry.t.toLowerCase();
  const body = entry.b.toLowerCase();
  for (const word of words) {
    let best = 0;
    if (page.includes(word)) best = page.startsWith(word) ? 12 : 9;
    if (heading.includes(word)) best = Math.max(best, heading.startsWith(word) ? 11 : 8);
    if (body.includes(word)) best += 2;
    if (!best) return 0;
    total += best;
  }
  return total + (entry.h ? 0 : 1);
}

function excerpt(body, words) {
  const lower = body.toLowerCase();
  const at = words.map((w) => lower.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0;
  const start = Math.max(0, at - 30);
  return `${start ? '…' : ''}${body.slice(start, start + 110)}${body.length > start + 110 ? '…' : ''}`;
}

function Marked({text, words}) {
  const pattern = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(pattern).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

export default function SearchBar() {
  const history = useHistory();
  const root = useRef(null);
  const input = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState(null);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = index && words.length
    ? index.map((entry) => ({entry, s: score(entry, words)})).filter((r) => r.s).sort((a, b) => b.s - a.s).slice(0, LIMIT).map((r) => r.entry)
    : [];

  const focus = () => {
    loadIndex().then(setIndex);
    setOpen(true);
  };

  const go = useCallback((entry) => {
    setOpen(false);
    setQuery('');
    input.current?.blur();
    history.push(entry.u + entry.h);
  }, [history]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    const onDown = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length) setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (e.key === 'Enter' && results[active]) {
      go(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    }
  };

  return (
    <div className={styles.root} ref={root}>
      <input
        ref={input}
        className={`navbar__search-input ${styles.input}`}
        type="search"
        placeholder="Search"
        aria-label="Search the documentation"
        autoComplete="off"
        value={query}
        onFocus={focus}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
      />
      {open && words.length > 0 && index && (
        <div className={styles.menu}>
          {results.length === 0 && <p className={styles.empty}>No results for “{query}”</p>}
          {results.map((entry, i) => (
            <button
              key={entry.u + entry.h}
              type="button"
              className={i === active ? `${styles.item} ${styles.active}` : styles.item}
              ref={i === active ? (el) => el?.scrollIntoView({block: 'nearest'}) : undefined}
              onMouseMove={() => setActive(i)}
              onClick={() => go(entry)}
            >
              <span className={styles.title}><Marked text={entry.t || entry.p} words={words} /></span>
              {entry.t && <span className={styles.page}>{entry.p}</span>}
              {entry.b && <span className={styles.text}><Marked text={excerpt(entry.b, words)} words={words} /></span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
