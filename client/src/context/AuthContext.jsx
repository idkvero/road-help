import { createContext, useContext, useMemo, useReducer } from "react";

const STORAGE_TOKEN = "token";
const STORAGE_EMAIL = "userEmail";

const decodeToken = (token) => {
  try {
    const base64 = token
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));

    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
};

const readInitialState = () => {
  const token = localStorage.getItem(STORAGE_TOKEN);

  if (!token) {
    return { token: "", email: "", role: "", isLoggedIn: false };
  }

  const payload = decodeToken(token);

  if (!payload) {
    localStorage.removeItem(STORAGE_TOKEN);

    return { token: "", email: "", role: "", isLoggedIn: false };
  }

  return {
    token,
    email: localStorage.getItem(STORAGE_EMAIL) || payload.email || "",
    role: payload.role || "",
    isLoggedIn: true,
  };
};

const initialState = readInitialState();

const reducer = (state, action) => {
  switch (action.type) {
    case "LOGIN": {
      localStorage.setItem(STORAGE_TOKEN, action.payload.token);
      localStorage.setItem(STORAGE_EMAIL, action.payload.email);

      return {
        token: action.payload.token,
        email: action.payload.email,
        role: action.payload.role,
        isLoggedIn: true,
      };
    }

    case "LOGOUT": {
      localStorage.removeItem(STORAGE_TOKEN);
      localStorage.removeItem(STORAGE_EMAIL);

      return { token: "", email: "", role: "", isLoggedIn: false };
    }

    default:
      return state;
  }
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const value = useMemo(
    () => ({
      ...state,
      isAdmin: state.role === "admin",
      login: (token, email) => {
        const payload = decodeToken(token);

        dispatch({
          type: "LOGIN",
          payload: { token, email, role: payload?.role || "" },
        });
      },
      logout: () => dispatch({ type: "LOGOUT" }),
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth используется вне AuthProvider");
  }

  return context;
};
