const path = require('path');

/**
 * Used only by the offline build (npm run build:offline): a search box that works without a server,
 * and the "On this page" highlight for addresses that hold two # signs (#/docs/page/#heading).
 */
module.exports = function offlinePlugin() {
  return {
    name: 'edrama-offline',
    getThemePath: () => path.resolve(__dirname, 'theme'),
    configureWebpack: () => ({
      module: {
        rules: [{test: /useTOCHighlight\.js$/, enforce: 'pre', use: [path.resolve(__dirname, 'toc-loader.js')]}],
      },
    }),
  };
};
