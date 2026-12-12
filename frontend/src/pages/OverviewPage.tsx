import { useMemo, useState } from "react";
import type { Transaction, WalletUser } from "@/types/wallet";
import { formatRupiah, initials } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { TransactionPanel } from "@/components/TransactionPanel";
import cardTexture from "@/assets/bg-login-visual.jpg";

type Props = {
  user: WalletUser;
  balance: number;
  transactions: Transaction[];
  hideBalance: boolean;
  onToggleBalance: () => void;
  onTransfer: (recipientEmail?: string) => void;
  onTopUp: () => void;
  onViewActivity: () => void;
};

type DayFlow = {
  key: string;
  label: string;
  fullLabel: string;
  incoming: number;
  outgoing: number;
};

function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

function localDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function OverviewPage({
  user,
  balance,
  transactions,
  hideBalance,
  onToggleBalance,
  onTransfer,
  onTopUp,
  onViewActivity,
}: Props) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() =>
    localDateKey(new Date()),
  );
  const isAdmin = user.role.toUpperCase() === "ADMIN";
  const firstName = user.name.split(" ")[0];
  const recent = transactions.slice(0, 4);

  const incoming = transactions
    .filter((item) => item.status !== "failed" && item.kind !== "transfer_out" && item.kind!== "transfer")
    .reduce((total, item) => total + item.amount, 0);

  const spent = transactions
    .filter((item) => item.status !== "failed" && (item.kind === "transfer_out" || item.kind === "transfer"))
    .reduce((total, item) => total + item.amount, 0);

  const dailyFlow = useMemo<DayFlow[]>(() => {
    const days: DayFlow[] = [];
    const byKey = new Map<string, DayFlow>();
    const shortFmt = new Intl.DateTimeFormat("id-ID", { weekday: "short" });
    const fullFmt = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
    });

    for (let offset = 4; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = localDateKey(date);
      const entry: DayFlow = {
        key,
        label:
          offset === 0
            ? "Hari ini"
            : `${shortFmt.format(date)} ${date.getDate()}`,
        fullLabel: offset === 0 ? "Hari ini" : fullFmt.format(date),
        incoming: 0,
        outgoing: 0,
      };
      days.push(entry);
      byKey.set(key, entry);
    }

    for (const tx of transactions) {
      if (tx.status === "failed") continue;
      const key = localDateKey(new Date(tx.createdAt));
      const target = byKey.get(key);
      if (!target) continue;
      if (tx.kind === "transfer_out"|| tx.kind === "transfer") target.outgoing += tx.amount;
      else target.incoming += tx.amount;
    }

    return days;
  }, [transactions]);

  const activeDay = dailyFlow.find((d) => d.key === selectedDate) ?? {
    key: selectedDate,
    label: selectedDate,
    fullLabel: selectedDate,
    incoming: 0,
    outgoing: 0,
  };

  const quickContacts: { name: string; email: string }[] = [];
  if (!isAdmin) {
    const seen = new Set<string>();
    for (const tx of transactions) {
      const email = tx.email.trim().toLowerCase();
      if (
        tx.kind === "transfer_out" &&
        email &&
        email !== user.email.toLowerCase() &&
        !seen.has(email)
      ) {
        seen.add(email);
        quickContacts.push({ name: tx.name, email: tx.email });
        if (quickContacts.length === 3) break;
      }
    }
  }

  function copyAccountEmail() {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(user.email).then(() => {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    });
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <h1>
            {timeGreeting()}, {firstName}
          </h1>
          <p className="muted">
            {isAdmin
              ? "Pantau top up dan transaksi seluruh pengguna."
              : "Cek saldo, kirim uang, atau lihat pembayaran terakhirmu."}
          </p>
        </div>
        <div className="welcome-actions">
          {!isAdmin ? (
            <button
              type="button"
              className="button primary"
              onClick={() => onTransfer()}
            >
              <Icon name="arrows" size={16} />
              <span>Transfer Saldo</span>
            </button>
          ) : (
            <button type="button" className="button primary" onClick={onTopUp}>
              <Icon name="plus" size={16} />
              <span>Top Up Saldo</span>
            </button>
          )}
          <button
            type="button"
            className="button secondary"
            onClick={onViewActivity}
          >
            <Icon name="receipt" size={16} />
            <span>Lihat Mutasi</span>
          </button>
        </div>
      </div>

      <div className="overview-grid">
        <section className="balance-card" aria-label="Saldo dompet">
          <img
            src={cardTexture}
            alt=""
            aria-hidden="true"
            className="balance-card-media"
          />
          <div className="balance-card-scrim" aria-hidden="true" />

          <div className="balance-card-top">
            <span className="balance-caption">Dompet Utama · BiPay</span>
            <button
              type="button"
              className="balance-eye"
              onClick={onToggleBalance}
              aria-label={hideBalance ? "Tampilkan saldo" : "Sembunyikan saldo"}
              aria-pressed={hideBalance}
            >
              <Icon name={hideBalance ? "eyeOff" : "eye"} size={15} />
              <span>{hideBalance ? "Tampilkan" : "Sembunyikan"}</span>
            </button>
          </div>

          <div
            className={`balance-figure ${hideBalance ? "is-masked" : ""}`}
            aria-live="polite"
          >
            {hideBalance ? "Rp •••••••" : formatRupiah(balance)}
            <span className="balance-currency-tag">IDR</span>
          </div>

          <div className="balance-card-bottom">
            <div className="balance-holder">
              <strong>{user.name}</strong>
              <button
                type="button"
                className="copy-email-btn"
                onClick={copyAccountEmail}
                title="Salin email akun untuk menerima transfer"
              >
                <span>{copiedEmail ? "Email tersalin" : user.email}</span>
                <Icon name={copiedEmail ? "check" : "copy"} size={13} />
              </button>
            </div>
            <span className="balance-role-label">
              {isAdmin ? "Administrator" : "Pengguna"}
            </span>
          </div>
        </section>

        <section
          className="cashflow-card"
          aria-label="Arus kas & transfer cepat"
        >
          <div className="cashflow-head">
            <div>
              <h2>Arus kas</h2>
              <p className="cashflow-subtitle">
                Pilih tanggal untuk melihat detail
              </p>
            </div>
            <span className="cashflow-tx-badge">
              {activeDay
                ? activeDay.fullLabel
                : `${transactions.length} transaksi`}
            </span>
          </div>
          <div className="cashflow-date-control">
            <label htmlFor="cashflow-date">Tanggal</label>
            <input
              id="cashflow-date"
              type="date"
              value={selectedDate}
              onChange={(event) => {
                setSelectedDate(event.target.value);
              }}
            />
            <button
              type="button"
              className="text-button"
              onClick={() => setSelectedDate(localDateKey(new Date()))}
            >
              Hari ini
            </button>
          </div>

          <div className="cashflow-metrics">
            <div className="metric-item">
              <span className="metric-label">
                {isAdmin ? "Top up" : activeDay ? "Masuk" : "Total Dana Masuk"}
              </span>
              <strong className="metric-value incoming">
                {isAdmin ? "" : "+"}
                {formatRupiah(activeDay ? activeDay.incoming : incoming)}
              </strong>
            </div>
            <div className="metric-item">
              <span className="metric-label">
                {isAdmin ? "Transfer pengguna" : activeDay ? "Keluar" : "Total Dana Keluar"}
              </span>
              <strong className={isAdmin ? "metric-value" : "metric-value outgoing"}>
                {isAdmin ? "" : "−"}
                {formatRupiah(activeDay ? activeDay.outgoing : spent)}
              </strong>
            </div>
          </div>

          {!isAdmin && quickContacts.length > 0 ? (
            <div className="quick-contacts">
              <span className="quick-strip-label">
                Transfer Cepat ke Rekan & Kantin
              </span>
              <div className="quick-contact-chips">
                {quickContacts.map((contact) => (
                  <button
                    key={contact.email}
                    type="button"
                    className="quick-contact-chip"
                    onClick={() => onTransfer(contact.email)}
                  >
                    <span className="quick-contact-avatar">
                      {initials(contact.name)}
                    </span>
                    <span>{contact.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="cashflow-foot">
              <span>Telusuri riwayat mutasi atau unduh laporan CSV.</span>
              <button
                type="button"
                className="text-button"
                onClick={onViewActivity}
              >
                Buka Aktivitas <Icon name="chevron" size={15} />
              </button>
            </div>
          )}
        </section>
      </div>

      <TransactionPanel transactions={recent} onViewAll={onViewActivity} />
    </>
  );
}
