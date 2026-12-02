const escapeXml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"
}[char]));

const STOP = new Set(["about","after","amid","among","and","are","from","into","over","that","the","their","this","with","will","serbia","balkans","western"]);

export function visualSearchTerms(title, category = "") {
  const words = String(title || "").normalize("NFKD").replace(/[^\p{L}\p{N}\s-]/gu," ")
    .split(/\s+/).map(x=>x.toLowerCase()).filter(x=>x.length>3&&!STOP.has(x));
  const unique = [...new Set(words)].slice(0,7);
  return unique.length ? unique.join(" ") : String(category || "industry technology").replace(/-/g," ");
}

export function isReusableCommonsLicense(value = "") {
  const license = String(value).replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").trim().toLowerCase();
  if (/non.?commercial|\bnc\b|no.?derivatives|\bnd\b|fair use|all rights reserved/.test(license)) return false;
  return /creative commons zero|\bcc0\b|public domain|\bcc by(?:-|\s)|\bcc by-sa(?:-|\s)/.test(license);
}

export function selectCommonsImage(pages, storyTitle) {
  const tokens = new Set(visualSearchTerms(storyTitle).split(/\s+/).filter(x=>x.length>3));
  const candidates = [];
  for (const page of Object.values(pages || {})) {
    const info = page.imageinfo?.[0];
    const meta = info?.extmetadata || {};
    const license = meta.LicenseShortName?.value || "";
    if (!info?.thumburl || !info?.descriptionurl || !isReusableCommonsLicense(license)) continue;
    let thumb, description;
    try { thumb=new URL(info.thumburl); description=new URL(info.descriptionurl); } catch { continue; }
    if (thumb.protocol!=="https:" || description.protocol!=="https:") continue;
    const imageTitle = String(page.title || "").replace(/^File:/i,"").toLowerCase();
    const score = [...tokens].filter(token=>imageTitle.includes(token)).length;
    if (score < 1) continue;
    candidates.push({
      imageUrl:info.thumburl,
      sourceUrl:info.descriptionurl || "",
      credit:String(meta.Artist?.value || meta.Credit?.value || "Wikimedia Commons").replace(/<[^>]*>/g," ").slice(0,500),
      license:String(license).slice(0,120),
      licenseUrl:String(meta.LicenseUrl?.value || "").slice(0,500),
      title:imageTitle,
      score
    });
  }
  candidates.sort((a,b)=>b.score-a.score);
  return candidates[0] || null;
}

