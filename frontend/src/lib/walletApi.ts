export type WalletUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type LoginResult = {
  token: string;
  user: WalletUser;
};

export type ApiTransaction = {
  id: string;
  kind: "transfer_in" | "transfer_out" | "topup";
  amount: number;
  name: string;
  email: string;
  note?: string;
  status: "completed" | "pending" | "failed";
  createdAt: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "https://localhost:7216"
).replace(/\/+$/, "");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = sessionStorage.getItem("nadi-token");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new Error(
      `Tidak dapat terhubung ke server (${API_BASE_URL}). Periksa koneksi dan VITE_API_BASE_URL.`,
    );
  }

  const text = await response.text();
  let body: unknown;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null
        ? "message" in body && typeof body.message === "string"
          ? body.message
          : "detail" in body && typeof body.detail === "string"
            ? body.detail
            : "title" in body && typeof body.title === "string"
              ? body.title
              : `Permintaan gagal (${response.status}).`
        : typeof body === "string" && body
          ? body
          : `Permintaan gagal (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return body as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseUser(value: unknown): WalletUser {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.email !== "string" ||
    typeof value.role !== "string"
  ) {
    throw new Error(
      "Respons akun dari server tidak sesuai format yang diharapkan.",
    );
  }
  const name =
    typeof value.name === "string"
      ? value.name
      : typeof value.fullName === "string"
        ? value.fullName
        : "";
  if (!name)
    throw new Error(
      "Respons akun dari server tidak menyertakan nama pengguna.",
    );
  return { id: value.id, name, email: value.email, role: value.role };
}

function parseTransactions(value: unknown): ApiTransaction[] {
  const list = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : null;
  if (!list)
    throw new Error(
      "Respons riwayat transaksi dari server tidak sesuai format yang diharapkan.",
    );
  return list.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.amount !== "number" ||
      typeof item.createdAt !== "string"
    ) {
      throw new Error("Salah satu data transaksi dari server tidak lengkap.");
    }
    const kind = item.kind;
    const status = item.status;
    if (kind !== "transfer_in" && kind !== "transfer_out" && kind !== "topup") {
      throw new Error("Jenis transaksi dari server tidak dikenali.");
    }
    if (status !== "completed" && status !== "pending" && status !== "failed") {
      throw new Error("Status transaksi dari server tidak dikenali.");
    }
    return {
      id: item.id,
      kind,
      amount: item.amount,
      name:
        typeof item.name === "string"
          ? item.name
          : typeof item.counterpartyName === "string"
            ? item.counterpartyName
            : "Transaksi",
      email: typeof item.email === "string" ? item.email : "",
      note: typeof item.note === "string" ? item.note : undefined,
      status,
      createdAt: item.createdAt,
    };
  });
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResult> {
  const body = await request<unknown>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!isRecord(body) || typeof body.token !== "string") {
    throw new Error(
      "Respons login dari server tidak menyertakan access token.",
    );
  }
  return { token: body.token, user: parseUser(body.user) };
}

export async function getWallet(): Promise<{ balance: number }> {
  const body = await request<unknown>("/wallet/me");
  if (
    !isRecord(body) ||
    typeof body.balance !== "number" ||
    !Number.isFinite(body.balance)
  ) {
    throw new Error(
      "Respons saldo dari server tidak sesuai format yang diharapkan.",
    );
  }
  return { balance: body.balance };
}

export async function getTransactions(): Promise<ApiTransaction[]> {
  return parseTransactions(await request<unknown>("/transaction/me"));
}

export async function adminTransactions(): Promise<ApiTransaction[]> {
  return parseTransactions(await request<unknown>("/admin/transactions"));
}

export async function lookupUser(
  email: string,
): Promise<{ name: string; email: string }> {
  const body = await request<unknown>(
    `/user/lookup?email=${encodeURIComponent(email)}`,
  );
  if (!isRecord(body) || typeof body.email !== "string") {
    throw new Error(
      "Respons pencarian pengguna dari server tidak sesuai format yang diharapkan.",
    );
  }
  const name =
    typeof body.name === "string"
      ? body.name
      : typeof body.fullName === "string"
        ? body.fullName
        : "";
  if (!name) throw new Error("Server tidak mengembalikan nama penerima.");
  return { name, email: body.email };
}

export async function sendTransfer(
  email: string,
  amount: number,
  note: string,
  key: string,
): Promise<void> {
  await retryWhileProcessing(() =>
    request<unknown>("/transfers", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ recipientEmail: email, amount, note }),
    }),
  );
}

export async function topUp(
  email: string,
  amount: number,
  note: string,
  key: string,
): Promise<void> {
  await retryWhileProcessing(() =>
    request<unknown>("/admin/topups", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ userEmail: email, amount, note }),
    }),
  );
}

async function retryWhileProcessing<T>(
  operation: () => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 409) throw cause;
      if (attempt === 3) {
        throw new ApiError(
          "Pembayaran masih diproses. Periksa aktivitas sebelum mengirim ulang.",
          409,
        );
      }
      await new Promise((resolve) =>
        window.setTimeout(resolve, 1200 * (attempt + 1)),
      );
    }
  }
}

export async function adminUsers(): Promise<WalletUser[]> {
  const body = await request<unknown>("/admin/users");
  const list = Array.isArray(body)
    ? body
    : isRecord(body) && Array.isArray(body.items)
      ? body.items
      : null;
  if (!list)
    throw new Error(
      "Respons daftar pengguna dari server tidak sesuai format yang diharapkan.",
    );
  return list.map(parseUser);
}
