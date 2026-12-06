import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AppPage, WalletUser } from "@/types/wallet";
import { initials, pageTitle } from "@/lib/format";
import { Icon } from "@/components/Icon";

type Props = {
  user: WalletUser;
  page: AppPage;
  transactionCount: number;
  isDemo: boolean;
  onNavigate: (page: AppPage) => void;
  onSignOut: () => void;
  onSwitchRole: () => void;
  children: ReactNode;
};

export function AppShell({
  user,
  page,
  transactionCount,
  isDemo,
  onNavigate,
  onSignOut,
  onSwitchRole,
  children,
}: Props) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountControlRef = useRef<HTMLDivElement>(null);
  const isAdmin = user.role.toUpperCase() === "ADMIN";
  const today = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());
  const items: {
    page: AppPage;
    label: string;
    icon: "grid" | "receipt" | "users";
    count?: number;
  }[] = [
    { page: "overview", label: "Ringkasan", icon: "grid" },
    {
      page: "activity",
      label: "Aktivitas",
      icon: "receipt",
      count: transactionCount,
    },
    ...(isAdmin
      ? [{ page: "users" as const, label: "Pengguna", icon: "users" as const }]
      : []),
  ];

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !accountControlRef.current?.contains(event.target)
      )
        setAccountMenuOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountMenuOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  function navigate(nextPage: AppPage) {
    onNavigate(nextPage);
    setAccountMenuOpen(false);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand-lockup"
          href="#overview"
          onClick={(event) => {
            event.preventDefault();
            navigate("overview");
          }}
          aria-label="BiPay, ke ringkasan"
        >
          <span className="brand-mark">
            <img
              src="/ic-kampus-pay.png"
              alt=""
              className="size-7 object-contain"
            />
          </span>
          <span className="brand-name">BiPay</span>
        </a>

        <nav className="sidebar-nav-wrap" aria-label="Navigasi utama">
          <Navigation items={items} page={page} onNavigate={navigate} />
        </nav>

        <div className="sidebar-bottom">
          {isDemo && (
            <button
              type="button"
              className="sidebar-role-pill"
              onClick={onSwitchRole}
              title="Ganti peran pratinjau demo"
            >
              <span className="demo-dot" aria-hidden="true" />
              <span>Demo · {isAdmin ? "Admin" : "Mahasiswa"}</span>
              <Icon name="arrows" size={13} />
            </button>
          )}
          <div className="sidebar-user-foot">
            <span className={`mini-avatar ${isAdmin ? "avatar-admin" : ""}`}>
              {initials(user.name)}
            </span>
            <div className="sidebar-user-meta">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <a
              className="mobile-brand"
              href="#overview"
              onClick={(event) => {
                event.preventDefault();
                navigate("overview");
              }}
              aria-label="BiPay"
            >
              <span className="brand-mark small">
                <img
                  src="/ic-kampus-pay.png"
                  alt=""
                  className="size-4 object-contain"
                />
              </span>
            </a>
            <div className="breadcrumb">
              <button
                type="button"
                className="breadcrumb-home"
                aria-label="Kembali ke Ringkasan"
                onClick={() => navigate("overview")}
              >
                BiPay
              </button>
              <span className="breadcrumb-sep" aria-hidden="true">
                /
              </span>
              <strong>{pageTitle(page)}</strong>
            </div>
          </div>

          <div className="topbar-right">
            {isDemo && <span className="demo-pill">Demo</span>}
            <span className="today-label">{today}</span>
            <div className="account-control" ref={accountControlRef}>
              <button
                type="button"
                className="account-trigger"
                aria-label="Buka menu akun"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
              >
                <span
                  className={`mini-avatar ${isAdmin ? "avatar-admin" : ""}`}
                >
                  {initials(user.name)}
                </span>
                <span className="account-trigger-name">{user.name}</span>
                <Icon name="down" size={14} />
              </button>
              {accountMenuOpen && (
                <div className="account-menu" role="menu">
                  <div className="account-menu-head">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                    <small>{isAdmin ? "Administrator" : "Mahasiswa"}</small>
                  </div>
                  {isDemo && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSwitchRole();
                        setAccountMenuOpen(false);
                      }}
                    >
                      <Icon name="arrows" size={14} /> Lihat sebagai{" "}
                      {isAdmin ? "mahasiswa" : "admin"}
                    </button>
                  )}
                  <button type="button" role="menuitem" onClick={onSignOut}>
                    <Icon name="logout" size={14} /> Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page-content">{children}</div>
      </main>

      <nav className="mobile-nav" aria-label="Navigasi bawah">
        <Navigation items={items} page={page} onNavigate={navigate} />
      </nav>
    </div>
  );
}

function Navigation({
  items,
  page,
  onNavigate,
}: {
  items: {
    page: AppPage;
    label: string;
    icon: "grid" | "receipt" | "users";
    count?: number;
  }[];
  page: AppPage;
  onNavigate: (page: AppPage) => void;
}) {
  return (
    <div className="side-nav" role="group" aria-label="Navigasi utama">
      {items.map((item) => (
        <button
          key={item.page}
          type="button"
          className={`nav-item ${page === item.page ? "active" : ""}`}
          aria-current={page === item.page ? "page" : undefined}
          onClick={() => onNavigate(item.page)}
        >
          <Icon name={item.icon} size={16} />
          <span>{item.label}</span>
          {item.count !== undefined && (
            <span className="nav-count">{item.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
