import savedPortfolio from "../portfolio.json";
import "./style.css";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, FileText, ImagePlus, Camera, Menu, Plus, Trash2, Upload, X } from "lucide-react";
import { experienceLinks, folders, initialPortfolio, type Experience, type ExperienceCategory, type FolderImage, type ImageCrop, type Media, type PartnerBrand, type Portfolio, type Project, type ProjectFolder, type TeamMember } from "./portfolio";

const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const copy = (x: Portfolio): Portfolio => JSON.parse(JSON.stringify(x));
function safeUrl(value: string) { try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; } }
type LinkTarget = "_self" | "_blank";

function cropStyle(crop?: ImageCrop): React.CSSProperties | undefined {
  if (!crop) return undefined;
  const position = `${crop.x}% ${crop.y}%`;
  return {objectFit: crop.fit ?? "cover", objectPosition: position, transformOrigin: position, transform: `scale(${crop.zoom / 100})`};
}

function ImageCropEditor({media, crop, label, hero = false, portrait = false, onChange}: {media: Media; crop?: ImageCrop; label: string; hero?: boolean; portrait?: boolean; onChange: (crop: ImageCrop) => void}) {
  const drag = useRef<{id: number; x: number; y: number; width: number; height: number; crop: ImageCrop} | null>(null);
  if (media?.kind !== "image") return null;
  const initial: ImageCrop = {x: 50, y: hero ? 58 : 50, zoom: 100, fit: hero ? "cover" : "contain"};
  const current = crop ?? initial;
  const limit = (value: number) => Math.min(100, Math.max(0, Math.round(value)));
  return <div className="crop-editor" role="group" aria-label={`Recadrer ${label}`}>
    <div className="crop-head"><strong>Recadrer l’image</strong><button type="button" onClick={()=>onChange(initial)}>Réinitialiser</button></div>
    <p>Déplace l’image ou utilise les curseurs pour ajuster le cadrage.</p>
    <label className="crop-fit">Affichage de l’image<select value={current.fit ?? "cover"} onChange={e=>onChange({...current,fit:e.target.value === "contain" ? "contain" : "cover",x:50,y:50,zoom:100})}><option value="cover">Remplir le cadre</option><option value="contain">Afficher l’image entière</option></select></label>
    <div className={`crop-preview${hero ? " crop-preview-hero" : portrait ? " crop-preview-person" : ""}`} role="img" aria-label={`Aperçu du cadrage : ${label}`}
      onPointerDown={e=>{if(e.button !== 0) return; const rect=e.currentTarget.getBoundingClientRect(); drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,width:rect.width,height:rect.height,crop:current}; e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{const start=drag.current;if(!start || start.id!==e.pointerId)return;onChange({...start.crop,x:limit(start.crop.x-(e.clientX-start.x)/start.width*100),y:limit(start.crop.y-(e.clientY-start.y)/start.height*100)});}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}>
      {!hero && <img className="crop-backdrop" src={media.url} alt="" draggable={false} aria-hidden="true"/>}<img className="crop-main" src={media.url} alt="" draggable={false} style={cropStyle(current)}/>
    </div>
    <div className="crop-controls">
      <label>Position horizontale<input className="crop-slider" type="range" min="0" max="100" value={current.x} aria-label={`Position horizontale : ${label}`} onChange={e=>onChange({...current,x:Number(e.target.value)})}/></label>
      <label>Position verticale<input className="crop-slider" type="range" min="0" max="100" value={current.y} aria-label={`Position verticale : ${label}`} onChange={e=>onChange({...current,y:Number(e.target.value)})}/></label>
      <label>Zoom <span>{current.zoom} %</span><input className="crop-slider" type="range" min="100" max="250" step="5" value={current.zoom} aria-label={`Zoom : ${label}`} onChange={e=>onChange({...current,zoom:Number(e.target.value)})}/></label>
    </div>
  </div>;
}
function contactHref(value: string) {
  const clean=value.trim();
  const email=clean.replace(/^mailto:/i, "");
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return `mailto:${email}`;
  const phone=clean.replace(/^tel:/i, "").replace(/[\s().-]/g, "");
  if (/^\+?\d{6,15}$/.test(phone)) return `tel:${phone}`;
  return safeUrl(clean);
}

function ProjectCard({item, index, total, instagram, editable, linkTarget, onEdit}: {item: Project; index: number; total: number; instagram: string; editable: boolean; linkTarget: LinkTarget; onEdit:()=>void}) {
  const href = item.video?.kind === "video" ? item.video.url : safeUrl(item.videoUrl || "") || (item.media?.kind === "video" ? item.media.url : "") || (item.id === "project-1" ? safeUrl(instagram) : "");
  const title = item.title.trim();
  return <article className="project-card"><div className="project-image">
    {item.media?.kind === "image" ? <><img className="project-backdrop" src={item.media.url} alt="" aria-hidden="true"/><img className="project-main" src={item.media.url} alt={title || "Image d’une réalisation"} style={cropStyle(item.crop)}/></> : item.media?.kind === "video" ? <video src={item.media.url} controls playsInline preload="metadata" aria-label={`Vidéo : ${title || "réalisation"}`}/> : <div className="project-placeholder"><span className="placeholder-monogram">C<span>.</span></span><span className="placeholder-note">IMAGE OU VIDÉO À AJOUTER</span></div>}
    <span className="project-count">{String(index+1).padStart(2,"0")} / {String(total).padStart(2,"0")}</span>
    {href && item.media?.kind !== "video" && <a className="project-image-link" href={href} target={linkTarget} rel="noopener noreferrer" aria-label={`Découvrir ${title || "la réalisation"}`}><span>Découvrir</span></a>}
  </div><div className="project-info"><div>{item.category && <p className="overline">{item.category}</p>}{title && <h3>{title}</h3>}{item.description && <p className="project-description">{item.description}</p>}</div>
    {href ? <a className="project-arrow" href={href} target={linkTarget} rel="noopener noreferrer" aria-label={`Découvrir ${title || "la réalisation"}`}><span>Voir</span><ArrowUpRight size={19}/></a> : editable ? <button className="project-arrow" type="button" title="Ajouter un lien" aria-label={`Ajouter un lien : ${title || "réalisation"}`} onClick={onEdit}><ArrowUpRight size={19}/></button> : null}
  </div></article>;
}

