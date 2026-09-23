const MARK = "bionic";
const FLAG = "data-bionic";

export function bionicEmphasisCount(length: number): number {
  if (length <= 1) return length;
  if (length <= 3) return 1;
  if (length <= 5) return 2;
  return Math.ceil(length * 0.4);
}

export function splitBionicWord(word: string): { bold: string; rest: string } {
  const count = bionicEmphasisCount(word.length);
  return { bold: word.slice(0, count), rest: word.slice(count) };
}

function skipElement(element: Element | null): boolean {
  if (!element) return true;
  const tag = element.tagName;
  return (
    tag === "SCRIPT" ||
    tag === "STYLE" ||
    tag === "NOSCRIPT" ||
    element.closest("b.bionic") !== null
  );
}

export function applyBionic(doc: Document): boolean {
  const root = doc.documentElement;
  const body = doc.body;
  if (!root || !body || root.getAttribute(FLAG) === "on") return false;

  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    const text = current as Text;
    const value = text.nodeValue ?? "";
    if (value.trim() && /\p{L}/u.test(value) && !skipElement(text.parentElement)) {
      nodes.push(text);
    }
    current = walker.nextNode();
  }

  for (const text of nodes) {
    const value = text.nodeValue ?? "";
    const parent = text.parentNode;
    if (!parent) continue;
    parent.replaceChild(bionicFragment(doc, value), text);
  }

  root.setAttribute(FLAG, "on");
  return true;
}

export function clearBionic(doc: Document): boolean {
  const root = doc.documentElement;
  const body = doc.body;
  if (!root || !body || root.getAttribute(FLAG) !== "on") return false;

  for (const mark of body.querySelectorAll("b.bionic")) {
    const parent = mark.parentNode;
    if (!parent) continue;
    parent.replaceChild(doc.createTextNode(mark.textContent ?? ""), mark);
  }
  body.normalize();
  root.removeAttribute(FLAG);
  return true;
}

function bionicFragment(doc: Document, value: string): DocumentFragment {
  const fragment = doc.createDocumentFragment();
  const pattern = /\p{L}+/gu;
  let last = 0;

  for (const match of value.matchAll(pattern)) {
    const word = match[0];
    const index = match.index ?? 0;
    if (index > last) fragment.append(doc.createTextNode(value.slice(last, index)));

    const { bold, rest } = splitBionicWord(word);
    const mark = doc.createElement("b");
    mark.className = MARK;
    mark.textContent = bold;
    fragment.append(mark);
    if (rest) fragment.append(doc.createTextNode(rest));
    last = index + word.length;
  }

  if (last < value.length) fragment.append(doc.createTextNode(value.slice(last)));
  return fragment;
}
