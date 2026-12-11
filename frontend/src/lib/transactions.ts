import type { Transaction } from "@/types/wallet";

export function filterTransactions(
  transactions: Transaction[],
  query: string,
  filter: string,
) {
  const normalized = query.trim().toLocaleLowerCase("id-ID");
  return transactions.filter((item) => {
    const matchesText = `${item.name} ${item.email} ${item.note ?? ""}`
      .toLocaleLowerCase("id-ID")
      .includes(normalized);
    const matchesKind =
      filter === "all" ||
      (filter === "in"
        ? item.kind !== "transfer_out" && item.kind !== "transfer"
        : item.kind === "transfer_out" || item.kind === "transfer");
    return matchesText && matchesKind;
  });
}
