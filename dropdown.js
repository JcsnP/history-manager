// A select with our own look, and an optional search box for long lists.
// Options are { value, label, note? }. Setting .value doesn't call onChange; picking an option does.
let count = 0;

const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

export const dropdown = (root, { label, options, search = "", onChange }) => {
  const id = `dropdown${++count}`;
  let value = options[0].value;
  let matching = options;
  let active = -1; // index into `matching` of the option the arrow keys are on

  const text = make("span", { className: "dropdown-text" });
  const button = make("button", { type: "button" }, text, make("span", { className: "icon i-down" }));
  button.setAttribute("aria-haspopup", "listbox");

  const list = make("ul", { id: `${id}-list`, role: "listbox", ariaLabel: label });
  const none = make("p", { className: "dropdown-none", textContent: "No matches", hidden: true });
  const popup = make("div", { className: "dropdown-popup", hidden: true });

  let input = null;
  if (search) {
    input = make("input", { type: "text", placeholder: search, ariaLabel: search, role: "combobox", autocomplete: "off", spellcheck: false });
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "true");
    popup.append(make("div", { className: "dropdown-search" }, make("span", { className: "icon i-search" }), input));
  } else {
    list.tabIndex = -1;
  }
  popup.append(list, none);
  root.classList.add("dropdown");
  root.append(button, popup);
  const keyTarget = input ?? list; // holds focus while open

  const showValue = () => {
    const chosen = options.find((o) => o.value === value) ?? options[0];
    text.textContent = chosen.label;
    button.ariaLabel = `${label}: ${chosen.label}`;
  };

  const setActive = (index) => {
    list.children[active]?.classList.remove("active");
    active = index;
    const node = list.children[index];
    node?.classList.add("active");
    node?.scrollIntoView({ block: "nearest" });
    if (node) keyTarget.setAttribute("aria-activedescendant", node.id);
    else keyTarget.removeAttribute("aria-activedescendant");
  };

  const renderOptions = () => {
    const query = input?.value.trim().toLowerCase() ?? "";
    matching = options.filter((o) => o.label.toLowerCase().includes(query));
    active = -1;
    list.replaceChildren(
      ...matching.map((o, i) => {
        const node = make(
          "li",
          { id: `${id}-${i}`, role: "option", ariaSelected: String(o.value === value) },
          make("span", { className: "dropdown-text", textContent: o.label, title: o.label }),
        );
        if (o.note) node.append(make("span", { className: "note", textContent: o.note }));
        node.append(make("span", { className: "icon i-check" }));
        return node;
      }),
    );
    none.hidden = !!matching.length;
    const current = matching.findIndex((o) => o.value === value);
    setActive(query || current < 0 ? (matching.length ? 0 : -1) : current);
  };

  const close = (refocus = false) => {
    popup.hidden = true;
    button.ariaExpanded = "false";
    if (refocus) button.focus();
  };

  const open = () => {
    if (input) input.value = "";
    popup.hidden = false;
    button.ariaExpanded = "true";
    popup.classList.remove("end");
    popup.classList.toggle("end", popup.getBoundingClientRect().right > document.documentElement.clientWidth);
    renderOptions();
    keyTarget.focus();
  };

  const pick = (index) => {
    const chosen = matching[index];
    if (!chosen) return;
    const changed = chosen.value !== value;
    value = chosen.value;
    showValue();
    close(true);
    if (changed) onChange(value);
  };

  button.onclick = () => (popup.hidden ? open() : close());
  button.onkeydown = (event) => {
    if (popup.hidden && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      open();
    }
  };
  if (input) input.oninput = renderOptions;
  popup.onkeydown = (event) => {
    if (event.isComposing) return;
    const last = matching.length - 1;
    const moves = {
      ArrowDown: () => setActive(active >= last ? 0 : active + 1),
      ArrowUp: () => setActive(active <= 0 ? last : active - 1),
      Enter: () => pick(active),
      Escape: () => close(true),
      // In a search box these belong to the text being typed.
      ...(!input && { Home: () => setActive(0), End: () => setActive(last), " ": () => pick(active) }),
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    moves[event.key]();
  };
  // Keep focus in the search box when an option is pressed.
  popup.onmousedown = (event) => event.target !== input && event.preventDefault();
  list.onclick = ({ target }) => {
    const node = target.closest("li");
    if (node) pick([...list.children].indexOf(node));
  };
  root.addEventListener("focusout", ({ relatedTarget }) => {
    if (!popup.hidden && !root.contains(relatedTarget)) close();
  });

  close();
  showValue();
  return {
    get value() {
      return value;
    },
    set value(next) {
      value = next;
      showValue();
    },
    setOptions(next) {
      options = next;
      showValue();
      if (!popup.hidden) renderOptions();
    },
  };
};
