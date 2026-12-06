import { GlassMenu, GlassMenuTrigger, GlassMenuContent, GlassMenuItem } from './liquid-glass/glass-menu';
import { GlassPopover, GlassPopoverTrigger, GlassPopoverContent, GlassPopoverTitle } from './liquid-glass/glass-popover';
import { useEffect, useState } from "react";
import { readTransportState, setTransportMode } from "../lib/apiTransport.mjs";
export default function TransportSettings() {
  const [state, setState] = useState(readTransportState);
  useEffect(() => {
    const update = () => setState(readTransportState());
    window.addEventListener("xerox-transport-changed", update);
    return () => window.removeEventListener("xerox-transport-changed", update);
  }, []);
  return (
    <section className="transport-settings">
      <h2>APIの接続方法</h2>
      <GlassMenu><GlassMenuTrigger aria-label="APIの接続方法を選択">{{auto:'自動', direct:'直接接続', proxy:'サーバー経由'}[state.mode]}</GlassMenuTrigger>
        <GlassMenuContent>{Object.entries({auto:'自動',direct:'直接接続',proxy:'サーバー経由'}).map(([mode,label])=>
          <GlassMenuItem key={mode} onSelect={()=>setTransportMode(mode)}>{state.mode===mode?'✓ ':''}{label}</GlassMenuItem>)}</GlassMenuContent>
      </GlassMenu>
      <GlassPopover><GlassPopoverTrigger>接続方法について</GlassPopoverTrigger>
      <GlassPopoverContent><GlassPopoverTitle>現在の接続方法</GlassPopoverTitle>
      <p>
        {state.mode === "auto" && state.automatic
          ? "直接接続に失敗したため、サーバー経由に切り替えています。10分後に再判定します。"
          : state.mode === "auto"
            ? "直接接続を試し、失敗したらサーバー経由に切り替えます。"
            : state.mode === "direct"
              ? "API側のCORS・認証設定によっては接続できません。"
              : "サイトのサーバー経由でAPIに接続します。"}{" "}
        ログインと履歴保存は認証維持のためサーバー経由です。
      </p></GlassPopoverContent></GlassPopover>
    </section>
  );
}
