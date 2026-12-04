const REALITY_CLASSES = new Set([
  "REAL_EXISTING", "PHYSICAL_PROJECT", "DIGITAL_ASSET", "LEGAL_JURISDICTION",
  "TERRITORY", "RESEARCH_HYPOTHESIS", "FICTIONAL_OR_THEORETICAL"
]);
const EXECUTION_STATUSES = new Set([
  "DESIGNED", "REGISTERED", "CONNECTED", "CONFORMANCE_PASSED",
  "FUNCTION_VERIFIED", "PERFORMANCE_VERIFIED", "FAILED", "UNVERIFIED", "SIMULATION_ONLY"
]);
const slug = value => String(value ?? "").normalize("NFKD").toLowerCase()
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const norm = value => slug(value).replace(/\s+/g, " ");

export function parseArchitectureJSON(input) {
  const data = typeof input === "string" ? JSON.parse(input) : input;
  if (!data || typeof data !== "object" || !Array.isArray(data.roots)) {
    throw new Error('Expected an object with a "roots" array.');
  }
  return normalizeArchitecture(data);
}

export function parseOutline(input, title = "Imported architecture") {
  const lines = String(input).split(/\r?\n/);
  const roots = [];
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const match = raw.match(/^(\s*)(?:[-*+]\s+)?(.+?)\s*$/);
    if (!match) throw new Error(`Line ${i + 1}: expected an indented outline item.`);
    const indent = match[1].replace(/\t/g, "  ").length;
    const label = match[2].trim();
    if (/^(mindmap|root\s*\(\()/i.test(label)) continue;
    const node = { label, children: [], realityClass: inferReality(label) };
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    if (!stack.length) roots.push(node);
    else stack[stack.length - 1].node.children.push(node);
    stack.push({ indent, node });
  }
  if (!roots.length) throw new Error("No outline nodes found.");
  return normalizeArchitecture({ title, roots, sourceFormat: "indented-markdown" });
}

export function inferReality(label) {
  const s = norm(label);
  if (/wormhole|multiverse|quantum reality|parallel dimension|fractal world|space time|квантов|мультиверс|червоточ|межпространств/.test(s))
    return "FICTIONAL_OR_THEORETICAL";
  if (/research|hypothesis|future|prospective|planned|concept|proposed|перспектив|гипотез|проектируем|будущ/.test(s))
    return "RESEARCH_HYPOTHESIS";
  if (/nft|virtual land|vr |virtual real estate|digital twin|token|метавселен|виртуальн|цифровой двойник/.test(s))
    return "DIGITAL_ASSET";
  if (/country|state|jurisdiction|legal framework|юрисдикц|государств|страна/.test(s))
    return "LEGAL_JURISDICTION";
  if (/territor|greenland|guam|puerto rico|hong kong|macau|гренланд|территор/.test(s))
    return "TERRITORY";
  if (/property|building|apartment|hotel|station|tunnel|mine|farm|platform|real estate|квартир|здан|отел|станци|тоннел|шахт|ферм|платформ|недвижим/.test(s))
    return "REAL_EXISTING";
  return "UNVERIFIED";
}

function normalizeNode(node, path, index) {
  if (!node || typeof node !== "object" || typeof node.label !== "string" || !node.label.trim())
    throw new Error(`Invalid node at ${path}: each node needs a non-empty label.`);
  const realityClass = REALITY_CLASSES.has(node.realityClass) ? node.realityClass : inferReality(node.label);
  const children = node.children ?? [];
  if (!Array.isArray(children)) throw new Error(`Invalid children at ${path}/${node.label}.`);
  return {
    id: node.id || `${path}-${index + 1}`,
    label: node.label.trim(),
    canonicalKey: norm(node.canonicalKey || node.label),
    realityClass,
    status: EXECUTION_STATUSES.has(node.status) ? node.status : "UNVERIFIED",
    source: node.source || "user-import",
    notes: node.notes || "",
    children: children.map((child, i) => normalizeNode(child, `${path}-${index + 1}`, i))
  };
}

export function normalizeArchitecture(data) {
  if (!data || !Array.isArray(data.roots)) throw new Error('Expected a "roots" array.');
  return {
    schemaVersion: "0.5",
    title: String(data.title || "Untitled architecture"),
    sourceFormat: data.sourceFormat || "json",
    roots: data.roots.map((node, i) => normalizeNode(node, "root", i))
  };
}

export function flattenTree(architecture) {
  const out = [];
  const walk = (node, parent = null, depth = 0) => {
    out.push({ ...node, parentId: parent?.id ?? null, depth });
    node.children.forEach(child => walk(child, node, depth + 1));
  };
  architecture.roots.forEach(root => walk(root));
  return out;
}

export function analyzeArchitecture(architecture) {
  const nodes = flattenTree(normalizeArchitecture(architecture));
  const exact = new Map();
  const fuzzy = [];
  const byKey = new Map();
  const findings = [];
  for (const node of nodes) {
    const key = node.canonicalKey;
    if (exact.has(key)) {
      const first = exact.get(key);
      findings.push({ severity: "warning", code: "EXACT_DUPLICATE", title: "Exact duplicate label", nodes: [first.id, node.id], message: `"${node.label}" appears more than once. Consider linking the records while preserving their sources.` });
    } else exact.set(key, node);
    if (byKey.has(key)) byKey.get(key).push(node); else byKey.set(key, [node]);
  }
  const unique = [...byKey.keys()];
  const tokenSimilarity = (left, right) => {
    const a = left.split(" ").map(token => token.endsWith("ies") ? token.slice(0, -3) + "y" : token.endsWith("s") && token.length > 3 ? token.slice(0, -1) : token);
    const b = right.split(" ").map(token => token.endsWith("ies") ? token.slice(0, -3) + "y" : token.endsWith("s") && token.length > 3 ? token.slice(0, -1) : token);
    const setA = new Set(a), setB = new Set(b);
    const intersection = [...setA].filter(token => setB.has(token)).length;
    return intersection / Math.max(1, new Set([...setA, ...setB]).size);
  };
  for (let i = 0; i < unique.length; i++) for (let j = i + 1; j < unique.length; j++) {
    const a = unique[i], b = unique[j];
    const similarity = tokenSimilarity(a, b);
    if (a.length > 4 && b.length > 4 && similarity >= 0.75) {
      fuzzy.push([a,b]);
      findings.push({ severity: "info", code: "NEAR_DUPLICATE", title: "Possible near-duplicate", message: `"${a}" and "${b}" have similar wording (${Math.round(similarity * 100)}% token overlap). Human review required.` });
    }
  }
  const rootLabels = nodes.filter(n => n.depth === 0).map(n => n.label);
  if (architecture.title.toLowerCase().includes("195") || rootLabels.some(x => /195 countries/i.test(x))) {
    findings.push({ severity: "warning", code: "COUNT_STANDARD", title: "Country-count standard required", message: "Declare the counting convention. UN membership, observer states, and partially recognized entities are not interchangeable." });
  }
  for (const node of nodes) {
    if (/embassy|посольств/i.test(node.label)) findings.push({ severity: "warning", code: "EXTRATERRITORIALITY", title: "Embassy classification review", nodes: [node.id], message: "An embassy is not sovereign territory of the sending state; model diplomatic premises and jurisdiction separately." });
    if (/token|nft/i.test(node.label)) findings.push({ severity: "warning", code: "TOKEN_OWNERSHIP", title: "Token is not proof of title", nodes: [node.id], message: "A token or NFT does not by itself establish legal ownership of physical property." });
    if (/wormhole|multiverse|quantum reality|квантов|червоточ/i.test(node.label) && node.realityClass !== "FICTIONAL_OR_THEORETICAL" && node.realityClass !== "RESEARCH_HYPOTHESIS")
      findings.push({ severity: "error", code: "REALITY_CLASS_CONFLICT", title: "Research concept classified as real", nodes: [node.id], message: "Move this item into a research or theoretical layer; do not register it as a real property asset." });
  }
  const counts = { roots: architecture.roots.length, nodes: nodes.length, modules: architecture.roots.reduce((n, r) => n + (r.children.length ? 1 : 0), 0) };
  return {
    title: architecture.title, counts, findings,
    summary: {
      errors: findings.filter(f => f.severity === "error").length,
      warnings: findings.filter(f => f.severity === "warning").length,
      info: findings.filter(f => f.severity === "info").length,
      unverifiedNodes: nodes.filter(n => n.status === "UNVERIFIED").length,
      realityClasses: Object.fromEntries([...REALITY_CLASSES, "UNVERIFIED"].map(c => [c, nodes.filter(n => n.realityClass === c || (c === "UNVERIFIED" && !REALITY_CLASSES.has(n.realityClass))).length]))
    },
    limitations: ["No legal advice or title verification", "No external registry/source verification", "No live API or integration test", "No quantum execution or blockchain transaction", "Heuristic duplicate detection requires human review"]
  };
}

export function validateContracts(contracts = []) {
  return contracts.map((contract, index) => ({
    id: contract.id || `contract-${index + 1}`,
    status: contract.producerType && contract.consumerType && contract.producerType === contract.consumerType ? "CONFORMANCE_PASSED" : "UNVERIFIED",
    evidence: "Static metadata comparison only; no runtime connection was attempted."
  }));
}
