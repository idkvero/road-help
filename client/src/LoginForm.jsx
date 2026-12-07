import { useState } from "react";
import { login, register } from "./api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginForm({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setErrors({});
    setFormError("");
  };

  const validate = () => {
    const next = {};

    if (!email.trim()) {
      next.email = "Укажите email";
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = "Email указан некорректно: например, name@mail.com";
    }

    if (!password) {
      next.password = "Укажите пароль";
    } else if (isRegister && password.length < 6) {
      next.password = "Пароль должен содержать минимум 6 символов";
    }

    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const next = validate();
    setErrors(next);

    if (Object.keys(next).length > 0) {
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        await register(email.trim(), password);
      }

      const response = await login(email.trim(), password);

      onLogin(response.data.token, email.trim());
    } catch (err) {
      if (!err.response) {
        setFormError("Не удалось связаться с сервисом. Попробуйте ещё раз");
        return;
      }

      const message =
        err.response.data && err.response.data.error
          ? err.response.data.error
          : "Не удалось выполнить действие";

      if (err.response.status === 409) {
        setErrors({ email: message });
      } else if (err.response.status === 401) {
        setFormError("Неверный email или пароль");
      } else {
        setFormError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="modal__body" onSubmit={handleSubmit} noValidate>
      <p className="modal__switch">
        {isRegister
          ? "Создайте аккаунт, чтобы оставлять заявки и следить за их статусом."
          : "Войдите, чтобы оставлять заявки и следить за их статусом."}
      </p>

      <label className="field">
        <span className="field__label">Email</span>
        <input
          className={errors.email ? "input input--invalid" : "input"}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);

            if (errors.email) {
              setErrors((prev) => ({ ...prev, email: undefined }));
              setFormError("");
            }
          }}
          autoComplete="username"
        />
        {errors.email && <span className="field__error">{errors.email}</span>}
      </label>

      <label className="field">
        <span className="field__label">Пароль</span>
        <input
          className={errors.password ? "input input--invalid" : "input"}
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);

            if (errors.password) {
              setErrors((prev) => ({ ...prev, password: undefined }));
              setFormError("");
            }
          }}
          autoComplete={isRegister ? "new-password" : "current-password"}
        />
        {errors.password && (
          <span className="field__error">{errors.password}</span>
        )}
        {isRegister && !errors.password && (
          <span className="field__hint">Минимум 6 символов</span>
        )}
      </label>

      {formError && (
        <p className="modal__error" role="alert">
          {formError}
        </p>
      )}

      <div className="modal__actions">
        <button
          className="btn btn--amber btn--wide"
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Проверяем…"
            : isRegister
              ? "Зарегистрироваться"
              : "Войти"}
        </button>
      </div>

      <button className="modal__link" type="button" onClick={switchMode}>
        {isRegister
          ? "Уже есть аккаунт? Войти"
          : "Нет аккаунт? Зарегистрироваться"}
      </button>
    </form>
  );
}

export default LoginForm;
