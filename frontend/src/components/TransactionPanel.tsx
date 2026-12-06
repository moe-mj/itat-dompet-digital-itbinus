import type { Transaction } from "@/types/wallet";
import { Icon } from "@/components/Icon";
import { TransactionList } from "@/components/TransactionList";

type Props = {
  transactions: Transaction[];
  query?: string;
  onQueryChange?: (query: string) => void;
  filter?: string;
  onFilterChange?: (filter: string) => void;
  onViewAll?: () => void;
  expanded?: boolean;
};

const FILTER_OPTIONS = [
  { value: "all", label: "Semua" },
  { value: "in", label: "Uang masuk" },
  { value: "out", label: "Uang keluar" },
];

export function TransactionPanel({
  transactions,
  query = "",
  onQueryChange,
  filter = "all",
  onFilterChange,
  onViewAll,
  expanded = false,
}: Props) {
  return (
    <section
      className={`transactions-card ${expanded ? "expanded-transactions" : ""}`}
    >
      <div className="transactions-head">
        <div>
          <h2>{expanded ? "Riwayat transaksi" : "Transaksi terakhir"}</h2>
          <p>
            {expanded
              ? "Cari pembayaran atau transfer yang ingin kamu cek."
              : "Pembayaran dan transfer terbaru dari dompetmu."}
          </p>
        </div>
        {onViewAll && (
          <button type="button" className="text-button" onClick={onViewAll}>
            Lihat semua <Icon name="chevron" size={15} />
          </button>
        )}
      </div>

      {expanded && (
        <div className="transaction-tools">
          <label className="search-field">
            <Icon name="search" size={16} />
            <input
              value={query}
              onChange={(event) => onQueryChange?.(event.target.value)}
              placeholder="Cari nama, email, atau catatan"
              aria-label="Cari transaksi"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Hapus pencarian"
                onClick={() => onQueryChange?.("")}
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </label>

          <div
            className="segmented-filter"
            role="group"
            aria-label="Filter transaksi"
          >
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented-option ${filter === option.value ? "active" : ""}`}
                aria-pressed={filter === option.value}
                onClick={() => onFilterChange?.(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {expanded &&
      transactions.length === 0 &&
      (query.trim() || filter !== "all") ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="search" size={22} />
          </span>
          <strong>Tidak ada transaksi yang cocok</strong>
          <span>Coba kata kunci atau filter yang berbeda.</span>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              onQueryChange?.("");
              onFilterChange?.("all");
            }}
          >
            Hapus pencarian dan filter
          </button>
        </div>
      ) : (
        <TransactionList transactions={transactions} />
      )}

      {!expanded && transactions.length > 0 && (
        <div className="transaction-footnote">
          <span>
            <Icon name="receipt" size={13} /> Mutasi tercatat otomatis
          </span>
          <span>Zona waktu WIB</span>
        </div>
      )}
    </section>
  );
}
