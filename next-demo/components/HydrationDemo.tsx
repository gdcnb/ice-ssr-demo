'use client';

/**
 * Hydration mismatch 演示（可交互）
 *
 * 故意版：在渲染期用 Math.random() / Date.now() 生成内容。
 *        服务端预渲染出 A，浏览器 hydration 时算出 B，React 对比文本不一致 → Console 报错。
 * 修复版：初始渲染固定占位符，useEffect 挂载后再写入随机值。
 *        服务端和客户端首次渲染一致，hydration 完成后再更新，不会 mismatch。
 *
 * 注意：Client Component 也会被 SSR 预渲染，所以「'use client' 本身就安全」是误区。
 */

import { useEffect, useState } from 'react';

export default function HydrationDemo() {
  const [fixed, setFixed] = useState(false);
  // 修复版：首次渲染固定值，挂载后才取客户端环境数据
  const [mountedValue, setMountedValue] = useState('（挂载后显示）');

  useEffect(() => {
    // useEffect 只在浏览器执行，这里读 Date.now / Math.random 不影响服务端 HTML
    setMountedValue(`第 ${Math.floor(Math.random() * 1000)} 号访客 · ${new Date().toLocaleTimeString()}`);
  }, []);

  // ❌ 每次渲染都变：服务端 HTML 与客户端首次渲染必然不同
  const brokenValue = `第 ${Math.floor(Math.random() * 1000)} 号访客 · ${Date.now()}`;

  return (
    <section className="hydration-demo">
      <div className="demo-head">
        <h3>④ Hydration mismatch 演示</h3>
        <button type="button" onClick={() => setFixed(v => !v)}>
          {fixed ? '切换到「故意制造 mismatch」版' : '点击这里切换到「修复版」'}
        </button>
      </div>

      <div className={`demo-box ${fixed ? 'fixed' : 'broken'}`}>
        {fixed ? (
          <>
            <strong>修复版：useEffect + useState，首次渲染一致</strong>
            <p>{mountedValue}</p>
          </>
        ) : (
          <>
            <strong style={{ color: '#cf1322' }}>⚠️ 这是故意制造的 mismatch 演示</strong>
            <p>{brokenValue}</p>
            <p className="hint">
              打开 DevTools Console 能看到 hydration 报错（Text content does not match server-rendered HTML）。
              服务端 HTML 和浏览器首次渲染各算了一次随机数 / 时间戳。
            </p>
          </>
        )}
      </div>
    </section>
  );
}
