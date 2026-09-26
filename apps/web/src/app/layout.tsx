import type { ReactNode } from 'react';
import './globals.css';
import { I18nProvider } from '../lib/i18n';

export const metadata = {
  title: 'Worldara 世界格 · 世界设定创作与管理',
  description: '把人物、地点、关系与历史安放进同一个世界。',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" data-theme="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Desktop startup may choose a free API port after the WebView starts.
                // Hold early API calls until Rust publishes that port, then rewrite the
                // default loopback URL so the first request cannot hit another service.
                if (location.protocol === 'tauri:' || location.hostname === 'tauri.localhost') {
                  var nativeFetch = window.fetch.bind(window);
                  window.fetch = function(input, init) {
                    var rawUrl = typeof input === 'string' ? input : input.url;
                    var target;
                    try { target = new URL(rawUrl, location.href); } catch (_) { return nativeFetch(input, init); }
                    if (target.hostname !== '127.0.0.1' || target.port !== '4000') return nativeFetch(input, init);
                    var port = window.__WORLDARA_PORT__;
                    if (port) {
                      target.port = String(port);
                      return nativeFetch(target.toString(), init);
                    }
                    return new Promise(function(resolve, reject) {
                      var startedAt = Date.now();
                    var timer = setInterval(function() {
                        var readyPort = window.__WORLDARA_PORT__;
                        if (readyPort) {
                          clearInterval(timer);
                          target.port = String(readyPort);
                          nativeFetch(target.toString(), init).then(resolve, reject);
                        } else if (window.__WORLDARA_STARTUP_ERROR__) {
                          clearInterval(timer);
                          reject(new Error('本地服务未能启动，请查看数据目录中的 desktop-server.log'));
                        } else if (Date.now() - startedAt > 15000) {
                          clearInterval(timer);
                          reject(new Error('本地服务未能启动，请查看数据目录中的 desktop-server.log'));
                        }
                      }, 50);
                    });
                  };
                }
                try {
                  var saved = localStorage.getItem('worldara_theme');
                  if (saved === 'dark') {
                    document.documentElement.setAttribute('data-theme', 'dark');
                  } else {
                    document.documentElement.setAttribute('data-theme', 'light');
                  }
                } catch (e) {
                  document.documentElement.setAttribute('data-theme', 'light');
                }

                // 全局未捕获异常浮层兜底，确保有据可查
                window.addEventListener('error', function(e) {
                  console.error('Window Uncaught Error:', e.error || e.message);
                });
                window.addEventListener('unhandledrejection', function(e) {
                  console.error('Unhandled Promise Rejection:', e.reason);
                });
              })();
            `,
          }}
        />
      </head>
      <body>
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
