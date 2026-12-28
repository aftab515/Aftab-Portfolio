import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/saira";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/atkinson-hyperlegible-mono";
import "./index.css";
import "./notes.css";
import Notes from "./Notes";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Notes />
  </React.StrictMode>
);
