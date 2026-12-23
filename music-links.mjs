const youtubeHosts = new Set(["music.youtube.com","youtube.com","www.youtube.com","m.youtube.com","youtu.be"]);
const kinds = new Set(["track","album","playlist"]);
const idPattern = /^[A-Za-z0-9]{22}$/;
export function parseMusicLink(value) {
  let url;
  try { url = new URL(value.trim()); } catch { throw Error("共有リンクを貼り付けてください。"); }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    throw Error("Spotifyの共有リンクを入力してください。");
  if (youtubeHosts.has(url.hostname))
    throw Error("YouTubeのリンクは使えません。Spotifyの共有リンクを入力してください。");
  if (url.hostname !== "open.spotify.com")
    throw Error("Spotifyの共有リンクを入力してください。");
  const parts = url.pathname.split("/").filter(Boolean);
  // Spotifyの共有は https://open.spotify.com/<kind>/<id>（?si= 等のクエリ付きも可）。
  // アプリからの共有で付くことのある /intl-ja/ のような言語プレフィックスにも対応する。
  if (parts.length === 3 && /^intl-[a-z]{2}$/i.test(parts[0])) parts.shift();
  if (parts.length !== 2 || !kinds.has(parts[0]) || !idPattern.test(parts[1]))
    throw Error("Spotifyの曲・アルバム・プレイリストの共有リンクを入力してください。");
  const [kind, id] = parts;
  const link = "https://open.spotify.com/" + kind + "/" + id;
  const embed = "https://open.spotify.com/embed/" + kind + "/" + id;
  return {kind, id, link, embed};
}