function FolderCover({item, title}: {item?: FolderImage | null; title: string}) {
  if (item?.media?.kind !== "image") return <div className="folder-cover folder-cover-empty"><span>{title === "C&M BAR" ? "C" : "M"}<i>.</i></span></div>;
  return <div className="folder-cover"><img className="folder-backdrop" src={item.media.url} alt="" aria-hidden="true"/><img className="folder-main" src={item.media.url} alt="" style={cropStyle(item.crop)}/></div>;
}

function PartnerCard({item, index, linkTarget}: {item: Project; index: number; linkTarget: LinkTarget}) {
  const title = item.title.trim() || "Partenaire";
  const href = item.video?.kind === "video" ? item.video.url : safeUrl(item.videoUrl || "");
  const brands = (item.brands || []).filter(brand => brand.name.trim());
  return <article className="partner-card">
    <div className="partner-person">
      <div className="partner-portrait">
        {item.media?.kind === "image" ? <><img className="partner-backdrop" src={item.media.url} alt="" aria-hidden="true"/><img className="partner-photo" src={item.media.url} alt={`Portrait de ${title}`} style={cropStyle(item.crop)}/></> : <div className="partner-placeholder"><span>{title.charAt(0)}</span><small>PORTRAIT À VENIR</small></div>}
        <span className="partner-index">{String(index + 1).padStart(2, "0")} / PARTENAIRE</span>
      </div>
      <div className="partner-identity"><h4>{title}</h4>{item.category && <p>{item.category}</p>}</div>
    </div>
    <div className="partner-story">
      <span className="partner-eyebrow">RENCONTRE & COLLABORATION</span>
      <h4>Les marques<br/><em>qui nous réunissent.</em></h4>
      {item.description && <p className="partner-description">{item.description}</p>}
      {brands.length > 0 && <div className="partner-brands"><span className="partner-brands-title">MARQUES ASSOCIÉES À {title.toLocaleUpperCase("fr")}</span><div className="partner-brand-grid">{brands.map(brand=>{
        const brandUrl=safeUrl(brand.url);
        const contents=<><div className="partner-brand-head">{brand.logo?.kind === "image" ? <img src={brand.logo.url} alt=""/> : <span className="partner-brand-mark">✦</span>}{brandUrl && <ArrowUpRight size={16} aria-hidden="true"/>}</div><strong>{brand.name}</strong>{brand.description && <span className="partner-brand-description">{brand.description}</span>}</>;
        return brandUrl ? <a className="partner-brand" key={brand.id} href={brandUrl} target={linkTarget} rel="noopener noreferrer" aria-label={`Découvrir ${brand.name}`}>{contents}</a> : <div className="partner-brand" key={brand.id}>{contents}</div>;
      })}</div></div>}
      {href && <a className="partner-more" href={href} target={linkTarget} rel="noopener noreferrer">Découvrir {title} <ArrowUpRight size={15}/></a>}
    </div>
  </article>;
}

function TeamCard({member, ownerEmail, linkTarget}: {member: TeamMember; ownerEmail: string; linkTarget: LinkTarget}) {
  const href=contactHref(member.contact || (member.id === "team-clement" ? ownerEmail : ""));
  return <article className="team-card"><div className="team-portrait">{member.portrait?.kind === "image" ? <><img className="team-backdrop" src={member.portrait.url} alt="" aria-hidden="true"/><img className="team-photo" src={member.portrait.url} alt={`Portrait de ${member.name}`} style={cropStyle(member.crop)}/></> : <div className="team-placeholder"><span>{member.name.trim().charAt(0) || "✦"}</span><small>PORTRAIT À VENIR</small></div>}</div><div className="team-copy"><h3>{member.name}</h3>{member.role && <p>{member.role}</p>}{href && <a href={href} {...(href.startsWith("http") ? {target:linkTarget,rel:"noopener noreferrer"} : {})}>Contacter {member.name}</a>}</div></article>;
}

