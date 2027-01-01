import { Brand } from "../components/Layout";
import { useState } from "react";
import { errorText } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        // Часовой пояс браузера сохраняется в профиле: по нему сервер считает повторы и «дневные» окна
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        await register({ email, password, displayName, timezone });
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <section className="poster">
        <Brand />
        <h1>
          Когда все
          <br />
          свободны<span>?</span>
        </h1>
        <p>Сверьте графики и договоритесь о встрече в общем чате.</p>
        <img src="/icons/walk.svg" alt="" />
      </section>

      <form className="card form" onSubmit={submit}>
        <h2>{mode === "login" ? "Вход" : "Регистрация"}</h2>

        {mode === "register" && (
          <label>
            Имя
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              required
            />
          </label>
        )}
        <label>
          Email
          <input
            placeholder="name@example.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Пароль{" "}
          {mode === "register" && (
            <span className="muted">(от 8 символов)</span>
          )}
          <input
            placeholder="••••••••"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            minLength={mode === "register" ? 8 : undefined}
            required
          />
        </label>

        {error && <div className="error">{error}</div>}

        <button type="submit" disabled={busy}>
          {busy
            ? "Подождите…"
            : mode === "login"
              ? "Войти"
              : "Зарегистрироваться"}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
        >
          {mode === "login"
            ? "Нет аккаунта? Зарегистрироваться"
            : "Уже есть аккаунт? Войти"}
        </button>
      </form>
    </div>
  );
}
