import { useMemo, useState } from "react";
import type { DemoAccount, WalletUser } from "@/types/wallet";
import { initials } from "@/lib/format";
import { Icon } from "@/components/Icon";

type UserRow = WalletUser | DemoAccount;

export function UsersPage({
  users,
  demoUsers,
  onTopUp,
}: {
  users: WalletUser[];
  demoUsers: DemoAccount[];
  onTopUp: (email?: string) => void;
}) {
  const [query, setQuery] = useState("");
  const allUsers = users.length ? users : demoUsers;

  const shownUsers = useMemo<UserRow[]>(() => {
    const normalized = query.trim().toLocaleLowerCase("id-ID");
    return allUsers.filter((user) =>
      `${user.name} ${user.email} ${user.role}`
        .toLocaleLowerCase("id-ID")
        .includes(normalized),
    );
  }, [allUsers, query]);

  const merchantCount = allUsers.filter(
    (item) => item.role.toUpperCase() === "MERCHANT",
  ).length;
  const studentCount = allUsers.filter(
    (item) => item.role.toUpperCase() === "USER",
  ).length;

  return (
    <section className="users-page">
      <div className="page-heading-row">
        <div>
          <h1>Kelola akun kampus</h1>
          <p className="muted">
            Cari akun mahasiswa atau kantin, lalu isi saldo saat dibutuhkan.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => onTopUp()}
        >
          <Icon name="plus" size={16} />
          <span>Top Up Saldo</span>
        </button>
      </div>

      <div className="users-metrics-bar">
        <div className="metric-item">
          <span className="metric-label">Total Akun</span>
          <strong className="metric-value">{allUsers.length}</strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">Mahasiswa</span>
          <strong className="metric-value">{studentCount}</strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">Merchant</span>
          <strong className="metric-value">{merchantCount}</strong>
        </div>
      </div>

      <section className="transactions-card users-table-card">
        <div className="transaction-tools">
          <label className="search-field">
            <Icon name="search" size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, email, atau peran"
              aria-label="Cari pengguna"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Hapus pencarian"
                onClick={() => setQuery("")}
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </label>
          <span className="table-count-label">{shownUsers.length} akun</span>
        </div>

        <div
          className="user-table"
          role="table"
          aria-label="Daftar akun kampus"
        >
          <div className="user-table-header" role="row">
            <span role="columnheader">Nama</span>
            <span role="columnheader">Email</span>
            <span role="columnheader">Peran</span>
            <span role="columnheader">Aksi</span>
          </div>

          {shownUsers.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <Icon name="users" size={20} />
              </span>
              <strong>Pengguna tidak ditemukan</strong>
              <span>Ubah kata kunci pencarian dan coba lagi.</span>
            </div>
          ) : (
            shownUsers.map((item) => {
              const roleUpper = item.role.toUpperCase();
              const roleTone =
                roleUpper === "ADMIN"
                  ? "role-admin"
                  : roleUpper === "MERCHANT"
                    ? "role-merchant"
                    : "role-user";
              return (
                <div className="user-table-row" role="row" key={item.id}>
                  <span className="user-cell-name" role="cell">
                    <span className="avatar small-avatar">
                      {initials(item.name)}
                    </span>
                    <span className="user-name-meta">
                      <strong>{item.name}</strong>
                      <small className="user-mobile-email">{item.email}</small>
                    </span>
                  </span>
                  <span className="user-email" role="cell">
                    {item.email}
                  </span>
                  <span role="cell">
                    <span className={`role-pill ${roleTone}`}>
                      {labelRole(item.role)}
                    </span>
                  </span>
                  <span className="user-action-cell" role="cell">
                    <button
                      type="button"
                      className="table-action"
                      onClick={() => onTopUp(item.email)}
                    >
                      <Icon name="plus" size={14} />
                      <span>Top up</span>
                    </button>
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </section>
  );
}

function labelRole(role: string) {
  const normalized = role.toUpperCase();
  if (normalized === "ADMIN") return "Admin";
  if (normalized === "MERCHANT") return "Merchant";
  return "Mahasiswa";
}