function ContactLink({data, className, children, linkTarget}: {data: Portfolio; className?: string; children: React.ReactNode; linkTarget: LinkTarget}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? data.email : "";
  const instagram = safeUrl(data.instagram);
  const personal = safeUrl(data.instagramPersonal);
  useEffect(() => { if (open && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [open]);
  async function copyEmail() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(email);
      setMessage("Adresse copiée.");
    } catch {
      emailInput.current?.focus(); emailInput.current?.select();
      setMessage("Adresse sélectionnée : copie-la avec Ctrl+C ou un appui long.");
    }
  }
  if (!email && !instagram && !personal) return null;
  return <>
    <button type="button" className={`${className || ""} contact-open`} onClick={()=>{setMessage("");setOpen(true);}}>{children}</button>
    {open && <dialog className="contact-dialog" ref={dialog} aria-labelledby="contact-dialog-title" onCancel={e=>{e.preventDefault();setOpen(false);}}>
      <div className="contact-dialog-head"><div><p className="contact-dialog-kicker">PRENONS CONTACT</p><h2 id="contact-dialog-title">Échangeons ensemble.</h2></div><button type="button" className="contact-dialog-close" aria-label="Fermer" onClick={()=>setOpen(false)}><X size={20}/></button></div>
      {email && <><p className="contact-dialog-intro">Écris-moi par e-mail ou copie mon adresse pour l’utiliser dans ta messagerie.</p><label className="contact-email-label">Adresse e-mail<input ref={emailInput} readOnly value={email} onFocus={e=>e.currentTarget.select()}/></label><button type="button" className="contact-copy" onClick={copyEmail}>Copier l’adresse</button><p className="contact-copy-status" role="status" aria-live="polite">{message}</p><div className="contact-dialog-links"><a href={`mailto:${email}`}>Ouvrir une application e-mail</a><a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`} target={linkTarget} rel="noopener noreferrer">Ouvrir Gmail</a></div></>}
      {(instagram || personal) && <div className="contact-dialog-social"><span>OU VIA INSTAGRAM</span>{instagram && <a href={instagram} target={linkTarget} rel="noopener noreferrer">C&M BAR</a>}{personal && <a href={personal} target={linkTarget} rel="noopener noreferrer">Compte personnel</a>}</div>}
    </dialog>}
  </>;
}

export default function Home() {
  const [data, setData] = useState<Portfolio>(savedPortfolio as Portfolio);
  const [portfolioLoaded, setPortfolioLoaded] = useState(true);
  const [editable, setEditable] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editorTab, setEditorTab] = useState<"profil"|"parcours"|"creations"|"equipe">("profil");
  const [activeFolder, setActiveFolder] = useState<ProjectFolder | null>(null);
  const [editorFolder, setEditorFolder] = useState<ProjectFolder>("cm");
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [linkTarget, setLinkTarget] = useState<LinkTarget>("_self");
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 651px) and (hover: hover) and (pointer: fine)");
    const update = () => setLinkTarget(desktop.matches ? "_blank" : "_self");
    update();
    desktop.addEventListener("change", update);
    return () => desktop.removeEventListener("change", update);
  }, []);
  const [firstName, ...lastName] = data.name.trim().split(/\s+/);
  const lastNameText = lastName.join(" ");
  const openEditor = (tab: "profil"|"parcours"|"creations"|"equipe", folder?: ProjectFolder) => {setEditorTab(tab);if(folder)setEditorFolder(folder);setEditing(true);};
  return <>
    <div className="site-shell">
      <header className="header">
        <a className="brand" href="#accueil" aria-label="Retour à l’accueil"><span className="brand-mark">C<span>.</span></span><span className="brand-text">{data.name}<small>PORTFOLIO PERSONNEL</small></span></a>
        <nav className={mobileMenu ? "nav open" : "nav"} aria-label="Navigation principale">
          <a href="#apropos" onClick={()=>setMobileMenu(false)}>À propos</a><a href="#parcours" onClick={()=>setMobileMenu(false)}>Parcours</a><a href="#creations" onClick={()=>setMobileMenu(false)}>Créations</a><a href="#equipe" onClick={()=>setMobileMenu(false)}>Équipe</a><a href="#contact" onClick={()=>setMobileMenu(false)}>Contact</a>
        </nav>
        <div className="header-actions">{editable && <button className="edit-button" onClick={()=>{setEditorTab("profil");setEditing(true);}}><span>✦</span> Modifier</button>}<button className="menu-toggle" aria-label={mobileMenu ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={mobileMenu} onClick={()=>setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={22}/> : <Menu size={22}/>}</button></div>
      </header>
      {error && <div className="network-error" role="status">{error}</div>}
      <main>
        <section className="hero" id="accueil">
          <div className="hero-copy">
            <div className="eyebrow"><span className="small-line"/> PORTFOLIO · {data.location.toUpperCase()}</div>
            <div className="name-block"><p className="pre-name">BONJOUR, JE SUIS</p><h1>{firstName}{lastNameText && <><br/><em>{lastNameText}</em></>}</h1></div>
            <p className="role">{data.role}</p>
            <div className="hero-actions"><a href="#creations" className="button button-light">Découvrir mon univers <ArrowDown size={16}/></a><a href="#parcours" className="text-link">Mon parcours <ArrowUpRight size={15}/></a></div>
            <div className="hero-bottom"><span>CRÉATIVITÉ</span><span className="tiny-star">✦</span><span>SAVOIR-FAIRE</span><span className="tiny-star">✦</span><span>HOSPITALITÉ</span></div>
          </div>
          <div className="hero-art">{portfolioLoaded && <img src={data.hero?.url || "ambiance.webp"} alt={data.hero ? "Image de présentation du portfolio" : "Image d’ambiance : cocktail sur un comptoir de bar"} style={data.hero ? cropStyle(data.heroCrop) : undefined}/>}<div className="hero-art-shade"/><div className="image-caption"><span>01 / PORTFOLIO</span>{portfolioLoaded && <span>{data.hero ? "MON UNIVERS" : "IMAGE D’AMBIANCE"}</span>}</div><span className="vertical-label">LE SENS DU DÉTAIL</span></div>
        </section>
        <section className="intro-band" id="apropos"><div className="section-kicker"><span>01 / À PROPOS</span><span className="kicker-line"/></div><div className="intro-main"><div><p className="overline">L’ART DU BAR & DE L’ACCUEIL</p><h2>{data.headline.split("\n").map((line, i)=><span key={i}>{line}{i < data.headline.split("\n").length-1 && <br/>}</span>)}</h2></div><div className="intro-right"><p>{data.about}</p><div className="signature">{firstName} <span>✦</span></div></div></div></section>
        <section className="experience" id="parcours"><div className="section-kicker"><span>02 / PARCOURS</span><span className="kicker-line"/></div><div className="section-heading"><div><h2>Un parcours<br/><em>qui se construit.</em></h2></div><p>Formation, expériences et rencontres : les étapes qui façonnent ma pratique du métier.</p></div><div className="experience-groups">{data.experiences.length ? ([{key:"cdi",label:"CDI & alternance"},{key:"extra",label:"Extras"},{key:"ecole",label:"École"}] as {key:ExperienceCategory;label:string}[]).map(group=>{const items=data.experiences.filter(item=>item.category===group.key);return items.length ? <div className="experience-group" key={group.key}><div className="experience-group-head"><h3>{group.label}</h3><span>{String(items.length).padStart(2,"0")} {items.length>1?"ÉTAPES":"ÉTAPE"}</span></div><div className="experience-list">{items.map((item,i)=><article className="experience-row" key={item.id}><span className="row-number">{String(i+1).padStart(2,"0")}</span><div className="exp-date">{item.date}</div><div><h4>{item.title}</h4><p>{item.place}</p></div><div className="exp-detail">{item.description}</div>{safeUrl(item.link ?? experienceLinks[item.id] ?? "") && <a className="row-arrow" href={safeUrl(item.link ?? experienceLinks[item.id] ?? "")} target={linkTarget} rel="noopener noreferrer" aria-label={`Découvrir ${item.place || item.title}`}><ArrowUpRight size={18}/></a>}</article>)}</div></div>:null;}) : <p className="empty-text">Le parcours est à compléter.</p>}</div></section>
        <section className="projects" id="creations">
          <div className="section-kicker light"><span>03 / CRÉATIONS</span><span className="kicker-line"/></div>
          <div className="section-heading light-heading"><div><p className="overline">COCKTAILS · IMAGES · IDÉES</p><h2>Des idées qui<br/><em>prennent vie.</em></h2></div><p>Un aperçu de mes projets, de mes créations et de ce qui m’inspire.</p></div>
          {activeFolder === null ? <div className="folder-grid">{folders.map(folder=>{const items=data.projects.filter(item=>item.folder===folder.id);const cover=(folder.id === "cm" ? data.cmFolderCover : data.marquesFolderCover) ?? items.find(item=>item.media?.kind === "image");return <article className="folder-card" key={folder.id}><button type="button" className="folder-open" onClick={()=>setActiveFolder(folder.id)} aria-label={`Ouvrir le dossier ${folder.title}`}><FolderCover item={cover} title={folder.title}/><div className="folder-copy"><span className="folder-kicker">EXPLORER</span><h3>{folder.title}</h3><p>{folder.subtitle}</p><span className="folder-count">{items.length} {items.length > 1 ? "éléments" : "élément"}</span></div></button>{folder.id === "cm" && safeUrl(data.instagram) && <a className="folder-instagram" href={safeUrl(data.instagram)} target={linkTarget} rel="noopener noreferrer"><Camera size={15}/> Instagram C&M BAR <ArrowUpRight size={15}/></a>}</article>;})}</div> : <div className="folder-detail" aria-live="polite">
            <div className="folder-detail-head"><button className="folder-back" onClick={()=>setActiveFolder(null)}>Retour aux dossiers</button><h3>{folders.find(folder=>folder.id===activeFolder)?.title}</h3><p>{folders.find(folder=>folder.id===activeFolder)?.subtitle}</p></div>
            {data.projects.some(item=>item.folder===activeFolder) ? activeFolder === "partenaires" ? <div className="partner-list">{data.projects.filter(item=>item.folder===activeFolder).map((item,i)=><PartnerCard key={item.id} item={item} index={i} linkTarget={linkTarget}/>)}</div> : <div className="project-grid">{data.projects.filter(item=>item.folder===activeFolder).map((item,i,items)=><ProjectCard key={item.id} item={item} index={i} total={items.length} instagram={data.instagram} editable={editable} linkTarget={linkTarget} onEdit={()=>openEditor("creations",activeFolder)}/>)}</div> : <div className="folder-empty"><p>{activeFolder === "partenaires" ? "Les marques et leurs représentants seront bientôt à découvrir ici." : "Les photos et créations C&M BAR arrivent bientôt."}</p></div>}
            {editable && <button className="add-work" onClick={()=>openEditor("creations",activeFolder)}><Plus size={16}/> Ajouter dans ce dossier</button>}
          </div>}
        </section>
        <section className="team" id="equipe"><div className="section-kicker"><span>04 / ÉQUIPE</span><span className="kicker-line"/></div><div className="section-heading team-heading"><div><p className="overline">C&M BAR · L’ÉQUIPE</p><h2>Les visages<br/><em>du projet.</em></h2></div><p>Du bar à l’image, les personnes derrière C&M BAR.</p></div><div className="team-grid">{data.team.map(member=><TeamCard key={member.id} member={member} ownerEmail={data.email} linkTarget={linkTarget}/>)}</div>{editable && <button className="team-edit" onClick={()=>openEditor("equipe")}><Plus size={16}/> Modifier les portraits et contacts</button>}</section>
        <section className="contact" id="contact"><div className="section-kicker"><span>05 / CONTACT</span><span className="kicker-line"/></div><div className="contact-inner"><div><h2>Parlons de la<br/><em>suite ensemble.</em></h2><p>Une opportunité, un projet ou simplement l’envie d’échanger ? Je serai ravi d’en discuter.</p><div className="contact-actions"><ContactLink data={data} className="button button-dark" linkTarget={linkTarget}>Me contacter <ArrowUpRight size={16}/></ContactLink>{data.cv && <a className="button cv-link" href={data.cv.url} target={linkTarget} rel="noreferrer"><FileText size={16}/> Voir mon CV</a>}</div></div><div className="contact-aside"><span>RESTONS EN CONTACT</span>{data.email && <a href={`mailto:${data.email}`}>{data.email} <ArrowUpRight size={15}/></a>}{safeUrl(data.instagram) && <a href={safeUrl(data.instagram)} target={linkTarget} rel="noreferrer"><Camera size={16}/> Instagram · C&M BAR <ArrowUpRight size={15}/></a>}{safeUrl(data.instagramPersonal) && <a href={safeUrl(data.instagramPersonal)} target={linkTarget} rel="noreferrer"><Camera size={16}/> Instagram · Personnel <ArrowUpRight size={15}/></a>}<p>{data.location}</p></div></div></section>
      </main>
      <footer><span>© {new Date().getFullYear()} {data.name}</span><span>FAIT AVEC LE GOÛT DU DÉTAIL <span className="footer-star">✦</span></span><a href="#accueil">RETOUR EN HAUT ↑</a></footer>
    </div>
    {editing && <Editor initialTab={editorTab} initialFolder={editorFolder} data={data} onClose={()=>setEditing(false)} onSaved={(next)=>{setData(next); setEditing(false);}}/>}
  </>;
}

function Editor({ data, initialTab, initialFolder, onClose, onSaved }: {data: Portfolio; initialTab:"profil"|"parcours"|"creations"|"equipe"; initialFolder:ProjectFolder; onClose:()=>void; onSaved:(data:Portfolio)=>void}) {
  const [draft,setDraft] = useState(()=>copy(data));
  const [tab,setTab] = useState<"profil"|"parcours"|"creations"|"equipe">(initialTab);
  const [folder,setFolder] = useState<ProjectFolder>(initialFolder);
  const [busy,setBusy] = useState(false); const [message,setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  const set = (key: keyof Portfolio, value: string | Media | ImageCrop) => setDraft(prev=>({...prev,[key]:value}));
  const updateExp = (id:string, key:keyof Experience, value:string) => setDraft(p=>({...p,experiences:p.experiences.map(x=>x.id===id?{...x,[key]:value}:x)}));
  const updateProject = (id:string, key:keyof Project, value:string|Media|ImageCrop) => setDraft(p=>({...p,projects:p.projects.map(x=>x.id===id?{...x,[key]:value}:x)}));
  const updateBrand = (projectId:string, brandId:string, key:keyof PartnerBrand, value:string|Media) => setDraft(p=>({...p,projects:p.projects.map(x=>x.id===projectId?{...x,brands:(x.brands || []).map(brand=>brand.id===brandId?{...brand,[key]:value}:brand)}:x)}));
  const updateMember = (id:string, key:keyof TeamMember, value:string|Media|ImageCrop) => setDraft(p=>({...p,team:p.team.map(x=>x.id===id?{...x,[key]:value}:x)}));
  async function upload(file: File, expected: "image"|"video"|"video-or-image"|"cv", receive:(m:Media)=>void) {
    const valid = expected === "image" ? file.type.startsWith("image/") : expected === "video" ? file.type.startsWith("video/") : expected === "cv" ? ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(file.type) : file.type.startsWith("image/") || file.type.startsWith("video/");
    if (!valid) {setMessage("Ce fichier ne correspond pas au type attendu.");return;}
    if (file.size > 40*1024*1024) {setMessage("Ce fichier dépasse la limite de 40 Mo.");return;}
    setMessage(""); setBusy(true);
    try {const form = new FormData(); form.append("file",file); const response=await fetch("/api/upload",{method:"POST",body:form}); const result=await response.json() as { error?: string; media: Media }; if(!response.ok) throw new Error(result.error); receive(result.media); setMessage("Fichier ajouté. Pense à enregistrer tes modifications.");}
    catch(e){setMessage(e instanceof Error ? e.message : "Impossible d’ajouter ce fichier.");} finally{setBusy(false);}
  }
  async function save() {
    setBusy(true); setMessage("");
    try {const response=await fetch("/api/portfolio",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(draft)});const result=await response.json() as { error?: string; portfolio: Portfolio };if(!response.ok)throw new Error(result.error);onSaved(result.portfolio);}
    catch(e){setMessage(e instanceof Error ? e.message : "Impossible d’enregistrer.");}finally{setBusy(false);}
  }
  function FilePicker({label, hint, accept, expected, current, receive}:{label:string;hint:string;accept:string;expected:"image"|"video"|"video-or-image"|"cv";current:Media;receive:(m:Media)=>void}) {
    return <div className="file-picker"><div><strong>{label}</strong><small>{current ? "Fichier ajouté ✓" : hint}</small></div><label className="file-button"><Upload size={15}/> {current ? "Remplacer" : "Choisir"}<input type="file" accept={accept} disabled={busy} onChange={(e)=>{const f=e.target.files?.[0];if(f)upload(f,expected,receive);e.target.value="";}}/></label>{current && <button className="file-remove" type="button" onClick={()=>receive(null)} aria-label={`Retirer ${label}`}><X size={15}/></button>}</div>;
  }
  return <dialog className="editor" ref={dialog} onCancel={(e)=>{e.preventDefault();onClose();}}><div className="editor-head"><div><p className="editor-kicker">TON ESPACE PERSONNEL</p><h2>Modifier mon portfolio<span>.</span></h2><p>Personnalise ton site à ton image.</p></div><button className="close-editor" onClick={onClose} aria-label="Fermer"><X size={20}/></button></div><div className="editor-tabs" role="tablist" aria-label="Sections à modifier"><button className={tab==="profil"?"selected":""} role="tab" aria-selected={tab==="profil"} onClick={()=>setTab("profil")}>Profil</button><button className={tab==="parcours"?"selected":""} role="tab" aria-selected={tab==="parcours"} onClick={()=>setTab("parcours")}>Parcours</button><button className={tab==="creations"?"selected":""} role="tab" aria-selected={tab==="creations"} onClick={()=>setTab("creations")}>Créations</button><button className={tab==="equipe"?"selected":""} role="tab" aria-selected={tab==="equipe"} onClick={()=>setTab("equipe")}>Équipe</button></div><div className="editor-content">
    {tab === "profil" && <div className="editor-group"><div className="editor-section-title"><span>01</span><div><h3>Ta présentation</h3><p>Les mots et les images qui te ressemblent.</p></div></div><div className="field-grid"><label>Prénom et nom<input value={draft.name} maxLength={100} onChange={e=>set("name",e.target.value)}/></label><label>Métier / titre<input value={draft.role} maxLength={130} onChange={e=>set("role",e.target.value)}/></label></div><label>Localisation<input value={draft.location} maxLength={100} onChange={e=>set("location",e.target.value)}/></label><label>Phrase d’accroche<textarea value={draft.headline} rows={2} maxLength={180} onChange={e=>set("headline",e.target.value)}/><small>Un retour à la ligne crée une nouvelle ligne sur le site.</small></label><label>À propos de toi<textarea value={draft.about} rows={4} maxLength={2000} onChange={e=>set("about",e.target.value)}/></label><div className="field-grid"><label>E-mail professionnel<input type="email" placeholder="bonjour@exemple.fr" value={draft.email} maxLength={150} onChange={e=>set("email",e.target.value)}/></label><label>Instagram C&M BAR<input type="url" placeholder="https://instagram.com/..." value={draft.instagram} maxLength={500} onChange={e=>set("instagram",e.target.value)}/></label></div><label>Instagram personnel<input type="url" placeholder="https://instagram.com/..." value={draft.instagramPersonal} maxLength={500} onChange={e=>set("instagramPersonal",e.target.value)}/></label><FilePicker label="Photo de couverture" hint="JPG, PNG ou WebP · 40 Mo max." accept="image/jpeg,image/png,image/webp,image/gif" expected="image" current={draft.hero} receive={m=>setDraft(p=>({...p,hero:m,heroCrop:undefined}))}/><ImageCropEditor media={draft.hero} crop={draft.heroCrop} label="la photo de couverture" hero onChange={crop=>set("heroCrop",crop)}/><FilePicker label="Ton CV" hint="PDF, JPG, PNG ou WebP · 40 Mo max." accept="application/pdf,image/jpeg,image/png,image/webp" expected="cv" current={draft.cv} receive={m=>set("cv",m)}/></div>}
    {tab === "parcours" && <div className="editor-group"><div className="editor-section-title"><span>02</span><div><h3>Ton parcours</h3><p>Ajoute tes formations et tes expériences.</p></div></div>{draft.experiences.map((item,i)=><div className="edit-card" key={item.id}><div className="edit-card-head"><strong>EXPÉRIENCE {String(i+1).padStart(2,"0")}</strong><button onClick={()=>setDraft(p=>({...p,experiences:p.experiences.filter(x=>x.id!==item.id)}))} aria-label="Supprimer cette expérience"><Trash2 size={16}/></button></div><label>Intitulé<input value={item.title} maxLength={150} onChange={e=>updateExp(item.id,"title",e.target.value)}/></label><label>Catégorie<select value={item.category} onChange={e=>updateExp(item.id,"category",e.target.value)}><option value="cdi">CDI & alternance</option><option value="extra">Extras</option><option value="ecole">École</option></select></label><div className="field-grid"><label>Établissement<input value={item.place} maxLength={150} onChange={e=>updateExp(item.id,"place",e.target.value)}/></label><label>Dates<input value={item.date} maxLength={80} onChange={e=>updateExp(item.id,"date",e.target.value)}/></label></div><label>Description<textarea rows={2} maxLength={700} value={item.description} onChange={e=>updateExp(item.id,"description",e.target.value)}/></label><label>Lien vers l’établissement (facultatif)<input type="url" placeholder="https://..." value={item.link ?? experienceLinks[item.id] ?? ""} maxLength={2000} onChange={e=>updateExp(item.id,"link",e.target.value)}/></label></div>)}<button className="add-entry" onClick={()=>setDraft(p=>({...p,experiences:[...p.experiences,{id:uid(),category:"cdi",date:"",title:"",place:"",description:""}]}))}><Plus size={16}/> Ajouter une expérience</button></div>}
    {tab === "creations" && <div className="editor-group">
      <div className="editor-section-title"><span>03</span><div><h3>Tes dossiers</h3><p>Choisis un dossier pour ajouter ou modifier son contenu.</p></div></div>
      <div className="editor-folder-tabs" role="tablist" aria-label="Dossiers des créations">{folders.map(group=><button type="button" key={group.id} role="tab" aria-selected={folder===group.id} className={folder===group.id ? "selected" : ""} onClick={()=>setFolder(group.id)}>{group.title} <span>{draft.projects.filter(item=>item.folder===group.id).length}</span></button>)}</div>
      {folder === "cm" && <div className="folder-cover-editor"><FilePicker label="Image du dossier C&M BAR" hint="JPG, PNG ou WebP · 40 Mo max." accept="image/jpeg,image/png,image/webp,image/gif" expected="image" current={draft.cmFolderCover?.media ?? null} receive={m=>setDraft(p=>({...p,cmFolderCover:m ? {media:m} : null}))}/><ImageCropEditor media={draft.cmFolderCover?.media ?? null} crop={draft.cmFolderCover?.crop} label="l’image du dossier C&M BAR" onChange={crop=>setDraft(p=>({...p,cmFolderCover:p.cmFolderCover ? {...p.cmFolderCover,crop} : null}))}/><p>Le lien Instagram du dossier se modifie dans l’onglet Profil.</p></div>}
      {folder === "partenaires" && <div className="folder-cover-editor"><FilePicker label="Image du dossier Marques travaillées" hint="JPG, PNG ou WebP · 40 Mo max." accept="image/jpeg,image/png,image/webp,image/gif" expected="image" current={draft.marquesFolderCover?.media ?? null} receive={m=>setDraft(p=>({...p,marquesFolderCover:m ? {media:m} : null}))}/><ImageCropEditor media={draft.marquesFolderCover?.media ?? null} crop={draft.marquesFolderCover?.crop} label="l’image du dossier Marques travaillées" onChange={crop=>setDraft(p=>({...p,marquesFolderCover:p.marquesFolderCover ? {...p.marquesFolderCover,crop} : null}))}/></div>}
      {draft.projects.filter(item=>item.folder===folder).map((item,i)=><div className="edit-card" key={item.id}>
        <div className="edit-card-head"><strong>{folder === "partenaires" ? "PARTENAIRE" : "ÉLÉMENT"} {String(i+1).padStart(2,"0")}</strong><button type="button" onClick={()=>setDraft(p=>({...p,projects:p.projects.filter(x=>x.id!==item.id)}))} aria-label={folder === "partenaires" ? "Supprimer ce partenaire" : "Supprimer cette réalisation"}><Trash2 size={16}/></button></div>
        <label>Dossier<select value={item.folder} onChange={e=>updateProject(item.id,"folder",e.target.value)}>{folders.map(group=><option key={group.id} value={group.id}>{group.title}</option>)}</select></label>
        <label>{folder === "partenaires" ? "Nom du partenaire" : "Titre"}<input value={item.title} maxLength={150} onChange={e=>updateProject(item.id,"title",e.target.value)}/></label>
        <label>{folder === "partenaires" ? "Fonction / rôle" : "Catégorie"}<input value={item.category} maxLength={150} placeholder={folder === "partenaires" ? "Ex. : professeur, ambassadeur" : "Cocktail · Création"} onChange={e=>updateProject(item.id,"category",e.target.value)}/></label>
        <label>{folder === "partenaires" ? "Présentation et lien avec les marques" : "Description"}<textarea rows={3} maxLength={1000} value={item.description} onChange={e=>updateProject(item.id,"description",e.target.value)}/><small>Les retours à la ligne sont conservés.</small></label>
        <FilePicker label={folder === "partenaires" ? "Portrait du partenaire" : "Photo ou vidéo de couverture"} hint={folder === "partenaires" ? "JPG, PNG ou WebP · 40 Mo max." : "Image, MP4, MOV ou WebM · 40 Mo max."} accept={folder === "partenaires" ? "image/jpeg,image/png,image/webp,image/gif" : "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"} expected={folder === "partenaires" ? "image" : "video-or-image"} current={item.media} receive={m=>setDraft(p=>({...p,projects:p.projects.map(x=>x.id===item.id?{...x,media:m,crop:undefined}:x)}))}/>
        <ImageCropEditor media={item.media} crop={item.crop} label={item.title || `l’élément ${i+1}`} portrait={folder === "partenaires"} onChange={crop=>updateProject(item.id,"crop",crop)}/>
        {folder === "partenaires" && <div className="brand-editor"><div><strong>Marques associées</strong><p>Ajoute les marques représentées par cette personne. Le logo et le lien sont facultatifs.</p></div>{(item.brands || []).map((brand,brandIndex)=><div className="brand-edit-card" key={brand.id}><div className="edit-card-head"><strong>MARQUE {String(brandIndex+1).padStart(2,"0")}</strong><button type="button" onClick={()=>setDraft(p=>({...p,projects:p.projects.map(x=>x.id===item.id?{...x,brands:(x.brands || []).filter(b=>b.id!==brand.id)}:x)}))} aria-label={`Supprimer ${brand.name || "cette marque"}`}><Trash2 size={16}/></button></div><div className="field-grid"><label>Nom de la marque<input value={brand.name} maxLength={100} onChange={e=>updateBrand(item.id,brand.id,"name",e.target.value)}/></label><label>Précision (facultatif)<input value={brand.description} maxLength={300} placeholder="Ex. : tequila" onChange={e=>updateBrand(item.id,brand.id,"description",e.target.value)}/></label></div><label>Lien vers la marque (facultatif)<input type="url" placeholder="https://..." value={brand.url} maxLength={2000} onChange={e=>updateBrand(item.id,brand.id,"url",e.target.value)}/></label><FilePicker label="Logo de la marque (facultatif)" hint="JPG, PNG ou WebP · 40 Mo max." accept="image/jpeg,image/png,image/webp,image/gif" expected="image" current={brand.logo} receive={m=>updateBrand(item.id,brand.id,"logo",m)}/></div>)}<button type="button" className="add-entry" disabled={(item.brands || []).length >= 12} onClick={()=>setDraft(p=>({...p,projects:p.projects.map(x=>x.id===item.id?{...x,brands:[...(x.brands || []),{id:uid(),name:"",description:"",url:"",logo:null}]}:x)}))}><Plus size={15}/> Ajouter une marque</button></div>}
        <FilePicker label="Vidéo à ouvrir (facultatif)" hint="MP4, MOV ou WebM · 40 Mo max." accept="video/mp4,video/webm,video/quicktime" expected="video" current={item.video ?? null} receive={m=>updateProject(item.id,"video",m)}/>
        <label>Lien vers la vidéo, le site ou Instagram (facultatif)<input type="url" placeholder="https://..." value={item.videoUrl ?? ""} maxLength={2000} onChange={e=>updateProject(item.id,"videoUrl",e.target.value)}/><small>{item.id === "project-1" ? "Sans lien personnalisé, la flèche ouvre Instagram C&M BAR." : "La flèche ouvre la vidéo ou le lien ajouté."}</small></label>
      </div>)}
      {!draft.projects.some(item=>item.folder===folder) && <p className="editor-empty">Ce dossier est prêt à accueillir tes contenus.</p>}
      <button type="button" className="add-entry" disabled={draft.projects.length>=30} onClick={()=>setDraft(p=>({...p,projects:[...p.projects,{id:uid(),folder,title:"",category:"",description:"",media:null}]}))}><Plus size={16}/> Ajouter dans {folders.find(group=>group.id===folder)?.title}</button>
    </div>}
    {tab === "equipe" && <div className="editor-group">
      <div className="editor-section-title"><span>04</span><div><h3>L’équipe C&M BAR</h3><p>Ajoute les portraits et les coordonnées que tu souhaites partager.</p></div></div>
      {draft.team.map((member,i)=><div className="edit-card" key={member.id}>
        <div className="edit-card-head"><strong>MEMBRE {String(i+1).padStart(2,"0")}</strong><button type="button" onClick={()=>setDraft(p=>({...p,team:p.team.filter(x=>x.id!==member.id)}))} aria-label={`Retirer ${member.name || "ce membre"}`}><Trash2 size={16}/></button></div>
        <div className="field-grid"><label>Nom<input value={member.name} maxLength={100} onChange={e=>updateMember(member.id,"name",e.target.value)}/></label><label>Rôle<input value={member.role} maxLength={150} onChange={e=>updateMember(member.id,"role",e.target.value)}/></label></div>
        <label>E-mail, téléphone ou lien de contact (facultatif)<input type="text" placeholder="E-mail, numéro ou https://..." value={member.contact} maxLength={500} onChange={e=>updateMember(member.id,"contact",e.target.value)}/>{member.id === "team-clement" && <small>Si ce champ est vide, l’e-mail de ton profil est utilisé.</small>}</label>
        <FilePicker label={`Portrait de ${member.name || "ce membre"}`} hint="JPG, PNG, GIF ou WebP · 40 Mo max." accept="image/jpeg,image/png,image/webp,image/gif" expected="image" current={member.portrait} receive={m=>setDraft(p=>({...p,team:p.team.map(x=>x.id===member.id?{...x,portrait:m,crop:undefined}:x)}))}/>
        <ImageCropEditor media={member.portrait} crop={member.crop} label={`le portrait de ${member.name || "ce membre"}`} portrait onChange={crop=>updateMember(member.id,"crop",crop)}/>
      </div>)}
      <button type="button" className="add-entry" disabled={draft.team.length>=16} onClick={()=>setDraft(p=>({...p,team:[...p.team,{id:uid(),name:"",role:"",contact:"",portrait:null}]}))}><Plus size={16}/> Ajouter un membre</button>
    </div>}
  </div><div className="editor-foot">{message && <p className="editor-message" role="status">{message}</p>}<div><button className="cancel-button" onClick={onClose} disabled={busy}>Annuler</button><button className="save-button" onClick={save} disabled={busy}>{busy ? "Patiente…" : <><Check size={16}/> Enregistrer</>}</button></div></div></dialog>;
}
