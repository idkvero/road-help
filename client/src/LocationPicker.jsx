import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { reverseGeocode, searchAddress } from "./geocode";

const PIN_ICON = L.divIcon({
  className: "pin",
  html: '<span class="pin__dot"></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const MINSK = [53.9006, 27.559];

function Recenter({ position, zoom, signal }) {
  const map = useMapEvents({});

  useEffect(() => {
    if (!signal) return;
    map.setView(position, zoom || 15, { animate: true });
  }, [signal]);

  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function LocationPicker({ value, onChange, onClose }) {
  const [position, setPosition] = useState(MINSK);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [centerSignal, setCenterSignal] = useState(0);

  useEffect(() => {
    const fallbackToIp = async () => {
      try {
        const response = await fetch("https://ipwho.is/");

        if (!response.ok) {
          throw new Error("ip failed");
        }

        const data = await response.json();

        if (!data.success || !data.latitude) {
          throw new Error("no coords");
        }

        setCenterSignal((value) => value + 1);
        apply(data.latitude, data.longitude, {
          cityOnly: true,
          note: "Определено приблизительно по сети: уточните точку на карте",
        });
      } catch {
        setNote("Не удалось определить местоположение: выберите точку на карте");
      }
    };

    if (!navigator.geolocation) {
      fallbackToIp();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenterSignal((value) => value + 1);
        apply(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        fallbackToIp();
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  const apply = async (lat, lng, options = {}) => {
    setPosition([lat, lng]);
    setBusy(true);
    setNote(options.note || "");

    try {
      const address = await reverseGeocode(lat, lng, {
        cityOnly: options.cityOnly,
      });

      onChange(address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } catch {
      onChange(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      setNote("Адрес не распознан, подставлены координаты");
    } finally {
      setBusy(false);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!query.trim()) return;

    setBusy(true);
    setNote("");

    try {
      const found = await searchAddress(query);

      setResults(found);

      if (found.length === 0) {
        setNote("Ничего не найдено, попробуйте иначе");
      }
    } catch {
      setNote("Не удалось выполнить поиск");
    } finally {
      setBusy(false);
    }
  };

  const pickResult = (item) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);

    setPosition([lat, lng]);
    setResults([]);
    setQuery(item.display_name);
    onChange(item.display_name);
  };

  const handleCurrent = () => {
    if (!navigator.geolocation) {
      setNote("Браузер не поддерживает геолокацию");
      return;
    }

    setBusy(true);
    setNote("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        apply(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setBusy(false);
        setNote("Не удалось получить координаты. Отметьте точку на карте");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="picker">
      <div className="picker__head">
        <h3 className="picker__title">Откуда нужна помощь</h3>
        <button className="modal__close" type="button" onClick={onClose} aria-label="Закрыть выбор места">
          ×
        </button>
      </div>

      <form className="picker__search" onSubmit={handleSearch}>
        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Адрес или ориентир"
        />
        <button className="btn btn--quiet btn--sm" type="submit" disabled={busy}>
          Найти
        </button>
        <button
          className="btn btn--quiet btn--sm"
          type="button"
          onClick={handleCurrent}
          disabled={busy}
        >
          Моё местоположение
        </button>
      </form>

      {results.length > 0 && (
        <ul className="picker__results">
          {results.map((item) => (
            <li key={item.place_id}>
              <button type="button" onClick={() => pickResult(item)}>
                {item.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="picker__map">
        <MapContainer center={position} zoom={13} scrollWheelZoom>
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker
            position={position}
            icon={PIN_ICON}
            draggable
            eventHandlers={{
              dragend(event) {
                const { lat, lng } = event.target.getLatLng();
                apply(lat, lng);
              },
            }}
          />
          <Recenter position={position} zoom={15} signal={centerSignal} />
          <ClickHandler onPick={apply} />
        </MapContainer>
      </div>

      <p className="picker__hint">
        Точку можно перетащить или нажать в другое место на карте
      </p>

      {busy && <p className="picker__note">Определяем адрес…</p>}
      {note && <p className="picker__note picker__note--warn">{note}</p>}

      <div className="picker__current">
        {value || "Место не выбрано"}
      </div>

      <div className="modal__actions">
        <button className="btn btn--amber" type="button" onClick={onClose}>
          Готово
        </button>
      </div>
    </div>
  );
}

export default LocationPicker;
