'use client';

import React, { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled Client-Side Exception in App Router:', error);
  }, [error]);

  const [copied, setCopied] = React.useState(false);

  const handleCopyDiagnostics = async () => {
    const info = [
      '=== Worldara Error Diagnostic Report ===',
      `Time: ${new Date().toISOString()}`,
      `User Agent: ${typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown'}`,
      `Location: ${typeof window !== 'undefined' ? window.location.href : 'Unknown'}`,
      `Error Name: ${error?.name || 'Error'}`,
      `Error Message: ${error?.message || 'Unknown error'}`,
      error?.digest ? `Digest: ${error.digest}` : '',
      `Stack Trace:\n${error?.stack || 'No stack trace'}`,
      'Log Directory: %APPDATA%\\Worldara\\logs\\ (Desktop) or ./data/logs/ (Web)',
      '========================================',
    ].filter(Boolean).join('\n');

    try {
      await navigator.clipboard.writeText(info);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '32px',
        backgroundColor: '#121214',
        color: '#e4e4e7',
        fontFamily: 'system-ui, -apple-system, sans-serif',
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
            界面加载发生异常
          </h2>
        </div>

        <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 12px 0', lineHeight: 1.6 }}>
          世界格在渲染前端视图时捕获到一个客户端未处理异常。您可以尝试重置视图或刷新，或复制下方诊断信息进行排查。
        </p>

        <div style={{ fontSize: '12px', color: '#71717a', marginBottom: '14px', lineHeight: 1.5 }}>
          桌面端后台及服务日志存放于：<code style={{ color: '#a1a1aa', backgroundColor: '#27272a', padding: '2px 6px', borderRadius: '4px' }}>%APPDATA%\Worldara\logs</code>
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
            {error?.name || 'Error'}: {error?.message || '未知异常'}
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
          {error?.digest && (
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#52525b' }}>
              Digest: {error.digest}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleCopyDiagnostics}
            style={{
              padding: '8px 16px',
              fontSize: '13px',
              borderRadius: '6px',
              border: '1px solid #3f3f46',
              backgroundColor: copied ? '#1e3a1e' : '#27272a',
              color: copied ? '#4ade80' : '#f4f4f5',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
          >
            {copied ? '✓ 已复制诊断信息' : '复制诊断信息'}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '8px 16px',
              fontSize: '13px',
              borderRadius: '6px',
              border: '1px solid #3f3f46',
              backgroundColor: '#27272a',
              color: '#f4f4f5',
              cursor: 'pointer',
            }}
          >
            重新加载页面
          </button>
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
            尝试恢复
          </button>
        </div>
      </div>
    </div>
  );
}
