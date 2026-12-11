/**
 * Hydration mismatch 演示（可交互）
 *
 * 故意版：渲染期用 Math.random() / Date.now()，服务端预渲染出 A、浏览器 hydrate 时算出 B。
 * 修复版：首次渲染固定占位符，useEffect 挂载后再写客户端值。
 *
 * Pages Router 与 App Router 的差异：Pages Router 所有页面组件都会 hydrate，
 * 所以「没有 'use client'」并不意味着安全 —— 反而每个组件都要避免非确定性渲染。
 */
import { useEffect, useState } from 'react';

export default function HydrationDemo() {
  const [fixed, setFixed] = useState(false);
  const [mountedValue, setMountedValue] = useState('（挂载后显示）');

  useEffect(() => {
    setMountedValue(`第 ${Math.floor(Math.random() * 1000)} 号访客 · ${new Date().toLocaleTimeString()}`);
  }, []);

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
            <strong style={{ color: '#cf1322' }}>这是故意制造的 mismatch 演示</strong>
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
