// backend/utils/renderEmail.js
const babel = require('@babel/core');
const fs = require('fs');
const path = require('path');
const React = require('react');

let render;
async function getRenderer() {
  if (!render) {
    const pkg = await import('@react-email/render');
    render = pkg.render;
  }
  return render;
}

/**
 * Require a JSX file on the fly by transpiling it with Babel.
 */
function requireJsx(filepath) {
  const code = fs.readFileSync(filepath, 'utf8');
  const result = babel.transformSync(code, {
    presets: ['@babel/preset-react'],
    filename: filepath,
    sourceType: 'script' // Force CommonJS
  });
  
  // Evaluate the transpiled code
  const m = { exports: {} };
  const wrapper = new Function('require', 'module', 'exports', '__dirname', '__filename', result.code);
  wrapper(
    id => {
      // Handle relative requires like '../components/AbuadEmailLayout.js'
      if (id.startsWith('.')) {
        let resolvedPath = path.resolve(path.dirname(filepath), id);
        // If there's no extension, try .jsx then .js
        if (!path.extname(resolvedPath)) {
          if (fs.existsSync(resolvedPath + '.jsx')) {
            resolvedPath += '.jsx';
          } else {
            resolvedPath += '.js';
          }
        }
        return requireJsx(resolvedPath);
      }
      return require(id);
    },
    m,
    m.exports,
    path.dirname(filepath),
    filepath
  );
  return m.exports;
}

/**
 * Compiles a React Email component to an HTML string.
 * @param {string} templatePath - The absolute path to the .js React component
 * @param {Object} props - The props to pass to the component
 * @returns {Promise<string>} The compiled HTML string
 */
async function compileEmail(templatePath, props) {
  const renderFn = await getRenderer();
  
  // Transpile and load the component
  const Component = requireJsx(templatePath);
  
  const element = React.createElement(Component, props);
  const html = await renderFn(element);
  return html;
}

module.exports = { compileEmail };
