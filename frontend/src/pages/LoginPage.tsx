import { useState, type FormEvent } from "react";
import { login } from "@/lib/walletApi";
import { errorMessage } from "@/lib/format";
import type { LoginResult } from "@/lib/walletApi";
import { Icon } from "@/components/Icon";
import loginVisual from "@/assets/bg-login-visual.jpg";
import { DEMO_USER } from "@/data/demo";

export function LoginPage({
  isDemo,
  onLogin,
}: {
  isDemo: boolean;
  onLogin: (result: LoginResult) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(await login(email, password));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <img
          src={loginVisual}
          alt=""
          aria-hidden="true"
          className="login-visual-media"
        />
        <div className="login-visual-scrim" aria-hidden="true" />

        <a className="brand-lockup" href="/" aria-label="BiPay">
          <span className="brand-mark">
            <img
              src="/ic-kampus-pay.png"
              alt=""
              className="login-logo-light size-10 object-contain"
            />
          </span>
          <span className="brand-name">BiPay</span>
        </a>

        <div className="login-story">
          <h1>
            Saldo kampus,
            <br />
            siap dipakai kapan saja.
          </h1>
          <p className="login-copy">
            Satu tempat untuk melihat uang yang tersisa, membayar di kantin, dan
            mengirim saldo ke teman sekelas.
          </p>
        </div>

        <footer className="login-footer">
          <span>© {new Date().getFullYear()} BiPay</span>
          <span>BINUS University</span>
        </footer>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-card-head">
            <h1>Welcome to BiPay</h1>
            <p className="muted">
              Masuk dengan akun kampusmu untuk cek saldo, bayar makan, atau
              kirim uang tanpa ribet.
            </p>
          </div>

          {error && (
            <div className="alert error-alert" role="alert">
              {error}
            </div>
          )}

          <form className="login-form" onSubmit={submit}>
            <div className="form-field">
              <label htmlFor="login-email">Email Kampus</label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                placeholder="nama@binus.ac.id"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Kata Sandi</label>
              <div className="password-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={17} />
                </button>
              </div>
            </div>

            <button
              className="button primary wide login-submit"
              type="submit"
              disabled={busy}
            >
              {busy && <span className="spinner" />}
              <span>{busy ? "Memverifikasi…" : "Masuk"}</span>
              <Icon name="chevron" size={16} />
            </button>
          </form>

          {isDemo && (
            <div className="demo-entry-box">
              <div className="demo-entry-divider">
                <span>atau</span>
              </div>
              <button
                type="button"
                className="button secondary wide"
                onClick={() =>
                  onLogin({
                    token: "demo-session",
                     user: DEMO_USER,
                  })
                }
              >
                <span>Akses Pratinjau Demo</span>
                <Icon name="chevron" size={16} />
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
