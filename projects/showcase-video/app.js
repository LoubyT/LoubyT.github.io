(function () {
  var cfg = window.SHOWCASE_VIDEOS || { enabled: true, videos: [] };
  var slots = document.getElementById("slots");
  var lede = document.getElementById("lede");
  var videos = (cfg.videos || []).filter(function (item) { return item && item.src; }).slice(0, 2);

  function showCaptions(video) {
    var tracks = video.textTracks;
    if (!tracks) return;
    for (var i = 0; i < tracks.length; i++) tracks[i].mode = "showing";
  }

  function addLink(parent, href, text) {
    var link = document.createElement("a");
    link.href = href;
    link.textContent = text;
    link.rel = "noopener noreferrer";
    parent.appendChild(link);
    return link;
  }

  function renderCredits(item) {
    var box = document.createElement("aside");
    box.className = "credits";
    box.setAttribute("aria-label", "Credits for " + item.title);

    if (item.music) {
      var music = document.createElement("p");
      music.appendChild(document.createTextNode("\u201c" + item.music.title + "\u201d " + item.music.artist + " ("));
      addLink(music, item.music.site, item.music.siteLabel);
      music.appendChild(document.createTextNode("). Licensed under Creative Commons: By Attribution 4.0 License "));
      addLink(music, item.music.licenseUrl, item.music.licenseUrl);
      music.appendChild(document.createTextNode(". The track was trimmed and mixed under narration."));
      box.appendChild(music);
    }

    if (item.sources && item.sources.length) {
      var sources = document.createElement("p");
      sources.appendChild(document.createTextNode("Public-domain map and footage: "));
      item.sources.forEach(function (source, i) {
        if (i) sources.appendChild(document.createTextNode(i === item.sources.length - 1 ? ", and " : ", "));
        if (source.href) addLink(sources, source.href, source.label);
        else sources.appendChild(document.createTextNode(source.label));
      });
      sources.appendChild(document.createTextNode("."));
      box.appendChild(sources);
    }

    return box;
  }

  if (!videos.length) {
    lede.textContent = "This player is ready for a short training film, with a poster, captions, and a note on the takeaway.";
  } else {
    lede.textContent = "Two short sample films. Captions are on by default. Each note stays with what the film teaches. Music credits sit under each player.";

    videos.forEach(function (item, i) {
      var article = document.createElement("article");
      article.className = "slot";
      article.id = "film-" + (i + 1);

      var meta = document.createElement("p");
      meta.className = "slot-meta";
      meta.textContent = "Sample work · " + (item.duration || "");

      var title = document.createElement("h2");
      title.textContent = item.title || ("Video " + (i + 1));

      var frame = document.createElement("div");
      frame.className = "frame";
      var video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.preload = "metadata";
      video.setAttribute("preload", "metadata");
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
        track.addEventListener("load", function () { showCaptions(video); });
        video.appendChild(track);
      }
      video.addEventListener("loadedmetadata", function () { showCaptions(video); });
      video.addEventListener("play", function () { showCaptions(video); });
      frame.appendChild(video);

      var desc = document.createElement("p");
      desc.className = "desc";
      desc.textContent = item.description || "";

      var notes = document.createElement("div");
      notes.className = "notes";
      [["Audience", item.audience], ["Purpose", item.purpose], ["How success would be checked", item.success]].forEach(function (pair) {
        if (!pair[1]) return;
        var line = document.createElement("p");
        var label = document.createElement("strong");
        label.textContent = pair[0] + ". ";
        line.appendChild(label);
        line.appendChild(document.createTextNode(pair[1]));
        notes.appendChild(line);
      });

      article.appendChild(meta);
      article.appendChild(title);
      article.appendChild(frame);
      article.appendChild(desc);
      if (notes.childNodes.length) article.appendChild(notes);
      article.appendChild(renderCredits(item));
      slots.appendChild(article);
    });
  }

  var about = document.getElementById("about");
  function openAbout() { if (about) about.showModal(); }
  var open = document.getElementById("open-about");
  var openFoot = document.getElementById("open-about-foot");
  if (open) open.addEventListener("click", openAbout);
  if (openFoot) openFoot.addEventListener("click", openAbout);
})();
