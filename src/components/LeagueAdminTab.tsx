"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

type UserOption = { id: string; username: string };
type AchievementOption = { code: string; name: string; description: string; xp_reward: number };

export default function LeagueAdminTab() {
  const sb = supabase();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [achievements, setAchievements] = useState<AchievementOption[]>([]);
  const [selectedAchievement, setSelectedAchievement] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);

  async function searchUsers() {
    setMessage("");
    setBusy(true);
    const term = query.trim().replace(/[%,()*\\\\]/g, "");
    if (!term) {
      setMessage("Aramak için kullanıcı adı yaz.");
      setBusy(false);
      return;
    }
    const { data, error } = await sb
      .from("profiles")
      .select("id,username")
      .ilike("username", `%${term}%`)
      .order("username")
      .limit(20);
    if (error) setMessage("Kullanıcılar yüklenemedi: " + error.message);
    else {
      setUsers((data as UserOption[]) ?? []);
      setSelectedUser("");
      setSearched(true);
    }
    setBusy(false);
  }

  async function loadAchievements() {
    const { data, error } = await sb
      .from("achievements")
      .select("code,name,description,xp_reward")
      .eq("is_active", true)
      .order("name");
    if (error) setMessage("Başarımlar yüklenemedi: " + error.message);
    else {
      setAchievements((data as AchievementOption[]) ?? []);
      setSelectedAchievement((data?.[0] as AchievementOption | undefined)?.code ?? "");
    }
  }

  async function award() {
    if (!selectedUser || !selectedAchievement) {
      setMessage("Önce kullanıcı ve başarım seç.");
      return;
    }
    const confirmed = window.confirm("Seçilen kullanıcıya bu başarım verilsin mi? Bu işlem geri alınamaz.");
    if (!confirmed) return;
    setBusy(true);
    setMessage("");
    const { data, error } = await sb.rpc("admin_award_achievement", {
      p_user_id: selectedUser,
      p_code: selectedAchievement,
    });
    if (error) setMessage("Başarım verilemedi: " + error.message);
    else setMessage(data ? "Başarım başarıyla verildi." : "Bu kullanıcı bu başarıma zaten sahip.");
    setBusy(false);
  }

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-card p-4">
      <div>
        <h2 className="text-lg font-bold">Topluluk Ligi · Başarım yönetimi</h2>
        <p className="mt-1 text-sm opacity-60">Bir kullanıcıya özel başarım ver. Yetki kontrolü veritabanında da yapılır.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") void searchUsers(); }}
          placeholder="Kullanıcı adı ara"
          className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
        />
        <button disabled={busy} onClick={() => void searchUsers()} className="rounded-xl bg-accent px-4 py-2 font-semibold text-on disabled:opacity-50">
          {busy ? "Aranıyor…" : "Kullanıcı bul"}
        </button>
      </div>
      {searched && (
        <select value={selectedUser} onChange={(event) => setSelectedUser(event.target.value)} className="w-full rounded-xl border border-line bg-bg px-3 py-2">
          <option value="">Kullanıcı seç</option>
          {users.map((user) => <option key={user.id} value={user.id}>@{user.username}</option>)}
        </select>
      )}
      {searched && users.length === 0 && <p className="text-sm opacity-60">Eşleşen kullanıcı bulunamadı.</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={selectedAchievement}
          onFocus={() => { if (!achievements.length) void loadAchievements(); }}
          onChange={(event) => setSelectedAchievement(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2"
        >
          <option value="">Başarım seç</option>
          {achievements.map((item) => <option key={item.code} value={item.code}>{item.name} (+{item.xp_reward} XP)</option>)}
        </select>
        <button disabled={busy || !selectedUser || !selectedAchievement} onClick={() => void award()} className="rounded-xl border border-accent px-4 py-2 font-semibold text-accent disabled:opacity-40">
          Başarım ver
        </button>
      </div>
      {selectedAchievement && (
        <p className="text-sm opacity-60">{achievements.find((item) => item.code === selectedAchievement)?.description}</p>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
    </section>
  );
}
