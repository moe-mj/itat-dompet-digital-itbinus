import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ApiError, adminUsers, lookupUser } from "@/lib/walletApi";
import { errorMessage, formatRupiah, initials } from "@/lib/format";
import { DEMO_MODE, DEMO_USERS } from "@/data/demo";
import type { PendingPayment, PaymentKind, WalletUser } from "@/types/wallet";
import { Icon } from "@/components/Icon";

type Props = {
  kind: PaymentKind;
  initialEmail: string;
  user: WalletUser;
  balance: number;
  busy: boolean;
  pending: PendingPayment | null;
  error: string;
  onClose: () => void;
  onPrepare: (payment: Omit<PendingPayment, "key">) => void;
  onEdit: () => void;
  onConfirm: () => void;
};

const QUICK_AMOUNTS = [15000, 25000, 50000, 100000];

export function PaymentDialog({
  kind,
  initialEmail,
  user,
  balance,
  busy,
  pending,
  error,
  onClose,
  onPrepare,
  onEdit,
  onConfirm,
}: Props) {
  const [email, setEmail] = useState(initialEmail);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const dialogRef = useRef<HTMLElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previouslyFocused.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, []);

  async function findRecipient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError("");
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value < 1000) {
      setLocalError(
        "Minimal transaksi Rp1.000 dan nominal harus berupa angka bulat.",
      );
      return;
    }
    if (kind === "transfer" && value > balance) {
      setLocalError("Saldo tidak mencukupi untuk nominal tersebut.");
      return;
    }
    if (
      kind === "transfer" &&
      email.trim().toLowerCase() === user.email.toLowerCase()
    ) {
      setLocalError("Transfer tidak dapat dilakukan ke akun sendiri.");
      return;
    }
    setLookupBusy(true);
    try {
      let recipient: { id: string; name: string; email: string };
      if (DEMO_MODE) {
        const account = DEMO_USERS.find(
          (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
        );
        if (!account)
          throw new ApiError(
            "Akun tidak ditemukan. Periksa kembali email penerima.",
            404,
          );
        recipient = {
          id: account.id,
          name: account.name,
          email: account.email,
        };
      } else if (kind === "topup") {
        const account = (await adminUsers()).find(
          (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
        );
        if (!account)
          throw new ApiError(
            "Akun tidak ditemukan. Periksa kembali email pengguna.",
            404,
          );
        recipient = {
          id: account.id,
          name: account.name,
          email: account.email,
        };
      } else {
        recipient = await lookupUser(email.trim());
      }
      onPrepare({
        userId: recipient.id,
        name: recipient.name,
        email: recipient.email,
        amount: value,
        note: note.trim(),
      });
    } catch (cause) {
      setLocalError(errorMessage(cause));
    } finally {
      setLookupBusy(false);
    }
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && !busy) {
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="payment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
      >
        <div className="modal-header">
          <div className="modal-header-left">
            <div className="modal-icon">
              <Icon name={kind === "transfer" ? "arrows" : "plus"} size={18} />
            </div>
            <span className="modal-step-pill">
              {pending ? "Langkah 2 dari 2" : "Langkah 1 dari 2"}
            </span>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Tutup"
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {!pending ? (
          <>
            <p className="eyebrow">
              {kind === "transfer" ? "Transfer saldo" : "Administrasi"}
            </p>
            <h2 id="modal-title">
              {kind === "transfer" ? "Transfer Saldo" : "Top Up Saldo"}
            </h2>
            <p className="muted modal-intro">
              {kind === "transfer"
                ? "Masukkan email penerima dan nominal transfer."
                : "Masukkan email pengguna dan nominal pengisian saldo."}
            </p>
            <form className="payment-form" onSubmit={findRecipient}>
              <label htmlFor="recipient-email">
                {kind === "transfer" ? "Email Penerima" : "Email Pengguna"}
              </label>
              <input
                id="recipient-email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="nama@binus.ac.id"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <label htmlFor="amount">Nominal Transaksi</label>
              <div className="amount-input">
                <span>Rp</span>
                <input
                  id="amount"
                  inputMode="numeric"
                  type="number"
                  min="1000"
                  max={kind === "transfer" ? balance : undefined}
                  step="1"
                  placeholder="0"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                />
              </div>

              <div
                className="amount-presets"
                role="group"
                aria-label="Nominal cepat"
              >
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`amount-preset-chip ${Number(amount) === preset ? "active" : ""}`}
                    onClick={() => setAmount(String(preset))}
                    disabled={kind === "transfer" && preset > balance}
                  >
                    {formatRupiah(preset)}
                  </button>
                ))}
              </div>

              {kind === "transfer" && (
                <div className="available-balance">
                  <span>Saldo tersedia</span>
                  <strong>{formatRupiah(balance)}</strong>
                </div>
              )}

              <label htmlFor="payment-note">
                Catatan <span className="optional">(Opsional)</span>
              </label>
              <input
                id="payment-note"
                maxLength={80}
                placeholder={
                  kind === "transfer"
                    ? "Contoh: makan siang"
                    : "Contoh: saldo mingguan"
                }
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />

              {(localError || error) && (
                <div className="alert error-alert modal-alert" role="alert">
                  {localError || error}
                </div>
              )}

              <button
                className="button primary wide modal-submit"
                type="submit"
                disabled={lookupBusy}
              >
                {lookupBusy && <span className="spinner" />}
                <span>{lookupBusy ? "Memeriksa akun…" : "Lanjutkan"}</span>
                <Icon name="chevron" size={17} />
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="eyebrow">Konfirmasi transaksi</p>
            <h2 id="modal-title">Konfirmasi Transaksi</h2>
            <p className="muted modal-intro">
              Periksa kembali detail penerima dan nominal sebelum transaksi
              diproses.
            </p>
            <div className="confirm-card">
              <span className="confirm-label">Penerima</span>
              <div className="confirm-recipient">
                <span className="avatar">{initials(pending.name)}</span>
                <span>
                  <strong>{pending.name}</strong>
                  <small>{pending.email}</small>
                </span>
                <span className="verified-tag">
                  <Icon name="check" size={12} /> Terverifikasi
                </span>
              </div>
              <div className="confirm-line">
                <span>Nominal</span>
                <strong>{formatRupiah(pending.amount)}</strong>
              </div>
              {pending.note && (
                <div className="confirm-line">
                  <span>Catatan</span>
                  <strong>{pending.note}</strong>
                </div>
              )}
              {kind === "transfer" && (
                <div className="confirm-line">
                  <span>Estimasi saldo akhir</span>
                  <strong>{formatRupiah(balance - pending.amount)}</strong>
                </div>
              )}
              <div className="confirm-line confirm-total">
                <span>
                  {kind === "transfer" ? "Total Transfer" : "Total Top Up"}
                </span>
                <strong>{formatRupiah(pending.amount)}</strong>
              </div>
            </div>

            {error && (
              <div className="alert error-alert modal-alert" role="alert">
                {error}
              </div>
            )}

            <div className="confirm-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setLocalError("");
                  onEdit();
                }}
                disabled={busy}
              >
                Ubah detail
              </button>
              <button
                type="button"
                className="button primary"
                onClick={onConfirm}
                disabled={busy}
              >
                {busy ? (
                  <span className="spinner" />
                ) : (
                  <Icon name="lock" size={15} />
                )}
                <span>
                  {busy
                    ? "Memproses…"
                    : kind === "transfer"
                      ? "Konfirmasi & Kirim"
                      : "Konfirmasi Top Up"}
                </span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
