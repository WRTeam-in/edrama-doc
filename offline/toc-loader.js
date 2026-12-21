/** Reads the heading id after the last # of a link, not the first. */
module.exports = function tocLoader(source) {
  const next = source.replace("link.href.indexOf('#')", "link.href.lastIndexOf('#')");
  if (next === source) this.emitWarning(new Error('useTOCHighlight has changed: check offline/toc-loader.js'));
  return next;
};
