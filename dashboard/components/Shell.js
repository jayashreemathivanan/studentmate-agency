"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  ["/", "Employees"],
  ["/assign", "Assign task"],
  ["/board", "Task board"],
  ["/reports", "Reports"],
  ["/chat", "Chat"],
];

export default function Shell({ children }) {
  const [ready, setReady] = useState(false);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/me").then((r) => {
      if (r.status === 401) router.replace("/login");
      else setReady(true);
    });
  }, [router]);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.replace("/login");
  }

  if (!ready) return <div className="center muted">Loading...</div>;
  return (
    <div>
      <header className="top">
        <div className="brand">StudentMate <span>Boss Command Center</span></div>
        <nav>
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className={path === href ? "active" : ""}>{label}</Link>
          ))}
        </nav>
        <button className="ghost" onClick={logout}>Log out</button>
      </header>
      <main className="wrap">{children}</main>
    </div>
  );
}
