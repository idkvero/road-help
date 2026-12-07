import { Navigate, useLocation, useNavigate } from "react-router-dom";
import LoginForm from "../LoginForm";
import { useAuth } from "../context/AuthContext";
import "../App.css";

function LoginPage() {
  const { isLoggedIn, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from || "/";

  if (isLoggedIn) {
    return <Navigate to={from} replace />;
  }

  const handleLogin = (token, email) => {
    login(token, email);
    navigate(from, { replace: true });
  };

  return (
    <div className="page">
      <header className="hero">
        <div className="hero__stripes" aria-hidden="true" />

        <div className="hero__inner">
          <div className="hero__top">
            <div className="brand">
              <span className="brand__mark" aria-hidden="true">
                RH
              </span>
              <span className="brand__name">Road Help</span>
            </div>
          </div>

          <h1 className="hero__title">
            Сервис для эвакуации и помощи на дорогах
          </h1>

          <p className="hero__lead">
            Войдите, чтобы оставить заявку и следить за её статусом.
          </p>
        </div>
      </header>

      <main className="container">
        <section className="modal modal--inline" role="dialog" aria-labelledby="login-title">
          <div className="modal__head">
            <h2 className="modal__title" id="login-title">
              Вход в систему
            </h2>
          </div>

          <LoginForm onLogin={handleLogin} />
        </section>
      </main>
    </div>
  );
}

export default LoginPage;
