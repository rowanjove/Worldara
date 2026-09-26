'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="zh-CN">
      <body
        style={{
          margin: 0,
          padding: '32px',
          backgroundColor: '#121214',
          color: '#e4e4e7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            maxWidth: '720px',
            width: '100%',
            backgroundColor: '#18181b',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <span style={{ fontSize: '24px' }}>⚠️</span>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#f87171' }}>
              根布局全局异常
            </h2>
          </div>

          <div
            style={{
              backgroundColor: '#09090b',
              border: '1px solid #27272a',
              borderRadius: '8px',
              padding: '14px',
              marginBottom: '20px',
              maxHeight: '300px',
              overflowY: 'auto',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#f87171', marginBottom: '8px', wordBreak: 'break-all' }}>
              {error?.name || 'Error'}: {error?.message || '全局未捕获异常'}
            </div>
            {error?.stack && (
              <pre
                style={{
                  margin: 0,
                  fontSize: '11px',
                  color: '#71717a',
                  fontFamily: 'Consolas, monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  lineHeight: 1.5,
                }}
              >
                {error.stack}
              </pre>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#7c3aed',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              重试加载
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
