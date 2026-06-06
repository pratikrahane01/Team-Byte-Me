/**
 * Downloads a BuildiX project as a ZIP archive containing
 * a ready-to-run Vite + React scaffold with the generated App.jsx.
 */

async function getJSZip() {
  try {
    const JSZip = (await import('jszip')).default;
    return JSZip;
  } catch {
    return null;
  }
}

const VITE_CONFIG = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
`;

const INDEX_HTML = (appName) => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${appName}</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

const MAIN_JSX = `import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
`;

const PACKAGE_JSON = (appName) => JSON.stringify({
  name: appName.toLowerCase().replace(/\s+/g, '-'),
  version: '0.1.0',
  private: true,
  scripts: {
    dev: 'vite',
    build: 'vite build',
    preview: 'vite preview',
  },
  dependencies: {
    react: '^18.2.0',
    'react-dom': '^18.2.0',
    'lucide-react': '^0.378.0',
  },
  devDependencies: {
    '@vitejs/plugin-react': '^4.2.1',
    vite: '^5.2.0',
  },
}, null, 2);

const README = (appName) => `# ${appName}

Generated with BuildiX — https://buildix.dev

## Getting Started

\`\`\`bash
npm install
npm run dev
\`\`\`

Open [http://localhost:5173](http://localhost:5173) to view the app.
`;

/**
 * @param {object} project - The project object from AppContext (currentApp)
 */
export async function downloadProjectAsZip(project) {
  const appName = project?.appName || 'BuildiX App';
  const appJsx = project?.components?.['App.jsx'] || '// No code generated';

  const JSZip = await getJSZip();

  if (JSZip) {
    const zip = new JSZip();
    zip.file('package.json', PACKAGE_JSON(appName));
    zip.file('vite.config.js', VITE_CONFIG);
    zip.file('index.html', INDEX_HTML(appName));
    zip.file('src/main.jsx', MAIN_JSX);
    zip.file('src/App.jsx', appJsx);
    zip.file('README.md', README(appName));

    const blob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(blob, `${appName.replace(/\s+/g, '-')}.zip`);
  } else {
    // Fallback: download just the App.jsx source
    const blob = new Blob([appJsx], { type: 'text/plain' });
    triggerDownload(blob, 'App.jsx');
  }
}

/**
 * Downloads the raw App.jsx source file directly.
 */
export function downloadAppJsx(project) {
  const appName = project?.appName || 'BuildiX App';
  const appJsx = project?.components?.['App.jsx'] || '// No code generated';
  const blob = new Blob([appJsx], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${appName.replace(/\s+/g, '-')}-App.jsx`);
}

/**
 * Downloads the full project as a JSON file (for re-import).
 */
export function downloadProjectJson(project) {
  const appName = project?.appName || 'BuildiX App';
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${appName.replace(/\s+/g, '-')}.json`);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
