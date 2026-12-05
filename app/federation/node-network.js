import { randomUUID } from "node:crypto";
import { normalizeTrit, TRIT } from "./ternary.js";

const ID_RE = /^[A-Z][A-Z0-9_-]{1,47}$/;
const TOPIC_RE = /^[a-z][a-z0-9._-]{1,63}$/;
const MESSAGE_ID_RE = /^[A-Za-z0-9._:-]{1,128}$/;
const MAX_PAYLOAD_BYTES = 16_384;
const MAX_TTL = 8;

const cleanList = (value, pattern, field) => {
  if (!Array.isArray(value) || value.length > 32) throw new TypeError(field + "_MUST_BE_ARRAY_MAX_32");
  const result = [...new Set(value)];
  if (result.some(item => typeof item !== "string" || !pattern.test(item))) throw new TypeError(field + "_CONTAINS_INVALID_VALUE");
  return result;
};

export function validateNodeDescriptor(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("NODE_DESCRIPTOR_MUST_BE_OBJECT");
  if (typeof input.id !== "string" || !ID_RE.test(input.id)) throw new TypeError("NODE_ID_INVALID");
  if (typeof input.role !== "string" || !/^[A-Z][A-Z0-9 _-]{1,63}$/.test(input.role)) throw new TypeError("NODE_ROLE_INVALID");
  return Object.freeze({
    id: input.id,
    role: input.role,
    publishTopics: Object.freeze(cleanList(input.publishTopics ?? [], TOPIC_RE, "PUBLISH_TOPICS")),
    subscribeTopics: Object.freeze(cleanList(input.subscribeTopics ?? [], TOPIC_RE, "SUBSCRIBE_TOPICS")),
    canRelay: input.canRelay === true,
    ternaryState: normalizeTrit(input.ternaryState ?? TRIT.UNKNOWN),
    // Identity trust requires a future signed registry; caller-supplied trust is not accepted.
    trust: "UNVERIFIED"
  });
}

export function createFederatedNodeNetwork({ maxTtl = MAX_TTL } = {}) {
  if (!Number.isInteger(maxTtl) || maxTtl < 1 || maxTtl > MAX_TTL) throw new RangeError("MAX_TTL_OUT_OF_RANGE");
  const nodes = new Map();
  const peers = new Map();
  const inboxes = new Map();

  function registerNode(descriptor) {
    const node = validateNodeDescriptor(descriptor);
    if (nodes.has(node.id)) throw new Error("NODE_ALREADY_REGISTERED");
    nodes.set(node.id, node);
    peers.set(node.id, new Set());
    inboxes.set(node.id, []);
    return node;
  }

  function connectNodes(leftId, rightId) {
    if (leftId === rightId) throw new Error("SELF_LINK_NOT_ALLOWED");
    if (!nodes.has(leftId) || !nodes.has(rightId)) throw new Error("NODE_NOT_FOUND");
    peers.get(leftId).add(rightId);
    peers.get(rightId).add(leftId);
    return { connected: true, nodes: [leftId, rightId] };
  }

  function findRoute(from, to, ttl) {
    const queue = [[from]];
    const seen = new Set([from]);
    while (queue.length) {
      const path = queue.shift();
      const current = path[path.length - 1];
      if (current === to) return path;
      if (path.length - 1 >= ttl) continue;
      for (const next of peers.get(current) || []) {
        if (seen.has(next)) continue;
        if (next !== to && !nodes.get(next).canRelay) continue;
        seen.add(next);
        queue.push([...path, next]);
      }
    }
    return null;
  }

  function routeMessage(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("MESSAGE_MUST_BE_OBJECT");
    const { from, to, topic } = input;
    if (!nodes.has(from) || !nodes.has(to)) throw new Error("NODE_NOT_FOUND");
    if (typeof topic !== "string" || !TOPIC_RE.test(topic)) throw new TypeError("TOPIC_INVALID");
    if (!nodes.get(from).publishTopics.includes(topic)) throw new Error("PUBLISH_NOT_ALLOWED");
    if (!nodes.get(to).subscribeTopics.includes(topic)) throw new Error("SUBSCRIBE_NOT_ALLOWED");
    const decision = normalizeTrit(input.decision ?? TRIT.UNKNOWN);
    const ttl = input.ttl ?? maxTtl;
    if (!Number.isInteger(ttl) || ttl < 1 || ttl > maxTtl) throw new RangeError("MESSAGE_TTL_INVALID");
    const payload = input.payload ?? {};
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new TypeError("PAYLOAD_MUST_BE_OBJECT");
    const serialized = JSON.stringify(payload);
    if (Buffer.byteLength(serialized, "utf8") > MAX_PAYLOAD_BYTES) throw new RangeError("PAYLOAD_TOO_LARGE");
    const route = findRoute(from, to, ttl);
    if (!route) return { delivered: false, reason: "NO_AUTHORIZED_ROUTE", route: [] };

    const messageId = input.messageId ?? "msg-" + randomUUID();
    if (typeof messageId !== "string" || !MESSAGE_ID_RE.test(messageId)) throw new TypeError("MESSAGE_ID_INVALID");
    const sourceRefs = Array.isArray(input.sourceRefs)
      ? input.sourceRefs.filter(x => typeof x === "string").map(x => x.slice(0, 512)).slice(0, 16)
      : [];
    const envelope = Object.freeze({
      messageId, from, to, topic, decision, payload: JSON.parse(serialized),
      sourceRefs: Object.freeze(sourceRefs),
      // A message cannot self-certify evidence; verification must come from a trusted review registry.
      evidenceStatus: "UNVERIFIED",
      claimedEvidenceStatus: input.evidenceStatus === "VERIFIED" ? "VERIFIED" : "UNVERIFIED",
      createdAt: new Date().toISOString(),
      ttl,
      route: Object.freeze(route)
    });
    inboxes.get(to).push(envelope);
    return { delivered: true, envelope };
  }

  function getInbox(nodeId) {
    if (!nodes.has(nodeId)) throw new Error("NODE_NOT_FOUND");
    return inboxes.get(nodeId).map(item => ({ ...item, payload: { ...item.payload }, route: [...item.route], sourceRefs: [...item.sourceRefs] }));
  }

  function snapshot() {
    return {
      nodes: [...nodes.values()].map(node => ({ ...node })),
      links: [...peers.entries()].flatMap(([from, targets]) => [...targets].filter(to => from < to).map(to => [from, to])),
      queuedMessages: [...inboxes.values()].reduce((sum, inbox) => sum + inbox.length, 0),
      transport: "IN_MEMORY_SIMULATION",
      externalSideEffects: false
    };
  }

  return Object.freeze({ registerNode, connectNodes, routeMessage, getInbox, snapshot });
}
