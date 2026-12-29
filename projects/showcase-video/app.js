(function () {
  var cfg = window.SHOWCASE_VIDEOS || { enabled: true, videos: [] };
  var slots = document.getElementById("slots");
  var lede = document.getElementById("lede");
  var videos = (cfg.videos || []).filter(function (item) { return item && item.src; }).slice(0, 2);

  if (!videos.length) {
    lede.textContent = "The player is ready for one or two videos, each with a poster, captions, and a short description.";
    slots.innerHTML =
      '<article class="slot"><div class="frame"><div class="reserved"><strong>Video slot reserved</strong>Poster, captions, and the cut will sit in this frame.</div></div>' +
      '<p class="desc">A short training or explainer piece. Captions stay on by default once a file is added.</p></article>';
    return;
  }

  lede.textContent = videos.length === 1
    ? "One short training piece. Captions are available on the player."
    : "Two short training pieces. Captions are available on each player.";

  videos.forEach(function (item, i) {
    var article = document.createElement("article");
    article.className = "slot";
    var title = document.createElement("h2");
    title.textContent = item.title || ("Video " + (i + 1));
    var frame = document.createElement("div");
    frame.className = "frame";
    var video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    if (item.poster) video.poster = item.poster;
    var source = document.createElement("source");
    source.src = item.src;
    source.type = "video/mp4";
    video.appendChild(source);
    if (item.captions) {
      var track = document.createElement("track");
      track.kind = "captions";
      track.src = item.captions;
      track.srclang = "en";
      track.label = "English";
      track.default = true;
      video.appendChild(track);
    }
    frame.appendChild(video);
    var desc = document.createElement("p");
    desc.className = "desc";
    desc.textContent = item.description || "";
    article.appendChild(title);
    article.appendChild(frame);
    article.appendChild(desc);
    slots.appendChild(article);
  });
})();
