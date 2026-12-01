import React, { useMemo, useRef, useState } from 'react';
import { explain } from '@whyred/core';
import type { Verdict } from '@whyred/core';

const SAMPLE = `##[group] Run npm test

 FAIL  src/math.test.ts
 ✕ adds two numbers (12ms)
    expect(1 + 1).toBe(3)

  Test failed: src/math.test.ts:4:10
##[error] Process completed with exit code 1.`;

const CLASS_COLORS: Record<string, string> = {
  compile: '#f97316',
  'unit-test': '#ef4444',
  dependency: '#a855f7',
  infra: '#0ea5e9',
  timeout: '#eab308',
  unknown: '#6b7280',
};

function confidenceLabel(c: number): string {
  if (c >= 0.85) return 'high';
  if (c >= 0.5) return 'medium';
  return 'low';
}

export default function App() {
  const [log, setLog] = useState('');
  const [source, setSource] = useState<string>('pasted');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const verdict: Verdict | null = useMemo(() => {
    if (!log.trim()) return null;
    try {
      return explain({ content: log, source });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    }
  }, [log, source]);

  const onFile = async (f: File) => {
    const text = await f.text();
    setLog(text);
    setSource(f.name);
    setError(null);
  };

  const excerpt = useMemo(() => {
    const lines = log.split(/\r?\n/).filter((l) => l.trim());
    return lines.slice(-40).join('\n');
  }, [log]);

  const copyRepro = () => {
    if (verdict?.repro?.command) navigator.clipboard?.writeText(verdict.repro.command).catch(() => {});
  };

  return (
    <div className="app">
      <header>
        <h1>WhyRed</h1>
        <p className="tagline">Local-first CI failure explainer — paste a log, get the why-red verdict and the next repro command.</p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>Log input</h2>
          <div className="actions">
            <button onClick={() => { setLog(SAMPLE); setSource('sample'); }}>Load sample</button>
            <button onClick={() => fileRef.current?.click()}>Upload file…</button>
            <button onClick={() => { setLog(''); setSource('pasted'); setError(null); }}>Clear</button>
            <input ref={fileRef} type="file" accept=".log,.txt,.out,.json,.yml,.yaml,.md" hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
          </div>
        </div>
        <textarea
          className="log-input"
          placeholder="Paste CI log here…"
          value={log}
          onChange={(e) => { setLog(e.target.value); setSource('pasted'); setError(null); }}
          spellCheck={false}
        />
        {error && <div className="error">{error}</div>}
      </section>

      {verdict && (
        <section className="panel verdict-panel">
          <div className="verdict-head">
            <span className="badge" style={{ background: CLASS_COLORS[verdict.class] ?? '#6b7280' }}>
              {verdict.class}
            </span>
            <span className="confidence">{confidenceLabel(verdict.confidence)} confidence · {(verdict.confidence * 100).toFixed(0)}%</span>
          </div>
          <p className="summary">{verdict.summary}</p>

          <dl className="meta">
            {verdict.failingStep && <><dt>Step</dt><dd>{verdict.failingStep}</dd></>}
            {verdict.failingFile && <><dt>File</dt><dd><code>{verdict.failingFile}</code></dd></>}
            {verdict.failingTest && <><dt>Test</dt><dd>{verdict.failingTest}</dd></>}
            <dt>Source</dt><dd>{source}</dd>
          </dl>

          {verdict.repro && (
            <div className="repro">
              <div className="repro-label">Next repro</div>
              <div className="repro-row">
                <code>{verdict.repro.command}</code>
                <button onClick={copyRepro}>Copy</button>
              </div>
              {verdict.repro.rationale && <div className="rationale">{verdict.repro.rationale}</div>}
            </div>
          )}
        </section>
      )}

      {log.trim() && (
        <section className="panel">
          <h2>Raw excerpt</h2>
          <pre className="excerpt">{excerpt}</pre>
        </section>
      )}
    </div>
  );
}
