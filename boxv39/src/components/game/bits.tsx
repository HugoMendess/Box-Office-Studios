import { useEffect, type Dispatch, type ReactNode } from "react";
import { avatarHue, clamp, fmt } from "@/game/helpers";
import type { GameAction, GameState, Person } from "@/game/types";

export function Avatar({ p, size = 44 }: { p: Person; size?: number }) {
  const hue = avatarHue(p.nome);
  const bgA = `hsl(${hue},50%,24%)`;
  const bgB = `hsl(${(hue + 40) % 360},55%,14%)`;
  const isF = p.genero === "F";
  const skin = p.skin || "#e0ac7f";
  const hair = p.hair || "#3b2417";
  const gid = "g" + Math.abs(hue) + "_" + size;
  let hairPath = "";
  if (!p.bald) {
    if (p.hairstyle === 2)
      hairPath = `<path d="M16,46 Q14,10 50,8 Q88,12 84,46 Q78,20 50,18 Q22,20 16,46 Z" fill="${hair}"/>`;
    else if (p.hairstyle === 1)
      hairPath = `<path d="M15,44 Q13,6 50,6 Q87,6 85,44 L85,30 Q85,14 50,13 Q15,14 15,30 Z" fill="${hair}"/>`;
    else hairPath = `<path d="M16,42 Q17,12 50,11 Q83,12 84,42 L84,34 Q82,17 50,16 Q18,17 16,34 Z" fill="${hair}"/>`;
  }
  const sideLocks = isF
    ? `<path d="M14,40 Q10,72 24,92 L32,92 L32,44 Q24,40 14,40 Z" fill="${hair}"/><path d="M86,40 Q90,72 76,92 L68,92 L68,44 Q76,40 86,40 Z" fill="${hair}"/>`
    : "";
  const glasses =
    p.accessory === "oculos"
      ? `<circle cx="38" cy="57" r="9" fill="none" stroke="#20161a" stroke-width="2.5"/><circle cx="62" cy="57" r="9" fill="none" stroke="#20161a" stroke-width="2.5"/><line x1="47" y1="57" x2="53" y2="57" stroke="#20161a" stroke-width="2.5"/>`
      : "";
  const shirt = `hsl(${(hue + 190) % 360}, 22%, 18%)`;
  const svg = `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="${gid}" cx="34%" cy="26%" r="85%"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></radialGradient><linearGradient id="shirt${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${shirt}"/><stop offset="100%" stop-color="#090b12"/></linearGradient></defs>
    <circle cx="50" cy="50" r="49" fill="url(#${gid})" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
    <ellipse cx="35" cy="28" rx="20" ry="13" fill="rgba(255,255,255,.12)"/>
    <path d="M8,100 Q14,76 34,72 L50,84 L66,72 Q86,76 92,100 Z" fill="url(#shirt${gid})"/>
    <path d="M39,76 L39,91 Q50,99 61,91 L61,76" fill="${skin}"/>
    <ellipse cx="50" cy="55" rx="29" ry="34" fill="${skin}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>
    <ellipse cx="20" cy="58" rx="4" ry="8" fill="${skin}"/><ellipse cx="80" cy="58" rx="4" ry="8" fill="${skin}"/>
    ${sideLocks}
    ${hairPath}
    <path d="M31,50 Q39,46 46,50" stroke="#6a4938" stroke-width="2" fill="none" opacity=".7"/><path d="M54,50 Q61,46 69,50" stroke="#6a4938" stroke-width="2" fill="none" opacity=".7"/>
    <ellipse cx="40" cy="57" rx="3.2" ry="3.8" fill="#241a12"/><ellipse cx="60" cy="57" rx="3.2" ry="3.8" fill="#241a12"/>
    <circle cx="41" cy="56" r=".9" fill="#fff"/><circle cx="61" cy="56" r=".9" fill="#fff"/>
    <path d="M50,57 Q45,67 50,70 Q55,67 50,57" fill="#9b684d" opacity=".62"/>
    <ellipse cx="42" cy="65" rx="7" ry="3" fill="rgba(235,120,120,.12)"/><ellipse cx="58" cy="65" rx="7" ry="3" fill="rgba(235,120,120,.12)"/>
    <path d="M40,75 Q50,81 60,75" stroke="#633f30" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${glasses}
  </svg>`;
  return (
    <div
      className="avatar"
      style={{ width: size, height: size, overflow: "hidden", background: "none" }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function Stat({ v, l }: { v: string; l: string }) {
  return (
    <div className="stat">
      <b>{v}</b>
      {l}
    </div>
  );
}

export function Opt({
  sel,
  locked,
  onClick,
  children,
}: {
  sel?: boolean;
  locked?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={"opt" + (sel ? " sel" : "") + (locked ? " locked" : "")} onClick={locked ? undefined : onClick}>
      {children}
    </div>
  );
}

export function Bar({ label, pct, cls }: { label: string; pct: number; cls?: string }) {
  return (
    <div className={cls || "barrow"}>
      <span>{label}</span>
      <div className={cls === "affinrow" ? "affinbg" : "barbg"}>
        <div className={cls === "affinrow" ? "affinfg" : "barfg"} style={{ width: clamp(pct, 0, 100) + "%" }} />
      </div>
    </div>
  );
}

export function WeekBars({ weeks }: { weeks: number[] }) {
  const arr = weeks.slice(0, 7);
  const max = Math.max(...arr, 1);
  return (
    <div className="week">
      {arr.map((w, i) => (
        <div key={i} style={{ height: Math.max(4, (w / max) * 100) + "%" }}>
          <span>S{i + 1}</span>
        </div>
      ))}
    </div>
  );
}

export function Toasts({ toast, dispatch }: { toast: GameState["toast"]; dispatch: Dispatch<GameAction> }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch({ type: "CLEAR_TOAST" }), 3600);
    return () => clearTimeout(t);
  }, [toast, dispatch]);
  if (!toast) return null;
  return (
    <div className="toastwrap">
      <div className={"toast" + (toast.kind === "ok" ? " ok" : "")} key={toast.key}>
        {toast.msg}
      </div>
    </div>
  );
}

