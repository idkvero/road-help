import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import ChatPanel from "../ChatPanel";
import "../App.css";

const STATUS_LABELS = {
  new: "Новая",
  in_progress: "В работе",
  completed: "Выполнена",
};

const STATUS_ORDER = {
  new: 0,
  in_progress: 1,
  completed: 2,
};

const formatDate = (value) =>
  new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function RequestDetailPage() {
  const { id } = useParams();
  const { isAdmin, email } = useAuth();
  const [request, setRequest] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const [detail, timeline] = await Promise.all([
          api.get(`/requests/${id}`),
          api.get(`/requests/${id}/history`),
        ]);

        if (cancelled) return;

        setRequest(detail.data);
        setHistory(
          [...timeline.data].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
          ),
        );
      } catch (err) {
        if (cancelled) return;

        setError(
          err.response?.data?.error || "Не удалось загрузить заявку",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="page">
        <main className="board">
          <div className="loading-row" role="status">
            <span className="spinner" aria-hidden="true" />
            Загрузка заявки
          </div>
        </main>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="page">
        <header className="hero">
          <div className="hero__inner">
            <h1 className="hero__title">Заявка не найдена</h1>
          </div>
        </header>
        <main className="board">
          <p className="empty">{error}</p>
          <p className="actions">
            <Link className="btn btn--light" to="/">
              К списку заявок
            </Link>
          </p>
        </main>
      </div>
    );
  }

  const progressIndex = STATUS_ORDER[request.status] ?? 0;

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

            <span className="hero__user">{email}</span>
          </div>

          <p className="hero__eyebrow">Заявка № {request.id}</p>
          <h1 className="hero__title">{request.description}</h1>
        </div>
      </header>

      <main className="board">
        <section className="card detail">
          <div className="card__head">
            <span className={`badge badge--${request.status}`}>
              {STATUS_LABELS[request.status] || request.status}
            </span>
          </div>

          <div className="detail__rows">
            <div className="detail__row">
              <span className="detail__label">Где вы находитесь</span>
              <span>{request.location}</span>
            </div>

            <div className="detail__row">
              <span className="detail__label">Телефон</span>
              <span>{request.phone || "не указан"}</span>
            </div>

            <div className="detail__row">
              <span className="detail__label">Создана</span>
              <span>{formatDate(request.createdAt)}</span>
            </div>

            {request.updatedAt && (
              <div className="detail__row">
                <span className="detail__label">Обновлена</span>
                <span>{formatDate(request.updatedAt)}</span>
              </div>
            )}
          </div>

          <div className="detail__progress" aria-hidden="true">
            {["new", "in_progress", "completed"].map((status, index) => (
              <span
                key={status}
                className={
                  index <= progressIndex
                    ? "detail__step detail__step--done"
                    : "detail__step"
                }
              />
            ))}
          </div>
        </section>

        <section className="card detail">
          <h2 className="detail__heading">История статусов</h2>

          {history.length === 0 && (
            <p className="empty__text">Записей пока нет</p>
          )}

          <ol className="timeline">
            {history.map((item) => (
              <li className="timeline__item" key={item.id}>
                <span className="timeline__dot" aria-hidden="true" />
                <div>
                  <p className="timeline__text">
                    {item.fromStatus
                      ? `${STATUS_LABELS[item.fromStatus] || item.fromStatus} → ${
                          STATUS_LABELS[item.toStatus] || item.toStatus
                        }`
                      : `Заявка создана (${STATUS_LABELS[item.toStatus] || item.toStatus})`}
                  </p>
                  <p className="timeline__meta">
                    {item.User?.email || "система"} ·{" "}
                    {formatDate(item.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="detail__actions">
          <Link className="btn btn--light" to="/">
            Ко всем заявкам
          </Link>
          <button className="btn btn--amber" onClick={() => setChatOpen(true)}>
            Обсудить в чате
          </button>
        </div>
      </main>

      {chatOpen && (
        <ChatPanel
          requestId={request.id}
          user={email || "Гость"}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  );
}

export default RequestDetailPage;
