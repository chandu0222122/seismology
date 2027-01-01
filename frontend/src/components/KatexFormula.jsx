import React, { useMemo } from 'react';
import katex from 'katex';

export default function KatexFormula({ tex, displayMode = true, className = '' }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex, displayMode]);

  return (
    <div
      className={`w-full max-w-full overflow-x-auto py-1 text-sm sm:text-base [&_.katex-display]:my-1.5 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
