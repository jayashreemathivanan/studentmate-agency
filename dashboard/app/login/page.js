"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.replace("/");
    } else {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Login failed");
      setBusy(false);
    }
  }

  return (
    <div className="login card">
      <h1>StudentMate</h1>
      <div className="sub">Boss Command Center. Only the Boss can sign in.</div>
      <form onSubmit={submit}>
        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <div style={{ marginTop: 16 }}>
          <button disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        </div>
        {error && <div className="msg-bad">{error}</div>}
      </form>
    </div>
  );
}
