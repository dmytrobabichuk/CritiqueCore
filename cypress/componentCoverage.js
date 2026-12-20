import { relative } from 'node:path';
import { createInstrumenter } from 'istanbul-lib-instrument';
import { normalizePath } from 'vite';

export default function componentCoverage() {
  const instrumenter = createInstrumenter({ parserPlugins: ['jsx'], produceSourceMap: true });

  return {
    name: 'component-coverage',
    enforce: 'pre',
    transform(source, id) {
      const file = normalizePath(relative(process.cwd(), id));
      if (!file.startsWith('src/') || !file.endsWith('.jsx') || file === 'src/main.jsx') return;

      // Add counters before Vite turns JSX into JavaScript.
      const code = instrumenter.instrumentSync(source, id);
      return { code, map: instrumenter.lastSourceMap() };
    },
  };
}
