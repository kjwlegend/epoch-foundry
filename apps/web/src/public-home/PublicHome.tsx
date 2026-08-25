import { ProductShell } from "../product-shell";

export function PublicHome() {
  return <ProductShell />;
}

export function PublicNotFound() {
  return (
    <main
      class="public-route-not-found"
      data-public-route="not-found"
      aria-labelledby="public-route-not-found-title"
    >
      <p class="public-route-not-found__eyebrow">EPOCH FOUNDRY / 纪元工厂</p>
      <h1 id="public-route-not-found-title">页面不存在</h1>
      <p>这个公开入口没有对应页面。返回首页，或进入游戏。</p>
      <div class="public-route-not-found__actions">
        <a href="/">返回首页</a>
        <a href="/play?intent=continue">试玩 Demo</a>
      </div>
    </main>
  );
}
