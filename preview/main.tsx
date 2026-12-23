import { StrictMode, useLayoutEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/noto-sans-sc";
import "./styles.css";

type Scheme = "system" | "light" | "dark";

const schemes: { value: Scheme; label: string }[] = [
  { value: "system", label: "跟随系统" },
  { value: "light", label: "浅色" },
  { value: "dark", label: "深色" },
];

function App() {
  const [scheme, setScheme] = useState<Scheme>("system");
  useLayoutEffect(() => {
    const { classList } = document.documentElement;
    classList.toggle("light", scheme === "light");
    classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  return (
    <div className="min-h-screen bg-background text-copy-14 text-ink">
      <main className="mx-auto flex max-w-5xl flex-col gap-12 px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-label-12 text-muted">@luminyra/theme</p>
            <h1 className="text-heading-32">主题规范</h1>
          </div>
          <div role="radiogroup" aria-label="配色" className="material-base flex gap-1 p-1">
            {schemes.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={scheme === value}
                className="rounded-sm px-3 py-1 text-label-14 text-muted transition-colors outline-focus hover:bg-neutral-200 focus-visible:outline-2 aria-checked:bg-accent aria-checked:text-on-accent"
                onClick={() => setScheme(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">中性色</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-10">
            <Swatch step="100" role="默认底" className="bg-neutral-100" />
            <Swatch step="200" role="悬停底" className="bg-neutral-200" />
            <Swatch step="300" role="按下底" className="bg-neutral-300" />
            <Swatch step="400" role="默认边框" className="bg-neutral-400" />
            <Swatch step="500" role="悬停边框" className="bg-neutral-500" />
            <Swatch step="600" role="按下边框" className="bg-neutral-600" />
            <Swatch step="700" role="实心填充" className="bg-neutral-700" />
            <Swatch step="800" role="悬停实心" className="bg-neutral-800" />
            <Swatch step="900" role="次要文字" className="bg-neutral-900" />
            <Swatch step="1000" role="主要文字" className="bg-neutral-1000" />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">强调色</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-10">
            <Swatch step="100" role="默认底" className="bg-accent-100" />
            <Swatch step="200" role="悬停底" className="bg-accent-200" />
            <Swatch step="300" role="按下底" className="bg-accent-300" />
            <Swatch step="400" role="默认边框" className="bg-accent-400" />
            <Swatch step="500" role="悬停边框" className="bg-accent-500" />
            <Swatch step="600" role="按下边框" className="bg-accent-600" />
            <Swatch step="700" role="实心填充" className="bg-accent-700" />
            <Swatch step="800" role="悬停实心" className="bg-accent-800" />
            <Swatch step="900" role="次要文字" className="bg-accent-900" />
            <Swatch step="1000" role="主要文字" className="bg-accent-1000" />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">语义名</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Swatch step="background" role="页面底" className="bg-background" />
            <Swatch step="surface" role="抬起的底" className="bg-surface" />
            <Swatch step="sunk" role="凹下去的底" className="bg-sunk" />
            <Swatch step="ink" role="正文" className="bg-ink" />
            <Swatch step="muted" role="次要文字" className="bg-muted" />
            <Swatch step="line" role="边框" className="bg-line" />
            <Swatch step="accent" role="强调色" className="bg-accent" />
            <Swatch step="accent-hover" role="强调色悬停" className="bg-accent-hover" />
            <Swatch step="accent-ink" role="强调色文字" className="bg-accent-ink" />
            <Swatch step="on-accent" role="强调色上的字" className="bg-on-accent" />
            <Swatch step="focus" role="焦点环" className="bg-focus" />
            <Swatch step="danger" role="错误" className="bg-danger" />
            <Swatch step="success" role="成功" className="bg-success" />
            <Swatch step="warning" role="警告" className="bg-warning" />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">文字</h2>
          <div className="flex flex-col gap-3">
            <p className="text-heading-32">标题 32 订单已经发出</p>
            <p className="text-heading-24">标题 24 订单已经发出</p>
            <p className="text-heading-20">标题 20 订单已经发出</p>
            <p className="text-label-16">标签 16 查看物流</p>
            <p className="text-label-14">标签 14 查看物流</p>
            <p className="text-label-12 text-muted">标签 12 查看物流</p>
            <p className="text-copy-16">正文 16 包裹离开仓库，预计明天送达。</p>
            <p className="text-copy-14">正文 14 包裹离开仓库，预计明天送达。</p>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">材质</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <article className="material-base p-5">
              <h3 className="text-label-14">base</h3>
              <p className="text-copy-14 text-muted">平放。只有一圈细边。</p>
            </article>
            <article className="material-small p-5">
              <h3 className="text-label-14">small</h3>
              <p className="text-copy-14 text-muted">稍微抬起。</p>
            </article>
            <article className="material-medium p-5">
              <h3 className="text-label-14">medium</h3>
              <p className="text-copy-14 text-muted">再抬高一点，圆角 12px。</p>
            </article>
          </div>
          <div className="grid gap-8 md:grid-cols-2">
            <article className="material-menu p-5">
              <h3 className="text-label-14">menu</h3>
              <p className="text-copy-14 text-muted">菜单。浮在页面上。</p>
            </article>
            <article className="material-modal p-5">
              <h3 className="text-label-14">modal</h3>
              <p className="text-copy-14 text-muted">对话框。抬得更高。</p>
            </article>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">这样用</h2>
          <article className="material-small flex max-w-md flex-col gap-3 p-5">
            <h3 className="text-heading-20">订单</h3>
            <p className="text-copy-14 text-muted">昨天 18:40 已发货</p>
            <div className="rounded-md bg-sunk px-3 py-2 text-label-14">顺丰 SF1234567890</div>
            <p className="text-label-14 text-danger">地址缺少门牌号</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-md bg-accent px-3 py-1.5 text-label-14 text-on-accent transition-colors outline-focus hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                查看物流
              </button>
              <button
                type="button"
                className="rounded-md bg-danger px-3 py-1.5 text-label-14 text-on-danger outline-focus focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                取消订单
              </button>
            </div>
            <a href="#" className="w-fit text-label-14 text-accent-ink underline underline-offset-4">
              联系客服
            </a>
          </article>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">局部配色</h2>
          <p className="text-copy-14 text-muted">
            <code className="font-mono">.dark</code>、<code className="font-mono">.light</code> 或{" "}
            <code className="font-mono">data-theme</code>{" "}
            可以加在任何元素上，这块区域里的颜色、材质和 <code className="font-mono">dark:</code>{" "}
            变体跟着切换。可以互相嵌套，离得最近的那层说了算。
          </p>
          <Scope scope={{ className: "dark" }} title=".dark">
            <Scope scope={{ className: "light" }} title=".light 套在 .dark 里">
              <Scope scope={{ "data-theme": "dark" }} title='data-theme="dark" 再套一层' />
            </Scope>
          </Scope>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-20">控制台</h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <Console className="light" title="浅色" />
            <Console className="dark" title="深色" />
          </div>
        </section>
      </main>
    </div>
  );
}

function Console({ className, title }: { className: string; title: string }) {
  return (
    <div className={`${className} grid grid-cols-[7rem_1fr] overflow-hidden rounded-lg border border-(--lm-sheet-line) bg-sheet text-(--lm-sheet-ink)`}>
      <div className="flex flex-col gap-1 border-r border-(--lm-sheet-line) bg-bar p-3 text-label-14 text-on-bar-muted">
        <p className="px-2 pb-2 text-on-bar">{title}</p>
        <p className="rounded-md bg-brand-wash px-2 py-1.5 text-brand-ink">选中</p>
        <p className="px-2 py-1.5">其他</p>
      </div>
      <div className="flex flex-col gap-4 p-6">
        <h3 className="text-title">标题</h3>
        <div className="grid grid-cols-2 gap-3">
          {["tint-1", "tint-2", "tint-3", "tint-4", "tint-5", "tint-6", "tint-7", "tint-8"].map((tint, i) => (
            <div key={tint} className="flex items-center gap-3 rounded-lg border border-(--lm-sheet-line) bg-(--lm-sheet-raised) p-2">
              <span className={`${tint} grid size-9 place-items-center rounded-md font-semibold`}>{i + 1}</span>
              <span className="text-label-14">{tint}</span>
            </div>
          ))}
        </div>
        <p className="flex flex-wrap gap-2">
          <span className="pill pill-ok">正常</span>
          <span className="pill pill-warn">未验证</span>
          <span className="pill pill-bad">已停用</span>
          <span className="pill pill-off">已吊销</span>
          <span className="pill pill-info">提示</span>
        </p>
      </div>
    </div>
  );
}

type ScopeProps = {
  scope: { className?: string; "data-theme"?: "light" | "dark" };
  title: string;
  children?: ReactNode;
};

function Scope({ scope: { className = "", ...attributes }, title, children }: ScopeProps) {
  return (
    <div {...attributes} className={`${className} flex flex-col gap-4 rounded-lg bg-background p-6 text-ink`}>
      <p className="flex justify-between font-mono text-label-12 text-muted">
        <span>{title}</span>
        <span>
          dark: <span className="dark:hidden">否</span>
          <span className="hidden dark:inline">是</span>
        </span>
      </p>
      <div className="grid gap-6 md:grid-cols-3">
        <article className="material-small p-5">
          <h3 className="text-label-14">small</h3>
          <p className="text-copy-14 text-muted">边和底跟着这块区域。</p>
        </article>
        <article className="material-medium p-5">
          <h3 className="text-label-14">medium</h3>
          <div className="mt-2 rounded-md bg-sunk px-3 py-2 text-label-14">sunk</div>
        </article>
        <article className="material-menu p-5">
          <h3 className="text-label-14">menu</h3>
          <p className="text-label-14 text-accent-ink">强调色文字</p>
          <p className="text-label-14 text-danger">错误</p>
        </article>
      </div>
      {children}
    </div>
  );
}

function Swatch({ step, role, className }: { step: string; role: string; className: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className={`h-14 rounded-md border border-line ${className}`} />
      <figcaption className="text-label-12">
        <span className="text-ink">{step}</span>
        <span className="text-muted"> {role}</span>
      </figcaption>
    </figure>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
