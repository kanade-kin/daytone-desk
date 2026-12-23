import {parseMusicLink} from "./music-links.mjs";

const $=id=>document.getElementById(id);
const message=text=>{ $("musicStatus").textContent=text; };
let current;
let history=[];
try {
  const saved=JSON.parse(localStorage.getItem("desk-music-recent")||"[]");
  history=saved.filter(t=>{try{return t.link===parseMusicLink(t.link).link&&typeof t.title==="string"}catch{return false}}).slice(0,8);
} catch {}
function setOptions(select,items,prompt) {
  select.replaceChildren(new Option(prompt,""),...items.map(t=>new Option(t.title,t.link)));
}
function remember(link,title,cover="") {
  const name=title || history.find(t=>t.link===link)?.title || link;
  history=[{link,title:name,cover},...history.filter(t=>t.link!==link)].slice(0,8);
  try {localStorage.setItem("desk-music-recent",JSON.stringify(history))} catch {}
  renderHistory();
}
function renderHistory(){setOptions($("musicRecent"),history,"リンクを選択");$("recentWrap").hidden=!history.length}
renderHistory();
function coverURL(value) {
  try {
    const url=new URL(value);
    // Spotify のジャケット配信元：oEmbed は image-cdn-*.spotifycdn.com を返す。
    return url.protocol==="https:" && (url.hostname==="i.scdn.co" || url.hostname==="mosaic.scdn.co" || url.hostname.endsWith(".spotifycdn.com")) ? url.href : "";
  } catch {return ""}
}
function showCover(url) {
  const img=$("recordCover");
  if(url && img.getAttribute("src")===url)return;
  img.hidden=true;
  if(url)img.src=url;
  else img.removeAttribute("src");
}
$("recordCover").onload=()=>{$("recordCover").hidden=false};
$("recordCover").onerror=()=>{$("recordCover").hidden=true};
function setCaption(title) {
  $("musicCaption").textContent=title;
  $("musicCaption").title=title;
}
function kindLabel(kind){
  return kind==="track"?"選択した曲":kind==="album"?"選択したアルバム":"選択したプレイリスト";
}
async function fetchDetails(record) {
  try {
    const url=new URL("https://open.spotify.com/oembed");
    url.searchParams.set("url",record.link);
    const response=await fetch(url,{signal:AbortSignal.timeout(7000),credentials:"omit"});
    if(!response.ok)return;
    const details=await response.json();
    if(current!==record)return;
    record.title ||= typeof details.title==="string"?details.title:"";
    record.cover ||= coverURL(details.thumbnail_url);
    setCaption(record.title||$("musicCaption").textContent);showCover(record.cover);
    if(record.title || record.cover)remember(record.link,record.title,record.cover);
  }catch{/* A public thumbnail or the plain centre label is still available. */}
}
function displayPlayback(playing=false) {
  $("musicCard").classList.toggle("is-playing",playing);
  $("recordTransport").textContent=playing?"一時停止":"再生";
  $("recordLink").setAttribute("aria-label",!current?"曲を選ぶ":playing?"一時停止":"デスクで再生");
}
function stopPlayer() {
  $("frameSlot").replaceChildren();$("deskPlayer").hidden=true;
  displayPlayback();$("playerNotice").textContent="";
}
function choose(link,title="",cover="") {
  let parsed;
  try{parsed=parseMusicLink(link)}catch(e){message(e.message);return false}
  if(current?.link===parsed.link)return true;
  stopPlayer();
  const saved=history.find(item=>item.link===parsed.link);
  const knownTitle=title||(saved?.title!==parsed.link?saved?.title:"")||"";
  const record={...parsed,title:knownTitle,cover:coverURL(cover)||coverURL(saved?.cover)};
  current=record;
  $("musicURL").value=record.link;
  displayPlayback();$("recordTransport").hidden=false;
  setCaption(record.title||kindLabel(parsed.kind));
  showCover(record.cover);remember(record.link,record.title,record.cover);
  if(!record.title||!record.cover)fetchDetails(record);
  message("");return true;
}
function playOnDesk(){
  if(!current)return;
  stopPlayer();const record=current;
  if($("musicPanel").open)$("musicPanel").close();
  $("deskPlayer").hidden=false;
  $("stopDeskPlayer").focus({preventScroll:true});
  const frame=document.createElement("iframe");
  frame.title="Spotify プレーヤー";frame.setAttribute("allow","autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
  frame.setAttribute("allowfullscreen","");frame.referrerPolicy="strict-origin-when-cross-origin";frame.src=record.embed;
  $("frameSlot").replaceChildren(frame);$("playerNotice").textContent="再生するにはプレーヤーをタップしてください。";
  displayPlayback(true);
}
function openPicker(){
  if($("musicPanel").open)return;
  if(!$("deskPlayer").hidden)stopPlayer();
  message("");
  $("musicURL").value=current?.link||history[0]?.link||"";
  $("musicPanel").showModal();
}
function togglePlayback(){
  if(!current){openPicker();return}
  if($("deskPlayer").hidden){playOnDesk();return}
  stopPlayer();
}
function selectAndPlay(link,title,cover){
  if(choose(link,title,cover))playOnDesk();
}
$("musicToggle").onclick=openPicker;
$("musicClose").onclick=()=>$("musicPanel").close();
$("recordLink").onclick=togglePlayback;
$("recordTransport").onclick=togglePlayback;
$("stopDeskPlayer").onclick=()=>{stopPlayer();$("recordLink").focus({preventScroll:true})};
$("musicForm").onsubmit=e=>{e.preventDefault();selectAndPlay($("musicURL").value)};
$("musicRecent").onchange=e=>{const t=history.find(x=>x.link===e.target.value);if(t)selectAndPlay(t.link,t.title===t.link?"":t.title,t.cover)};
document.addEventListener("deskprivacy",()=>{stopPlayer();if($("musicPanel").open)$("musicPanel").close()});
if(history.length)choose(history[0].link);
