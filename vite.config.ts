import { defineConfig, type Plugin } from 'vite';

// The built page shows its loading screen at once and fetches the game behind it: the style sheet goes into the page
// (a linked one holds back the first paint), and the script is read piece by piece, so the bar shows what has arrived.
// The script tag then finds the file in the browser's cache.
function loadingScreen(): Plugin {
  return {
    name: 'loading-screen',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return html;
        let size = 0;
        for (const [name, f] of Object.entries(bundle)) {
          if (f.type === 'chunk') size += Buffer.byteLength(f.code);
          else if (name.endsWith('.css')) {
            const css = String(f.source);
            html = html.replace(/\s*<link rel="stylesheet"[^>]*>/, () => `\n    <style>${css}</style>`);
            delete bundle[name];
          }
        }
        let src = '';
        html = html.replace(/\s*<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/, (_, s: string) => ((src = s), ''));
        if (!src || !size) throw new Error('loading-screen: no script found in the page');
        const loader = `(async function () {
        var url = ${JSON.stringify(src)}, size = ${size}, got = 0;
        try {
          var res = await fetch(url);
          var reader = res.ok && res.body && res.body.getReader();
          while (reader) {
            var part = await reader.read();
            if (part.done) break;
            got += part.value.length;
            __boot.to((got / size) * 0.7);
          }
        } catch (e) { /* the script tag below tries once more */ }
        var s = document.createElement('script');
        s.type = 'module';
        s.crossOrigin = '';
        s.src = url;
        s.onerror = function () { __boot.fail(); };
        document.head.append(s);
      })();`;
        return html.replace('</body>', () => `  <script>\n      ${loader}\n    </script>\n  </body>`);
      },
    },
  };
}

export default defineConfig({
  // Relative paths, so the built game runs from any folder (and from a published page's own files).
  base: './',
  plugins: [loadingScreen()],
  server: {
    // Demo-recording scripts write .webm files into recordings/ while the
    // dev server they're driving is running; Vite's watcher picking up a
    // file mid-write has crashed the server with EBUSY on Windows. So have the built copies put up for publishing
    // (dist-pages/ is rewritten whole by scripts/deploy-pages.mjs) -- nothing the dev server serves.
    watch: {
      ignored: ['**/recordings/**', '**/dist/**', '**/dist-*/**'],
    },
  },
});
