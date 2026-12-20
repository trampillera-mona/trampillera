import crypto from "node:crypto";

const asyncRoute = (fn) => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const clean = (value,max=160) => typeof value === "string" ? value.trim().slice(0,max) : "";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLES = new Set(["CUSTOMER","PARTNER","BUSINESS_MANAGER","COURIER"]);
const GOOGLE_COOKIE = "nyam_google_oauth";

function passwordHash(password) {
  const salt=crypto.randomBytes(16).toString("hex");
  const hash=crypto.scryptSync(password,salt,64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}
function passwordMatches(password,stored) {
  const [scheme,salt,expectedHex]=String(stored||"").split("$");
  if(scheme!=="scrypt"||!salt||!expectedHex)return false;
  const expected=Buffer.from(expectedHex,"hex");
  const supplied=crypto.scryptSync(password,salt,expected.length);
  return expected.length===supplied.length&&crypto.timingSafeEqual(expected,supplied);
}
function startSession(req,member) {
  const now=Date.now();
  req.session={
    authenticated:true,role:"nyam_member",memberId:String(member.id),
    memberAuthVersion:Number(member.auth_version),issuedAt:now,lastSeenAt:now
  };
}
function publicMember(member) {
  return {
    id:String(member.id),email:member.email,name:member.display_name,
    role:member.role,status:member.status,emailVerified:Boolean(member.email_verified),
    createdAt:member.created_at
  };
}
function signedState(payload,secret) {
  const encoded=Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature=crypto.createHmac("sha256",secret).update(encoded).digest("base64url");
  return encoded+"."+signature;
}
function readSignedState(value,secret) {
  if(typeof value!=="string")return null;
  const [encoded,signature,...rest]=value.split(".");
  if(!encoded||!signature||rest.length)return null;
  const expected=crypto.createHmac("sha256",secret).update(encoded).digest();
  let supplied;
  try{supplied=Buffer.from(signature,"base64url")}catch{return null}
  if(expected.length!==supplied.length||!crypto.timingSafeEqual(expected,supplied))return null;
  try{
    const payload=JSON.parse(Buffer.from(encoded,"base64url").toString("utf8"));
    return payload&&Number(payload.expiresAt)>Date.now()?payload:null;
  }catch{return null}
}
function cookieValue(header,name) {
  for(const part of String(header||"").split(";")){
    const i=part.indexOf("=");
    if(i<0)continue;
    if(part.slice(0,i).trim()===name)return decodeURIComponent(part.slice(i+1).trim());
  }
  return "";
}
let jwksCache={expiresAt:0,keys:[]};
async function googleSigningKey(kid) {
  if(jwksCache.expiresAt<Date.now()||!jwksCache.keys.length){
    const response=await fetch("https://www.googleapis.com/oauth2/v3/certs",{headers:{accept:"application/json"}});
    if(!response.ok)throw new Error("Google signing keys are unavailable.");
    const body=await response.json();
    jwksCache={keys:Array.isArray(body.keys)?body.keys:[],expiresAt:Date.now()+50*60*1000};
  }
  const key=jwksCache.keys.find(item=>item.kid===kid&&item.kty==="RSA");
  if(!key)throw new Error("Google signing key was not found.");
  return crypto.createPublicKey({key,format:"jwk"});
}
async function verifyGoogleIdToken(token,{clientId,nonce}) {
  const parts=String(token||"").split(".");
  if(parts.length!==3)throw new Error("Google returned an invalid identity token.");
  const header=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8"));
  const claims=JSON.parse(Buffer.from(parts[1],"base64url").toString("utf8"));
  if(header.alg!=="RS256"||!header.kid)throw new Error("Google identity token uses an unsupported signature.");
  const key=await googleSigningKey(header.kid);
  const valid=crypto.verify("RSA-SHA256",Buffer.from(parts[0]+"."+parts[1]),key,Buffer.from(parts[2],"base64url"));
  if(!valid)throw new Error("Google identity token signature is invalid.");
  const now=Math.floor(Date.now()/1000);
  const audience=Array.isArray(claims.aud)?claims.aud:[claims.aud];
  if(!["accounts.google.com","https://accounts.google.com"].includes(claims.iss)||
     !audience.includes(clientId)||Number(claims.exp)<=now||
     Number(claims.iat)>now+60||claims.nonce!==nonce||
     claims.email_verified!==true||!claims.sub||!EMAIL.test(String(claims.email||""))){
    throw new Error("Google account claims could not be verified.");
  }
  return claims;
}
function googleRedirectUri(req) {
  return process.env.GOOGLE_OAUTH_REDIRECT_URI||
    `${req.protocol}://${req.get("host")}/api/nyam-auth/google/callback`;
}
function safeReturnPath(value) {
  const path=clean(value,300);
  return path.startsWith("/nyonya/nyam-nyam/prototype")?path:"/nyonya/nyam-nyam/prototype/#network";
}

export function createNyamAuthRouter({express,pool,sessionSecret,googleClientId="",googleClientSecret="",returnPath="/nyonya/nyam-nyam/prototype/#network"}) {
  if(!express?.Router||!pool?.query||typeof sessionSecret!=="string"||sessionSecret.length<32)
    throw new TypeError("NYAM auth requires Express, PostgreSQL and the application session secret.");
  const router=express.Router();
  const googleReady=Boolean(googleClientId&&googleClientSecret);
  const callbackPath=safeReturnPath(returnPath);
  const noStore=(req,res,next)=>{res.set("Cache-Control","no-store");next()};

  router.get("/providers",noStore,(_req,res)=>{
    res.json({emailPassword:{enabled:true},google:{enabled:googleReady},otherProviders:{enabled:false,reason:"Additional identity providers require their own verified application credentials."}});
  });

  router.post("/register",noStore,asyncRoute(async(req,res)=>{
    const name=clean(req.body?.name,100);
    const email=clean(req.body?.email,254).toLowerCase();
    const password=typeof req.body?.password==="string"?req.body.password:"";
    const requestedRole=clean(req.body?.role,32).toUpperCase()||"CUSTOMER";
    if(name.length<2||!EMAIL.test(email)||password.length<12||password.length>128||!ROLES.has(requestedRole))
      return res.status(400).json({error:"Enter a valid name and email, choose an account type, and use a password of at least 12 characters."});
    const status=requestedRole==="CUSTOMER"?"ACTIVE":"PENDING_REVIEW";
    try{
      const result=await pool.query(
        `INSERT INTO nyam_members(email,display_name,role,status,password_hash,email_verified)
         VALUES($1,$2,$3,$4,$5,FALSE)
         RETURNING id,email,display_name,role,status,email_verified,auth_version,created_at`,
        [email,name,requestedRole,status,passwordHash(password)]
      );
      const member=result.rows[0];
      startSession(req,member);
      res.status(201).json({authenticated:true,member:publicMember(member),notice:requestedRole==="CUSTOMER"?"Account created. Email ownership is not yet verified.":"Application received. This workspace stays restricted until the network team approves it."});
    }catch(error){
      if(error.code==="23505")return res.status(409).json({error:"An account with this email already exists. Try signing in."});
      throw error;
    }
  }));

  router.post("/login",noStore,asyncRoute(async(req,res)=>{
    const email=clean(req.body?.email,254).toLowerCase();
    const password=typeof req.body?.password==="string"?req.body.password:"";
    if(!EMAIL.test(email)||password.length>128)return res.status(400).json({error:"Enter a valid email and password."});
    const result=await pool.query(
      "SELECT id,email,display_name,role,status,email_verified,auth_version,created_at,password_hash FROM nyam_members WHERE email=$1",
      [email]
    );
    const member=result.rows[0];
    if(!member||!member.password_hash||!passwordMatches(password,member.password_hash))
      return res.status(401).json({error:"Email or password is incorrect."});
    if(member.status==="SUSPENDED")return res.status(403).json({error:"This account is suspended. Contact network support."});
    startSession(req,member);
    res.json({authenticated:true,member:publicMember(member),notice:member.email_verified?"Signed in.": "Signed in, but this email address has not yet been verified."});
  }));

  router.get("/me",noStore,asyncRoute(async(req,res)=>{
    if(req.session?.authenticated!==true||req.session.role!=="nyam_member"||!req.session.memberId)
      return res.json({authenticated:false});
    const result=await pool.query(
      "SELECT id,email,display_name,role,status,email_verified,auth_version,created_at FROM nyam_members WHERE id=$1",
      [req.session.memberId]
    );
    const member=result.rows[0];
    if(!member||member.status==="SUSPENDED"||Number(member.auth_version)!==Number(req.session.memberAuthVersion)){
      req.session=null;return res.json({authenticated:false});
    }
    res.json({authenticated:true,member:publicMember(member)});
  }));

  router.post("/logout",(req,res)=>{req.session=null;res.json({authenticated:false})});

  router.get("/google/start",(req,res)=>{
    if(!googleReady)return res.status(503).send("Google sign-in is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the Render service environment.");
    const state=crypto.randomBytes(32).toString("base64url");
    const nonce=crypto.randomBytes(32).toString("base64url");
    const verifier=crypto.randomBytes(48).toString("base64url");
    const challenge=crypto.createHash("sha256").update(verifier).digest("base64url");
    const transaction=signedState({state,nonce,verifier,expiresAt:Date.now()+10*60*1000},sessionSecret);
    res.cookie(GOOGLE_COOKIE,transaction,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/api/nyam-auth/google",maxAge:10*60*1000});
    const url=new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search=new URLSearchParams({
      client_id:googleClientId,redirect_uri:googleRedirectUri(req),response_type:"code",
      scope:"openid email profile",state,nonce,code_challenge:challenge,code_challenge_method:"S256",
      prompt:"select_account"
    }).toString();
    res.redirect(url.toString());
  });

  router.get("/google/callback",asyncRoute(async(req,res)=>{
    const transaction=readSignedState(cookieValue(req.headers.cookie,GOOGLE_COOKIE),sessionSecret);
    res.clearCookie(GOOGLE_COOKIE,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/api/nyam-auth/google"});
    const fail=(reason)=>res.redirect(callbackPath+(callbackPath.includes("?")?"&":"?")+"auth_error="+encodeURIComponent(reason));
    if(!googleReady)return fail("google_not_configured");
    if(!transaction||!req.query?.state||req.query.state!==transaction.state||!req.query?.code)
      return fail("google_state_invalid");
    const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{
      method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},
      body:new URLSearchParams({
        code:String(req.query.code),client_id:googleClientId,client_secret:googleClientSecret,
        redirect_uri:googleRedirectUri(req),grant_type:"authorization_code",code_verifier:transaction.verifier
      })
    });
    if(!tokenResponse.ok)return fail("google_token_exchange_failed");
    const tokenBody=await tokenResponse.json();
    const claims=await verifyGoogleIdToken(tokenBody.id_token,{clientId:googleClientId,nonce:transaction.nonce});
    const email=String(claims.email).toLowerCase();
    const displayName=clean(claims.name||email.split("@")[0],100);
    const result=await pool.query(
      `INSERT INTO nyam_members(email,display_name,role,status,google_sub,email_verified)
       VALUES($1,$2,'CUSTOMER','ACTIVE',$3,TRUE)
       ON CONFLICT(email) DO UPDATE SET
         google_sub=COALESCE(nyam_members.google_sub,EXCLUDED.google_sub),
         email_verified=TRUE,
         display_name=CASE WHEN nyam_members.display_name='' THEN EXCLUDED.display_name ELSE nyam_members.display_name END,
         updated_at=NOW()
       WHERE nyam_members.google_sub IS NULL OR nyam_members.google_sub=EXCLUDED.google_sub
       RETURNING id,email,display_name,role,status,email_verified,auth_version,created_at`,
      [email,displayName,String(claims.sub)]
    );
    if(!result.rowCount)return fail("google_account_link_conflict");
    startSession(req,result.rows[0]);
    res.redirect(callbackPath);
  }));

  return router;
}