export function buildEditorialVisualSvg({title="",category="international-events",region="BALKANS"} = {}) {
  const safeTitle=escapeXml(String(title).slice(0,180));
  const safeCategory=escapeXml(String(category).replace(/-/g," ").toUpperCase().slice(0,48));
  const safeRegion=escapeXml(String(region).toUpperCase().slice(0,32));
  const motifs={
    "aerospace-space":'<path d="M650 120 L780 410 L650 700 L520 410 Z" fill="none" stroke="#7bd9e8" stroke-width="3"/><circle cx="650" cy="410" r="112" fill="none" stroke="#7bd9e8" stroke-opacity=".55"/><path d="M300 540 Q650 180 1000 540" fill="none" stroke="#7bd9e8" stroke-opacity=".4" stroke-width="2"/>',
    "maritime-shipbuilding":'<path d="M250 440 L1050 440 L940 560 L390 560 Z" fill="#4ca7b5" fill-opacity=".22" stroke="#7bd9e8" stroke-width="3"/><path d="M650 180 V440 M650 230 L850 400 H650 Z" fill="none" stroke="#7bd9e8" stroke-width="3"/><path d="M180 620 Q300 590 420 620 T660 620 T900 620 T1120 620" fill="none" stroke="#7bd9e8" stroke-opacity=".5" stroke-width="3"/>',
    "energy-infrastructure":'<path d="M650 150 L510 430 H630 L550 690 L820 360 H690 L770 150 Z" fill="#e6b76f" fill-opacity=".18" stroke="#e6b76f" stroke-width="3"/><circle cx="650" cy="410" r="250" fill="none" stroke="#e6b76f" stroke-opacity=".35"/>',
    "industrial-production":'<path d="M300 600 V380 L470 470 V350 L650 455 V300 L900 440 V600 Z" fill="#e6b76f" fill-opacity=".14" stroke="#e6b76f" stroke-width="3"/><path d="M390 380 V220 H480 V430 M710 300 V160 H790 V380" fill="none" stroke="#7bd9e8" stroke-width="3"/><path d="M350 650 H950" stroke="#7bd9e8" stroke-opacity=".5" stroke-width="3"/>',
    "defence-technology":'<circle cx="650" cy="410" r="235" fill="none" stroke="#7bd9e8" stroke-opacity=".55" stroke-width="3"/><circle cx="650" cy="410" r="145" fill="none" stroke="#7bd9e8" stroke-opacity=".35" stroke-width="2"/><path d="M650 160 V660 M400 410 H900 M480 240 L820 580 M820 240 L480 580" stroke="#7bd9e8" stroke-opacity=".25" stroke-width="2"/><circle cx="650" cy="410" r="14" fill="#e6b76f"/>',
    "electronics-robotics":'<rect x="450" y="210" width="400" height="400" rx="24" fill="none" stroke="#7bd9e8" stroke-width="3"/><path d="M520 300 H780 V520 H520 Z M650 300 V220 M650 520 V600 M520 410 H440 M780 410 H860" fill="none" stroke="#7bd9e8" stroke-width="3"/><circle cx="650" cy="410" r="52" fill="#7bd9e8" fill-opacity=".15" stroke="#e6b76f" stroke-width="3"/>',
    "research-innovation":'<circle cx="650" cy="400" r="95" fill="none" stroke="#7bd9e8" stroke-width="3"/><ellipse cx="650" cy="400" rx="260" ry="95" fill="none" stroke="#7bd9e8" stroke-opacity=".6" stroke-width="2" transform="rotate(-32 650 400)"/><ellipse cx="650" cy="400" rx="260" ry="95" fill="none" stroke="#e6b76f" stroke-opacity=".6" stroke-width="2" transform="rotate(32 650 400)"/><circle cx="650" cy="400" r="18" fill="#e6b76f"/>'
  };
  const motif=motifs[category] || '<circle cx="650" cy="400" r="210" fill="none" stroke="#7bd9e8" stroke-opacity=".45" stroke-width="3"/><path d="M350 400 H950 M650 150 V650" stroke="#7bd9e8" stroke-opacity=".3" stroke-width="2"/><circle cx="650" cy="400" r="85" fill="#7bd9e8" fill-opacity=".12" stroke="#e6b76f" stroke-width="3"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-labelledby="t d"><title id="t">'+safeTitle+'</title><desc id="d">Generated editorial illustration, not a documentary photograph.</desc><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#101e2b"/><stop offset="1" stop-color="#071019"/></linearGradient><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#7bd9e8" stroke-opacity=".07"/></pattern></defs><rect width="1200" height="675" fill="url(#bg)"/><rect width="1200" height="675" fill="url(#grid)"/><g>'+motif+'</g><path d="M60 70 H1140" stroke="#e6b76f" stroke-opacity=".55"/><text x="60" y="52" fill="#7bd9e8" font-family="Arial,sans-serif" font-size="17" letter-spacing="5">TRAMPILLERA MEDIA  /  '+safeRegion+'</text><text x="60" y="590" fill="#e8eef2" font-family="Arial,sans-serif" font-size="27" font-weight="700">'+safeTitle+'</text><text x="60" y="630" fill="#e6b76f" font-family="Arial,sans-serif" font-size="15" letter-spacing="3">'+safeCategory+'  ·  GENERATED EDITORIAL ILLUSTRATION · NOT A PHOTOGRAPH</text></svg>';
}