export function ConfirmModal({
  confirm,
  dispatch,
}: {
  confirm: GameState["confirm"];
  dispatch: Dispatch<GameAction>;
}) {
  if (!confirm) return null;
  return (
    <div
      className="modalwrap"
      onClick={(e) => {
        if ((e.target as HTMLElement).classList.contains("modalwrap")) dispatch({ type: "CANCEL_CONFIRM" });
      }}
    >
      <div className="modalcard" style={{ maxWidth: 380, textAlign: "center" }}>
        <p>{confirm.msg}</p>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className="ghost" style={{ flex: 1 }} onClick={() => dispatch({ type: "CANCEL_CONFIRM" })}>
            Cancelar
          </button>
          <button className="launch" style={{ flex: 1, margin: 0 }} onClick={() => dispatch({ type: "DO_CONFIRM" })}>
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}

export function AchievementsBox({ achievements }: { achievements: GameState["achievements"] }) {
  if (!achievements.length) return null;
  return (
    <div className="card">
      <h3>🏅 Conquistas</h3>
      <div className="ach">
        {achievements.map((a) => (
          <span key={a.id}>{a.txt}</span>
        ))}
      </div>
    </div>
  );
}

export function HistoryTable({ history }: { history: GameState["history"] }) {
  if (!history.length) return null;
  const rows = history.slice().reverse().slice(0, 12);
  return (
    <div className="card">
      <h3>📊 Histórico de Filmes</h3>
      <div className="scroll">
        <table>
          <tbody>
            <tr>
              <th>Filme</th>
              <th>Gênero</th>
              <th>Receita Total</th>
              <th>Lucro</th>
              <th>Status</th>
            </tr>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.titulo}
                  {r.won ? " 🏆" : ""}
                </td>
                <td>{r.genre}</td>
                <td>{fmt(r.lifetimeGross)}</td>
                <td className={"profit " + (r.profit >= 0 ? "pos" : "neg")}>{fmt(r.profit)}</td>
                <td>
                  <span className={"tag " + r.status}>
                    {r.status === "hit" ? "SUCESSO" : r.status === "flop" ? "FRACASSO" : "MEDIANO"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MenuShell({ children }: { children: ReactNode }) {
  return (
    <div className="wrap menu-wrap">
      <div className="menu-logo">
        <div className="menu-logo-icon">🎬</div>
        <h1 className="menu-title">Box Office Studios</h1>
        <div className="menu-subtitle">Construa o próximo grande império de Hollywood</div>
      </div>
      {children}
    </div>
  );
}
