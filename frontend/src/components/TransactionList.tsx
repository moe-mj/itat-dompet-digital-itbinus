import type { Transaction } from "@/types/wallet";
import { formatRupiah } from "@/lib/format";
import { Icon } from "@/components/Icon";

export function TransactionRow({ transaction }: { transaction: Transaction }) {
  const isIncoming = transaction.kind !== "transfer_out";
  const isTopup = transaction.kind === "topup";
  const isFailed = transaction.status === "failed";
  const isTransfer = transaction.kind === "transfer";
  const date = new Date(transaction.createdAt);

  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

  const formattedTime = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);

  return (
    <div className="transaction-row">
      <div
        className={`transaction-type-icon ${isTransfer ? "neutral" : isIncoming ? "incoming" : "outgoing"}`}
        aria-hidden="true"
      >
        {isTopup ? (
          <Icon name="plus" size={16} />
        ) : isTransfer ? (
          <Icon name="arrows" size={16} />
        ) : (
          <Icon name={isIncoming ? "arrowDown" : "arrowUp"} size={16} />
        )}
      </div>

      <div className="transaction-person">
        <strong>{transaction.name}</strong>
        <span>
          {transaction.note ||
            (isTopup
              ? "Pengisian saldo"
              : isTransfer
                ?"Transfer antar pengguna"
              : isIncoming
                ? "Transfer masuk"
                : "Transfer keluar")}
        </span>
        <small className="transaction-mobile-date">
          {formattedDate} · {formattedTime} WIB
        </small>
      </div>

      <div className="transaction-date">
        <span>{formattedDate}</span>
        <small>{formattedTime} WIB</small>
      </div>

      <div className="transaction-amount">
        <strong className={isFailed ? "amount-failed" : isTransfer ? "amount-neutral" : isIncoming ? "amount-positive" : "amount-outgoing"}>
          {isFailed || isTransfer ? "" : isIncoming ? "+" : "−"}
          {formatRupiah(transaction.amount)}
        </strong>
        <span className={`transaction-status ${transaction.status}`}>
          <span className="transaction-status-dot" aria-hidden="true" />
          {transaction.status === "completed"
            ? "Berhasil"
            : transaction.status === "pending"
              ? "Diproses"
              : "Gagal"}
        </span>
      </div>
    </div>
  );
}

export function TransactionList({
  transactions,
}: {
  transactions: Transaction[];
}) {
  if (!transactions.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon">
          <Icon name="receipt" size={22} />
        </span>
        <strong>Belum ada transaksi</strong>
        <span>Riwayat transaksi akan tercatat otomatis di sini.</span>
      </div>
    );
  }
  return (
    <div className="transaction-list">
      {transactions.map((item) => (
        <TransactionRow key={item.id} transaction={item} />
      ))}
    </div>
  );
}
