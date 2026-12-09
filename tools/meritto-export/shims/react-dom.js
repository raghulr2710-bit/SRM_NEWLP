// react-dom for the page code: portals aimed at <body> go into #lp instead,
// so they stay inside the scoped page styles.
import * as ReactDOM from "../../../node_modules/react-dom/index.js";

export * from "../../../node_modules/react-dom/index.js";
export default ReactDOM;

export function createPortal(children, container, key) {
  const target = typeof document !== "undefined" && container === document.body ? document.getElementById("lp") || container : container;
  return ReactDOM.createPortal(children, target, key);
}
