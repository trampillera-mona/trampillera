import { createHash } from "node:crypto";

const stable = value => JSON.stringify(value, Object.keys(value || {}).sort());
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const nodeMap = snapshot => new Map((snapshot.nodes || []).map(n => [n.id, n]));
const edgeKey = e => `${e.from}->${e.to}:${e.interface || ""}`;

export function normalizeSnapshot(input, project = "unnamed") {
  const data = typeof input === "string" ? JSON.parse(input) : input;
  if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.edges || [])) {
    throw new Error("Snapshot requires nodes[] and optional edges[].");
  }
  const ids = new Set();
  const nodes = data.nodes.map(n => {
    if (!n || typeof n.id !== "string" || !n.id.trim()) throw new Error("Every node requires a non-empty string id.");
    if (ids.has(n.id)) throw new Error(`Duplicate node id: ${n.id}`);
    ids.add(n.id);
    return { id:n.id, label:String(n.label || n.id), type:String(n.type || "component"),
      version:String(n.version || "unspecified"), interfaces:Array.isArray(n.interfaces) ? n.interfaces.map(String) : [],
      dependencies:Array.isArray(n.dependencies) ? n.dependencies.map(String) : [], metadata:n.metadata || {} };
  });
  const edges = (data.edges || []).map(e => {
    if (!e || typeof e.from !== "string" || typeof e.to !== "string") throw new Error("Every edge requires from and to node ids.");
    return { from:e.from, to:e.to, interface:String(e.interface || "") };
  });
  return { schemaVersion:"0.6", project:String(data.project || project), nodes, edges };
}

export function compareSnapshots(beforeInput, afterInput) {
  const before = normalizeSnapshot(beforeInput), after = normalizeSnapshot(afterInput);
  const a=nodeMap(before), b=nodeMap(after);
  const added=[], removed=[], changed=[];
  for (const [id,node] of b) {
    if (!a.has(id)) added.push(node);
    else if (JSON.stringify(a.get(id)) !== JSON.stringify(node)) changed.push({id,before:a.get(id),after:node});
  }
  for (const [id,node] of a) if (!b.has(id)) removed.push(node);
  const ae=new Map(before.edges.map(e=>[edgeKey(e),e])), be=new Map(after.edges.map(e=>[edgeKey(e),e]));
  const addedEdges=[...be].filter(([k])=>!ae.has(k)).map(([,v])=>v);
  const removedEdges=[...ae].filter(([k])=>!be.has(k)).map(([,v])=>v);
  return { beforeHash:hash(before), afterHash:hash(after), nodes:{added,removed,changed}, edges:{added:addedEdges,removed:removedEdges} };
}

export function analyzeDependencies(input) {
  const snapshot=normalizeSnapshot(input), ids=new Set(snapshot.nodes.map(n=>n.id));
  const missing=[];
  for (const node of snapshot.nodes) for (const dependency of node.dependencies) {
    if (!ids.has(dependency)) missing.push({nodeId:node.id,dependency});
  }
  const graph=new Map(snapshot.nodes.map(n=>[n.id,n.dependencies.filter(d=>ids.has(d))]));
  const visiting=new Set(), visited=new Set(), cycles=[];
  function visit(id,path=[]) {
    if (visiting.has(id)) { const start=path.indexOf(id); cycles.push([...path.slice(start),id]); return; }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const next of graph.get(id) || []) visit(next,[...path,id]);
    visiting.delete(id); visited.add(id);
  }
  for (const id of graph.keys()) visit(id);
  return {missingDependencies:missing,cycles,acyclic:cycles.length===0,complete:missing.length===0 && cycles.length===0};
}

export function analyzeCompatibility(snapshots) {
  const all=snapshots.map(s=>normalizeSnapshot(s));
  const byId=new Map(), overlaps=[], incompatible=[];
  for (const snapshot of all) for (const node of snapshot.nodes) {
    if (byId.has(node.id)) {
      const previous=byId.get(node.id);
      overlaps.push({id:node.id,projects:[previous.project,snapshot.project]});
      const common=(previous.node.interfaces || []).filter(x=>(node.interfaces || []).includes(x));
      if (previous.node.type !== node.type || common.length===0) incompatible.push({id:node.id,projects:[previous.project,snapshot.project],reason:"Shared identifier has incompatible component type or no common declared interface."});
    } else byId.set(node.id,{project:snapshot.project,node});
  }
  return {overlaps,incompatible,heuristic:true,status:"UNVERIFIED"};
}

export function suggestMissingComponents(input) {
  const snapshot=normalizeSnapshot(input);
  const existing=new Set(snapshot.nodes.map(n=>n.type));
  const baseline=["identity","audit-log","observability","backup","access-control"];
  return baseline.filter(type=>!existing.has(type)).map(type=>({type,reason:"Common architecture capability; verify project requirements before adoption.",status:"UNVERIFIED",heuristic:true}));
}

export function createHistory() {
  const records=[];
  return {
    append(event,snapshot) {
      const normalized=normalizeSnapshot(snapshot);
      const record=Object.freeze({sequence:records.length+1,timestamp:new Date().toISOString(),event:String(event),snapshotHash:hash(normalized)});
      records.push(record); return record;
    },
    list() { return records.map(r=>({...r})); }
  };
}

export function exportReport(report) {
  return JSON.stringify(report,null,2);
}
