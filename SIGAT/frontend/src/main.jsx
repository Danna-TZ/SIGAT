
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

import { inicializarBaseDatos } from "./services/dbService";
import { AuthProvider } from "./context/AuthContext";

inicializarBaseDatos();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);


