import { renderApp } from "./ui/app.ts";
import "./ui/style.css";

const root = document.querySelector<HTMLElement>("#app");
if (!root) {
  throw new Error("Missing #app element in index.html");
}
renderApp(root);
