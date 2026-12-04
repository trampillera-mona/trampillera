const SHA256_K = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
];

function hash(value) {
  const source = new TextEncoder().encode(JSON.stringify(value));
  const paddedLength = Math.ceil((source.length + 9) / 64) * 64;
  const bytes = new Uint8Array(paddedLength);
  bytes.set(source);
  bytes[source.length] = 0x80;
  const bitLength = BigInt(source.length) * 8n;
  for (let i = 0; i < 8; i++) bytes[paddedLength - 1 - i] = Number((bitLength >> BigInt(i * 8)) & 0xffn);

  const state = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const words = new Uint32Array(64);
  const rotate = (x,n) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      words[i] = ((bytes[j] << 24) | (bytes[j+1] << 16) | (bytes[j+2] << 8) | bytes[j+3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const x = words[i-15], y = words[i-2];
      const s0 = rotate(x,7) ^ rotate(x,18) ^ (x >>> 3);
      const s1 = rotate(y,17) ^ rotate(y,19) ^ (y >>> 10);
      words[i] = (words[i-16] + s0 + words[i-7] + s1) >>> 0;
    }

    let [a,b,c,d,e,f,g,h] = state;
    for (let i = 0; i < 64; i++) {
      const sum1 = rotate(e,6) ^ rotate(e,11) ^ rotate(e,25);
      const choice = (e & f) ^ (~e & g);
      const t1 = (h + sum1 + choice + SHA256_K[i] + words[i]) >>> 0;
      const sum0 = rotate(a,2) ^ rotate(a,13) ^ rotate(a,22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (sum0 + majority) >>> 0;
      h=g; g=f; f=e; e=(d+t1)>>>0; d=c; c=b; b=a; a=(t1+t2)>>>0;
    }
    state[0]=(state[0]+a)>>>0; state[1]=(state[1]+b)>>>0;
    state[2]=(state[2]+c)>>>0; state[3]=(state[3]+d)>>>0;
    state[4]=(state[4]+e)>>>0; state[5]=(state[5]+f)>>>0;
    state[6]=(state[6]+g)>>>0; state[7]=(state[7]+h)>>>0;
  }
  return [...state].map(part => part.toString(16).padStart(8,"0")).join("");
}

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


const DIMENSION_ORIENTATIONS = [
  [0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]
];

/**
 * Metadata-only cartridge envelope check.
 * Dimensions must be measured from the source 3D mesh and expressed in mm.
 * This does not replace collision, connector, latch, thermal or physical tests.
 */
export function analyzeModuleFit(input, bayId) {
  const snapshot = normalizeSnapshot(input);
  const bay = snapshot.nodes.find(node => node.id === bayId);
  if (!bay) throw new Error(`Unknown module bay: ${bayId}`);
  const envelope = bay.metadata?.envelopeDimensionsMm || bay.metadata?.innerDimensionsMm;
  if (!Array.isArray(envelope) || envelope.length !== 3 || envelope.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new Error(`Module bay ${bayId} requires positive envelopeDimensionsMm [x,y,z].`);
  }
  const clearance = bay.metadata?.clearancePerSideMm ?? 0;
  const clearances = Array.isArray(clearance) ? clearance : [clearance,clearance,clearance];
  if (clearances.length !== 3 || clearances.some(value => !Number.isFinite(value) || value < 0)) {
    throw new Error(`Module bay ${bayId} has invalid clearancePerSideMm.`);
  }
  const usable = envelope.map((value,index) => value - 2 * clearances[index]);
  if (usable.some(value => value <= 0)) throw new Error(`Module bay ${bayId} has no usable envelope after clearance.`);
  const modules = snapshot.nodes.filter(node => node.metadata?.cartridge === true).map(node => {
    const dimensions = node.metadata?.dimensionsMm;
    if (!Array.isArray(dimensions) || dimensions.length !== 3 || dimensions.some(value => !Number.isFinite(value) || value <= 0)) {
      return {id:node.id,status:"UNKNOWN",reason:"Measured dimensionsMm are missing from the 3D mesh metadata."};
    }
    const orientation = DIMENSION_ORIENTATIONS.find(order =>
      order.every((sourceAxis,targetAxis) => dimensions[sourceAxis] <= usable[targetAxis])
    );
    return orientation
      ? {id:node.id,status:"FITS_DECLARED_ENVELOPE",orientation:orientation.map(index=>["x","y","z"][index]),dimensionsMm:dimensions,usableDimensionsMm:usable}
      : {id:node.id,status:"DOES_NOT_FIT_DECLARED_ENVELOPE",dimensionsMm:dimensions,usableDimensionsMm:usable};
  });
  return {
    status:"METADATA_CHECK_ONLY",
    bayId,
    declaredEnvelopeDimensionsMm:envelope,
    clearancePerSideMm:clearances,
    usableDimensionsMm:usable,
    modules,
    limitations:["Not a 3D mesh collision test.","A declared Three.js BoxGeometry envelope is not proof of physical internal clearance.","Connector, latch, cable, thermal and material clearances are not evaluated.","FIT status only means the supplied dimensions fit the declared rectangular envelope."]
  };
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
