import type { Transaction } from "@/types/wallet";
import { csvCell } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { TransactionPanel } from "@/components/TransactionPanel";

type Props = {
  transactions: Transaction[];
  query: string;
  filter: string;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: string) => void;
  onExport: () => void;
};

export function ActivityPage({
  transactions,
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onExport,
}: Props) {
  return (
    <section className="activity-page">
      <div className="page-heading-row">
        <div>
          <h1>Riwayat transaksi</h1>
          <p className="muted">
            Cari pembayaran kantin, transfer teman, atau saldo yang baru masuk.
          </p>
        </div>
        <button
          type="button"
          className="button secondary"
          onClick={() => exportTransactions(transactions, onExport)}
          disabled={!transactions.length}
        >
          <Icon name="download" size={16} />
          <span>Unduh CSV</span>
        </button>
      </div>
      <TransactionPanel
        transactions={transactions}
        query={query}
        onQueryChange={onQueryChange}
        filter={filter}
        onFilterChange={onFilterChange}
        expanded
      />
    </section>
  );
}

function exportTransactions(transactions: Transaction[], onExport: () => void) {
  if (!transactions.length) return;
  const columns = [
    "ID",
    "Jenis",
    "Nominal (IDR)",
    "Nama",
    "Email",
    "Catatan",
    "Status",
    "Waktu",
  ];
  const rows = transactions.map((item) => [
    item.id,
    item.kind,
    item.amount,
    item.name,
    item.email,
    item.note ?? "",
    item.status,
    new Date(item.createdAt).toISOString(),
  ]);
  const csv = `\uFEFF${[columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `BiPay-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  onExport();
}
