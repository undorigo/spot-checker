/** Renders the page shell. Mode switch, answer card and timeline follow in milestone M3. */
export function renderApp(root: HTMLElement): void {
  const title = document.createElement("h1");
  title.textContent = "Spot Checker";

  const status = document.createElement("p");
  status.textContent = "The app is set up. It does not check any spots yet.";

  root.replaceChildren(title, status);
}
