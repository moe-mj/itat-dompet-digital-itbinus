import { useEffect, useMemo, useState } from "react";
import { ActivityPage } from "@/pages/ActivityPage";
import { LoginPage } from "@/pages/LoginPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { UsersPage } from "@/pages/UsersPage";
import { AppShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { PaymentDialog } from "@/components/PaymentDialog";
import {
  ADMIN_USER,
  DEMO_MODE,
  DEMO_USER,
  DEMO_USERS,
  commitDemoPayment,
  readDemoSnapshot,
} from "@/data/demo";
import {
  ApiError,
  adminTransactions,
  adminUsers,
  getTransactions,
  getWallet,
  sendTransfer,
  topUp,
} from "@/lib/walletApi";
import { createIdempotencyKey, errorMessage } from "@/lib/format";
import { filterTransactions } from "@/lib/transactions";
import type {
  AppPage,
  PendingPayment,
  Transaction,
  WalletUser,
} from "@/types/wallet";
import "@/styles/components.css";

function readStoredUser(): WalletUser | null {
  const saved = sessionStorage.getItem("nadi-user");
  if (!saved) return null;
  try {
    const user = JSON.parse(saved) as Partial<WalletUser>;
    if (
      typeof user.id === "string" &&
      typeof user.name === "string" &&
      typeof user.email === "string" &&
      typeof user.role === "string"
    ) {
      return user as WalletUser;
    }
  } catch {
    sessionStorage.removeItem("nadi-token");
  }
  sessionStorage.removeItem("nadi-user");
  return null;
}

function readCurrentUser() {
  if (!DEMO_MODE) return readStoredUser();
  return sessionStorage.getItem("nadi-demo-role") === "ADMIN"
    ? ADMIN_USER
    : DEMO_USER;
}

function pageFromHash(hash: string, user: WalletUser | null): AppPage {
  if (!user) return "overview";
  if (hash === "#activity") return "activity";
  if (hash === "#users" && user.role.toUpperCase() === "ADMIN") return "users";
  return "overview";
}

function writePageUrl(page: AppPage, replace = false) {
  const hash = `#${page}`;
  if (!replace && window.location.hash === hash) return;
  const url = `${window.location.pathname}${window.location.search}${hash}`;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

function toUiError(cause: unknown) {
  if (cause instanceof ApiError) {
    if (cause.status === 401)
      return "Sesi Anda telah berakhir atau akun tidak dikenali. Silakan masuk kembali.";
    if (cause.status === 403)
      return "Akun Anda tidak memiliki akses untuk melakukan tindakan ini.";
    if (cause.status === 404) return cause.message || "Data tidak ditemukan.";
    if (cause.status === 409)
      return "Transaksi sedang diproses. Mohon tunggu sebentar sebelum mencoba lagi.";
    if (cause.status === 422)
      return (
        cause.message ||
        "Transaksi belum dapat diproses. Periksa kembali saldo dan detail pembayaran."
      );
  }
  return errorMessage(cause);
}

function App() {
  const [user, setUser] = useState<WalletUser | null>(readCurrentUser);
  const [page, setPage] = useState<AppPage>(() =>
    pageFromHash(window.location.hash, readCurrentUser()),
  );
  const [balance, setBalance] = useState(() => {
    const currentUser = readCurrentUser();
    return DEMO_MODE && currentUser
      ? readDemoSnapshot(currentUser.role).balance
      : 0;
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const currentUser = readCurrentUser();
    return DEMO_MODE && currentUser
      ? readDemoSnapshot(currentUser.role).transactions
      : [];
  });
  const [users, setUsers] = useState<WalletUser[]>([]);
  const [loading, setLoading] = useState(
    () => !DEMO_MODE && Boolean(readCurrentUser()),
  );
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadRevision, setLoadRevision] = useState(0);
  const [hideBalance, setHideBalance] = useState(false);
  const [modal, setModal] = useState<"transfer" | "topup" | null>(null);
  const [initialRecipientEmail, setInitialRecipientEmail] = useState("");
  const [pending, setPending] = useState<PendingPayment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const isAdmin = user?.role.toUpperCase() === "ADMIN";
  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, query, filter),
    [filter, query, transactions],
  );

  useEffect(() => {
    function syncPageFromUrl() {
      const nextPage = pageFromHash(window.location.hash, user);
      setPage(nextPage);
      setError("");
      if (user && window.location.hash !== `#${nextPage}`)
        writePageUrl(nextPage, true);
    }

    window.addEventListener("popstate", syncPageFromUrl);
    window.addEventListener("hashchange", syncPageFromUrl);
    syncPageFromUrl();
    return () => {
      window.removeEventListener("popstate", syncPageFromUrl);
      window.removeEventListener("hashchange", syncPageFromUrl);
    };
  }, [user]);

  useEffect(() => {
    if (!user || DEMO_MODE) return;
    let active = true;
    Promise.all([
      getWallet(),
      user.role.toUpperCase() === "ADMIN"
        ? adminTransactions()
        : getTransactions(),
      user.role.toUpperCase() === "ADMIN" ? adminUsers() : Promise.resolve([]),
    ])
      .then(([wallet, history, accountList]) => {
        if (!active) return;
        setBalance(wallet.balance);
        setTransactions(history);
        setUsers(accountList);
        setLoadFailed(false);
        setError("");
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadFailed(true);
          setError(toUiError(cause));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadRevision, user]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function applyLogin(result: { token: string; user: WalletUser }) {
    sessionStorage.setItem("nadi-token", result.token);
    sessionStorage.setItem("nadi-user", JSON.stringify(result.user));
    setUser(result.user);
    setLoading(!DEMO_MODE);
    setPage("overview");
    writePageUrl("overview", true);
    setLoadFailed(false);
    setError("");
  }

  function signOut() {
    sessionStorage.removeItem("nadi-token");
    sessionStorage.removeItem("nadi-user");
    sessionStorage.removeItem("nadi-demo-role");
    setUser(null);
    setPage("overview");
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
    setTransactions([]);
    setUsers([]);
    setBalance(0);
    setLoadFailed(false);
    setError("");
  }

  function switchDemoRole() {
    if (!DEMO_MODE) return;
    const nextUser = isAdmin ? DEMO_USER : ADMIN_USER;
    sessionStorage.setItem("nadi-demo-role", nextUser.role);
    const snapshot = readDemoSnapshot(nextUser.role);
    setUser(nextUser);
    setBalance(snapshot.balance);
    setTransactions(snapshot.transactions);
    setPage("overview");
    writePageUrl("overview", true);
    setError("");
  }

  function navigateTo(nextPage: AppPage) {
    const targetPage = nextPage === "users" && !isAdmin ? "overview" : nextPage;
    setPage(targetPage);
    setError("");
    writePageUrl(targetPage);
  }

  function openPayment(kind: "transfer" | "topup", recipientEmail = "") {
    setError("");
    setPending(null);
    setInitialRecipientEmail(recipientEmail);
    setModal(kind);
  }

  function retryDataLoad() {
    setError("");
    setLoadFailed(false);
    setLoading(true);
    setLoadRevision((revision) => revision + 1);
  }

  function preparePayment(payment: Omit<PendingPayment, "key">) {
    setError("");
    setPending({ ...payment, key: createIdempotencyKey() });
  }

  async function submitPayment() {
    if (!user || !pending || !modal) return;
    setBusy(true);
    setError("");
    try {
      if (DEMO_MODE) {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
        const snapshot = commitDemoPayment(user.role, modal, pending);
        setBalance(snapshot.balance);
        setTransactions(snapshot.transactions);
      } else if (modal === "topup") {
        await topUp(pending.userId, pending.amount, pending.note, pending.key);
        setTransactions(await adminTransactions());
      } else {
        await sendTransfer(
          pending.userId,
          pending.amount,
          pending.note,
          pending.key,
        );
        const [wallet, history] = await Promise.all([
          getWallet(),
          getTransactions(),
        ]);
        setBalance(wallet.balance);
        setTransactions(history);
      }
      setModal(null);
      setPending(null);
      setToast(
        modal === "topup"
          ? "Top up berhasil diproses."
          : "Transfer berhasil dikirim.",
      );
    } catch (cause) {
      // Server sudah memberi jawaban final (mis. 422 saldo kurang, 500 rollback):
      // key lama berstatus FAILED, jadi percobaan berikutnya harus memakai key baru.
      // Koneksi putus (bukan ApiError) atau 409 tetap memakai key yang sama
      // supaya pembayaran yang mungkin sudah masuk tidak terpotong dua kali.
      if (cause instanceof ApiError && cause.status !== 409) {
        setPending((current) =>
          current ? { ...current, key: createIdempotencyKey() } : current,
        );
      }
      setError(toUiError(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!user) return <LoginPage isDemo={DEMO_MODE} onLogin={applyLogin} />;

  return (
    <>
      <AppShell
        user={user}
        page={page}
        transactionCount={transactions.length}
        isDemo={DEMO_MODE}
        onNavigate={navigateTo}
        onSignOut={signOut}
        onSwitchRole={switchDemoRole}
      >
        {error && !modal && !loadFailed && (
          <div className="alert error-alert page-alert" role="alert">
            <span>{error}</span>
            <div className="alert-actions">
              <button
                className="icon-button"
                aria-label="Tutup pesan"
                onClick={() => setError("")}
              >
                <Icon name="close" size={17} />
              </button>
            </div>
          </div>
        )}
        {loading && (
          <div className="page-state" role="status">
            <span className="spinner" /> Memuat saldo, transaksi, dan akun…
          </div>
        )}
        {loadFailed && (
          <section className="page-state page-load-error" role="alert">
            <strong>Data dompet belum bisa dimuat.</strong>
            <span>{error}</span>
            <button className="button secondary" onClick={retryDataLoad}>
              Coba lagi
            </button>
          </section>
        )}
        {!loading && !loadFailed && page === "overview" && (
          <OverviewPage
            user={user}
            balance={balance}
            transactions={transactions}
            hideBalance={hideBalance}
            onToggleBalance={() => setHideBalance((hidden) => !hidden)}
            onTransfer={(email) => openPayment("transfer", email)}
            onTopUp={() => openPayment("topup")}
            onViewActivity={() => navigateTo("activity")}
          />
        )}
        {!loading && !loadFailed && page === "activity" && (
          <ActivityPage
            transactions={filteredTransactions}
            query={query}
            filter={filter}
            onQueryChange={setQuery}
            onFilterChange={setFilter}
            onExport={() => setToast("File CSV berhasil diunduh.")}
          />
        )}
        {!loading && !loadFailed && page === "users" && isAdmin && (
          <UsersPage
            users={users}
            demoUsers={DEMO_MODE ? DEMO_USERS : []}
            onTopUp={(email) => openPayment("topup", email)}
          />
        )}
      </AppShell>
      {modal && (
        <PaymentDialog
          kind={modal}
          initialEmail={initialRecipientEmail}
          user={user}
          balance={balance}
          busy={busy}
          pending={pending}
          error={error}
          onClose={() => {
            if (!busy) {
              setModal(null);
              setPending(null);
              setError("");
            }
          }}
          onPrepare={preparePayment}
          onEdit={() => {
            setPending(null);
            setError("");
          }}
          onConfirm={submitPayment}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span className="toast-check">
            <span aria-hidden="true">✓</span>
          </span>
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
