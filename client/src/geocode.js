import { useEffect, useState } from "react";

const NOMINATIM = "https://nominatim.openstreetmap.org";

export const formatAddress = (data, options = {}) => {
  const address = data.address || {};
  const city = address.city || address.town || address.village;

  if (options.cityOnly) {
    return city || data.display_name || "";
  }

  const street = [address.road, address.house_number]
    .filter(Boolean)
    .join(", ");
  const parts = [city, street].filter(Boolean);

  return parts.length > 0 ? parts.join(", ") : data.display_name || "";
};

export const reverseGeocode = async (latitude, longitude, options = {}) => {
  const response = await fetch(
    `${NOMINATIM}/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=ru`,
  );

  if (!response.ok) {
    throw new Error("reverse failed");
  }

  const data = await response.json();

  return formatAddress(data, options);
};

export const searchAddress = async (query) => {
  const response = await fetch(
    `${NOMINATIM}/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=ru`,
  );

  if (!response.ok) {
    throw new Error("search failed");
  }

  return response.json();
};
