(function () {
  var TW = 30;
  var TH = 15;
  var ROOM_W = 12;
  var ROOM_D = 14;
  var skins = ["#f3d7bc", "#e4b892", "#c68654", "#8d5a3a", "#5c3a28", "#f7e4cf"];
  var hairs = ["#1a120e", "#3a2418", "#6b4428", "#c4a06a", "#7a3030", "#2c2c34", "#d9d3c8", "#4a3020"];
  var roleCloth = {
    coord: "#2f8f84",
    nurse: "#3d6f9a",
    desk: "#c4923a",
    field: "#6d7a45"
  };
  var coaches = [
    { id: "east", name: "Priya Shah", accent: "#2aa89a", hair: "#2a211c", skin: "#c68654" },
    { id: "west", name: "Owen Blake", accent: "#d06a52", hair: "#3a2418", skin: "#e4b892" },
    { id: "mobile", name: "Marisol Vega", accent: "#6d8eaa", hair: "#1a120e", skin: "#8d5a3a" }
  ];

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function iso(ox, oy, x, y, z) {
    return {
      x: ox + (x - y) * TW,
      y: oy + (x + y) * TH - (z || 0)
    };
  }

  function poly(ctx, pts, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function glow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function lookOf(id) {
    var h = hash(id);
    return {
      skin: skins[h % skins.length],
      hair: hairs[(h >> 3) % hairs.length],
      style: (h >> 6) % 5,
      build: 0.88 + ((h >> 9) % 5) * 0.045,
      glasses: ((h >> 12) % 7) === 0
    };
  }

  function statusOf(p, week) {
    if (week !== 12) {
      var path = p.path[week - 1];
      if (path === "ready") return "ready";
      if (path === "lapsed") return "overdue";
      if (path === "pre") return "pre";
      return "training";
    }
    return p.status;
  }

  function roomOrigin(index) {
    return { x: 1 + index * ROOM_W, y: 1 };
  }

  function postSpot(siteIndex, i) {
    var o = roomOrigin(siteIndex);
    var col = i % 6;
    var row = Math.floor(i / 6);
    return { x: o.x + 0.7 + col * 1.22, y: o.y + 2.7 + row * 1.85 };
  }

  function box(ctx, ox, oy, x, y, w, d, h, top, left, right) {
    var a = iso(ox, oy, x, y, h);
    var b = iso(ox, oy, x + w, y, h);
    var c = iso(ox, oy, x + w, y + d, h);
    var e = iso(ox, oy, x, y + d, h);
    var b0 = iso(ox, oy, x + w, y, 0);
    var c0 = iso(ox, oy, x + w, y + d, 0);
    var e0 = iso(ox, oy, x, y + d, 0);
    poly(ctx, [b, c, c0, b0], right || shade(top, -28));
    poly(ctx, [e, c, c0, e0], left || shade(top, -16));
    poly(ctx, [a, b, c, e], top, "rgba(8,12,16,0.28)");
  }

  function wall(ctx, ox, oy, x1, y1, x2, y2, h, fill) {
    var a = iso(ox, oy, x1, y1);
    var b = iso(ox, oy, x2, y2);
    var c = iso(ox, oy, x2, y2, h);
    var d = iso(ox, oy, x1, y1, h);
    poly(ctx, [a, b, c, d], fill, "rgba(8,12,16,0.35)");
    var capA = iso(ox, oy, x1, y1, h);
    var capB = iso(ox, oy, x2, y2, h);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(capA.x, capA.y);
    ctx.lineTo(capB.x, capB.y);
    ctx.stroke();
  }

  function drawStatus(ctx, status, s) {
    ctx.save();
    ctx.translate(8.2 * s, -10 * s);
    if (status === "ready") {
      ctx.fillStyle = "#f0c36a";
      ctx.beginPath();
      ctx.arc(0, 0, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (status === "coaching") {
      ctx.fillStyle = "#e7d7a2";
      ctx.beginPath();
      ctx.moveTo(0, -2.6 * s);
      ctx.lineTo(2.4 * s, 0);
      ctx.lineTo(0, 2.6 * s);
      ctx.lineTo(-2.4 * s, 0);
      ctx.closePath();
      ctx.fill();
    } else if (status === "gap") {
      ctx.strokeStyle = "#f0b39a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 2.3 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else if (status === "overdue" || status === "lapsed") {
      ctx.strokeStyle = "#f0a0b0";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-2.2 * s, -2.2 * s, 4.4 * s, 4.4 * s);
    } else if (status === "training") {
      ctx.strokeStyle = "#9eb0be";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2.2 * s, 1.6 * s);
      ctx.lineTo(0, -2.2 * s);
      ctx.lineTo(2.2 * s, 1.6 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPerson(ctx, x, y, person, week, scale, pose) {
    var look = lookOf(person.id);
    var status = statusOf(person, week);
    var cloth = roleCloth[person.role] || "#7d8b99";
    var s = 1.82 * scale * look.build;
    var seated = pose === "sit" || pose === "work";
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(0, 2.2 * s, 7.2 * s, 2.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!seated) {
      ctx.fillStyle = "#1c2830";
      ctx.fillRect(-3.4 * s, -1.2 * s, 2.6 * s, 7.2 * s);
      ctx.fillRect(0.8 * s, -1.2 * s, 2.6 * s, 7.2 * s);
    } else {
      ctx.fillStyle = "#1c2830";
      ctx.fillRect(-4.6 * s, 0.4 * s, 3.4 * s, 2.2 * s);
      ctx.fillRect(1.2 * s, 0.4 * s, 3.4 * s, 2.2 * s);
    }

    var bodyTop = seated ? -11 * s : -15 * s;
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(-5.6 * s, bodyTop + 2 * s);
    ctx.lineTo(5.6 * s, bodyTop + 2 * s);
    ctx.lineTo(4.6 * s, seated ? 1.2 * s : -0.4 * s);
    ctx.lineTo(-4.6 * s, seated ? 1.2 * s : -0.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(cloth, 28);
    ctx.fillRect(-5.4 * s, bodyTop + 2.2 * s, 10.8 * s, 1.6 * s);

    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.ellipse(-6.2 * s, bodyTop + 7 * s, 1.7 * s, 3.2 * s, 0.3, 0, Math.PI * 2);
    ctx.ellipse(6.2 * s, bodyTop + 7 * s, 1.7 * s, 3.2 * s, -0.3, 0, Math.PI * 2);
    ctx.fill();

    var headY = bodyTop - 3.6 * s;
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.arc(0, headY, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = look.hair;
    ctx.beginPath();
    if (look.style === 0) {
      ctx.arc(0, headY - 1.1 * s, 4.7 * s, Math.PI * 1.05, Math.PI * -0.05);
    } else if (look.style === 1) {
      ctx.ellipse(0.2 * s, headY - 1.6 * s, 5 * s, 3.4 * s, 0, Math.PI, 0);
      ctx.ellipse(3.4 * s, headY + 0.4 * s, 1.6 * s, 2.6 * s, 0.2, 0, Math.PI * 2);
    } else if (look.style === 2) {
      ctx.arc(0, headY - 0.6 * s, 4.8 * s, Math.PI * 0.95, Math.PI * 0.08);
      ctx.arc(-3.6 * s, headY + 1.2 * s, 2.1 * s, 0, Math.PI * 2);
    } else if (look.style === 3) {
      ctx.ellipse(0, headY - 2.2 * s, 3.2 * s, 2.4 * s, 0, 0, Math.PI * 2);
      ctx.arc(0, headY - 0.4 * s, 4.6 * s, Math.PI, 0);
    } else {
      ctx.arc(0, headY - 0.8 * s, 5 * s, Math.PI * 1.02, Math.PI * -0.02);
      ctx.rect(-5 * s, headY - 0.4 * s, 2.2 * s, 4.4 * s);
    }
    ctx.fill();

    if (look.glasses) {
      ctx.strokeStyle = "rgba(20,24,28,0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-1.7 * s, headY + 0.3 * s, 1.5 * s, 0, Math.PI * 2);
      ctx.arc(1.7 * s, headY + 0.3 * s, 1.5 * s, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawStatus(ctx, status, s);
    ctx.restore();
  }

  function drawCoach(ctx, x, y, coach, scale, labelShift, hideName) {
    var s = 1.55 * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "rgba(240, 196, 106, 0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 4, 13 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 3, 12 * s, 4.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#172028";
    ctx.fillRect(-4.4 * s, -1, 3.3 * s, 10 * s);
    ctx.fillRect(1.2 * s, -1, 3.3 * s, 10 * s);
    ctx.fillStyle = coach.accent;
    ctx.beginPath();
    ctx.moveTo(-8.6 * s, -22 * s);
    ctx.lineTo(8.6 * s, -22 * s);
    ctx.lineTo(7.2 * s, 0);
    ctx.lineTo(-7.2 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = coach.skin;
    ctx.beginPath();
    ctx.ellipse(-9.2 * s, -12 * s, 2.1 * s, 4.2 * s, 0.35, 0, Math.PI * 2);
    ctx.ellipse(9.2 * s, -12 * s, 2.1 * s, 4.2 * s, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(coach.accent, 30);
    ctx.fillRect(-8.2 * s, -22 * s, 16.4 * s, 2.4 * s);
    ctx.fillStyle = coach.skin;
    ctx.beginPath();
    ctx.arc(0, -28 * s, 6.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coach.hair;
    ctx.beginPath();
    ctx.arc(0, -29.6 * s, 6.3 * s, Math.PI * 1.02, Math.PI * -0.02);
    ctx.fill();
    ctx.fillStyle = "#1c2830";
    ctx.beginPath();
    ctx.arc(-2.1 * s, -27.4 * s, 0.7 * s, 0, Math.PI * 2);
    ctx.arc(2.1 * s, -27.4 * s, 0.7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 239, 230, 0.9)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.2 * s, -34.5 * s);
    ctx.lineTo(0, -37.2 * s);
    ctx.lineTo(3.2 * s, -34.5 * s);
    ctx.stroke();
    if (!hideName) {
      ctx.fillStyle = "#f4efe6";
      ctx.font = "600 " + Math.max(10, 11 * scale) + "px IBM Plex Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(coach.name.split(" ")[0], labelShift || 0, 18 * s);
    }
    ctx.restore();
  }

  function drawDesk(ctx, ox, oy, x, y, lit, dimRoom, person, week, fresh) {
    var p = iso(ox, oy, x + 0.48, y + 0.42);
    if (lit) glow(ctx, p.x, p.y + 2, fresh ? 62 : (dimRoom ? 40 : 48), fresh ? "rgba(255, 214, 120, 0.62)" : "rgba(255, 206, 112, 0.40)");
    var chair = iso(ox, oy, x + 0.48, y + 0.72, 5);
    ctx.fillStyle = lit ? "#3e4c44" : "#2a333c";
    ctx.beginPath();
    ctx.ellipse(chair.x, chair.y, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    var top = lit ? "#7a8a62" : (dimRoom ? "#2a3138" : "#3a4650");
    box(ctx, ox, oy, x + 0.04, y, 0.94, 0.5, lit ? 10 : 7, top, shade(top, -14), shade(top, -26));
    var screen = iso(ox, oy, x + 0.5, y + 0.16, lit ? 18 : 13);
    ctx.fillStyle = lit ? "#d7f0e8" : "#343e48";
    ctx.fillRect(screen.x - 7, screen.y - 6, 14, 9);
    if (lit) {
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(screen.x - 6, screen.y - 5, 12, 3);
    }
    var lamp = iso(ox, oy, x + 0.86, y + 0.18, lit ? 16 : 12);
    ctx.fillStyle = lit ? (fresh ? "#fff1c2" : "#f6d48a") : "#3a444e";
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, lit ? (fresh ? 5.2 : 4.1) : 2.1, 0, Math.PI * 2);
    ctx.fill();
    if (person) {
      var seat = iso(ox, oy, x + 0.5, y + 0.78);
      drawPerson(ctx, seat.x, seat.y, person, week, 1.02, "work");
    }
  }

  function drawBed(ctx, ox, oy, x, y, dim) {
    box(ctx, ox, oy, x, y, 1.7, 0.85, 8, dim ? "#3a4048" : "#4a5c68", dim ? "#2c3238" : "#364650", dim ? "#242a30" : "#2c3a44");
    var pillow = iso(ox, oy, x + 0.28, y + 0.28, 11);
    ctx.fillStyle = dim ? "#6a727a" : "#d5e2ea";
    ctx.beginPath();
    ctx.ellipse(pillow.x, pillow.y, 7, 3.4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBench(ctx, ox, oy, x, y, w, dim) {
    box(ctx, ox, oy, x, y, w, 0.55, 7, dim ? "#3a342f" : "#4a433c", dim ? "#2c2824" : "#3a342e", dim ? "#241f1c" : "#2e2924");
  }

  function drawChair(ctx, ox, oy, x, y, filled) {
    var p = iso(ox, oy, x, y, 4);
    ctx.fillStyle = filled ? "#c4a15a" : "#3a4652";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = filled ? "#e0c27a" : "#2c3842";
    ctx.fillRect(p.x - 4, p.y - 8, 8, 6);
  }

  function drawVan(ctx, ox, oy, t) {
    var drift = t ? Math.sin(t / 1800) * 0.15 : 0;
    var p = iso(ox, oy, 30.2 + drift, 12.2);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(6, 12, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    poly(ctx, [
      { x: -34, y: -6 }, { x: 8, y: -26 }, { x: 28, y: -16 }, { x: 28, y: 4 }, { x: -12, y: 16 }, { x: -34, y: 6 }
    ], "#e0ccaa", "rgba(40,30,20,0.4)");
    poly(ctx, [
      { x: 8, y: -26 }, { x: 28, y: -16 }, { x: 46, y: -8 }, { x: 46, y: 8 }, { x: 28, y: 4 }, { x: 28, y: -16 }
    ], "#d2bc98", "rgba(40,30,20,0.35)");
    ctx.fillStyle = "#7eacc4";
    ctx.fillRect(-22, -16, 18, 11);
    ctx.fillStyle = "#6a98b0";
    ctx.fillRect(30, -14, 12, 9);
    ctx.fillStyle = "#c45c48";
    ctx.fillRect(-8, -4, 22, 3);
    ctx.fillStyle = "#1a2228";
    ctx.beginPath();
    ctx.arc(-14, 9, 5.5, 0, Math.PI * 2);
    ctx.arc(16, 6, 5.5, 0, Math.PI * 2);
    ctx.arc(36, 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f0c36a";
    ctx.beginPath();
    ctx.arc(44, -2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRoom(ctx, ox, oy, index, dim, doorsOpen, morning) {
    var o = roomOrigin(index);
    var lampsNow = typeof dim === "number" ? dim : (dim ? 1 : 3);
    var floor = index === 1 ? (lampsNow < 2 && !(morning > 0.45) ? "#2a2428" : "#3a342c") : index === 2 ? "#243038" : "#27343c";
    var morningLift = morning > 0.2 ? Math.round(22 * morning) : 0;
    for (var x = 0; x < ROOM_W; x++) {
      for (var y = 0; y < ROOM_D; y++) {
        var shadeAmt = (((x + y) % 2 === 0) ? 0 : -7) + morningLift;
        var fill = shade(floor, shadeAmt);
        poly(ctx, [
          iso(ox, oy, o.x + x, o.y + y),
          iso(ox, oy, o.x + x + 1, o.y + y),
          iso(ox, oy, o.x + x + 1, o.y + y + 1),
          iso(ox, oy, o.x + x, o.y + y + 1)
        ], fill, "rgba(255,255,255,0.03)");
      }
    }

    var wallFill = index === 1 ? "#3c3438" : "#354652";
    var wallH = 52;
    wall(ctx, ox, oy, o.x, o.y, o.x + ROOM_W, o.y, wallH, wallFill);
    wall(ctx, ox, oy, o.x, o.y, o.x, o.y + ROOM_D, wallH, shade(wallFill, -12));
    if (index === 2) wall(ctx, ox, oy, o.x + ROOM_W, o.y, o.x + ROOM_W, o.y + ROOM_D, wallH - 4, shade(wallFill, -18));

    // front wall with door
    wall(ctx, ox, oy, o.x, o.y + ROOM_D, o.x + 3.8, o.y + ROOM_D, 24, shade(wallFill, -8));
    wall(ctx, ox, oy, o.x + 6.6, o.y + ROOM_D, o.x + ROOM_W, o.y + ROOM_D, 24, shade(wallFill, -8));
    var lamps = lampsNow;
    var dark = lamps < 2 && !(morning > 0.45);
    var doorL = iso(ox, oy, o.x + 3.8, o.y + ROOM_D, 20);
    var doorR = iso(ox, oy, o.x + 6.6, o.y + ROOM_D, 20);
    ctx.strokeStyle = doorsOpen ? "rgba(240,196,106,0.9)" : (dark ? "rgba(180,120,90,0.35)" : "rgba(240,196,106,0.55)");
    ctx.lineWidth = doorsOpen ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(doorL.x, doorL.y);
    ctx.lineTo(doorR.x, doorR.y);
    ctx.stroke();
    if (doorsOpen) {
      var spill = iso(ox, oy, o.x + 5.2, o.y + ROOM_D + 0.4);
      glow(ctx, spill.x, spill.y, 36, "rgba(240,196,106,0.28)");
    }
    ctx.lineWidth = 1;

    for (var L = 0; L < 3; L++) {
      var lp = iso(ox, oy, o.x + 2.2 + L * 3.1, o.y + 1.1, 40);
      var on = L < lamps;
      if (on) glow(ctx, lp.x, lp.y + 22, dark ? 34 : (morning > 0.4 ? 96 : 82), dark ? "rgba(180,110,80,0.12)" : "rgba(255, 214, 140, 0.28)");
      ctx.fillStyle = on ? (morning > 0.4 ? "#fff4d2" : "#e7f1f4") : "#4a403c";
      ctx.fillRect(lp.x - 9, lp.y - 2, 18, 3.5);
    }

    drawBed(ctx, ox, oy, o.x + 0.7, o.y + 0.7, dark);
    drawBed(ctx, ox, oy, o.x + 2.7, o.y + 0.7, dark);
    drawBed(ctx, ox, oy, o.x + 4.7, o.y + 0.7, dark);

    // clinic station chairs
    var clinicSlots = index === 2 ? 6 : 8;
    for (var c = 0; c < clinicSlots; c++) {
      drawChair(ctx, ox, oy, o.x + 8.15 + (c % 2) * 0.7, o.y + 1.15 + Math.floor(c / 2) * 0.55, false);
    }
    // sign-off chairs beside the coach
    var signSlots = index === 2 ? 3 : 4;
    for (var s = 0; s < signSlots; s++) {
      drawChair(ctx, ox, oy, o.x + 10.3, o.y + 3.6 + s * 0.7, false);
    }

    drawBench(ctx, ox, oy, o.x + 0.6, o.y + 10.5, 8.2, dark);
    if (index === 1) drawBench(ctx, ox, oy, o.x + 0.6, o.y + 11.7, 8.2, dark);

    if (dark) {
      var shadeP = iso(ox, oy, o.x + 5.5, o.y + 6.5);
      glow(ctx, shadeP.x, shadeP.y, 160, "rgba(8,6,8,0.28)");
    }
  }

  function layoutPeople(people, week) {
    var sites = ["east", "west", "mobile"];
    var placed = [];
    sites.forEach(function (siteId, siteIndex) {
      var roster = people.filter(function (p) { return p.site === siteId; }).slice().sort(function (a, b) {
        return a.id < b.id ? -1 : 1;
      });
      var ready = [];
      var queue = [];
      var hold = [];
      roster.forEach(function (p) {
        var status = statusOf(p, week);
        if (status === "ready") ready.push(p);
        else if (status === "coaching") queue.push(p);
        else hold.push(p);
      });
      for (var i = 0; i < 24; i++) {
        var spot = postSpot(siteIndex, i);
        var occupant = ready[i] || null;
        placed.push({
          kind: "post",
          siteIndex: siteIndex,
          post: spot,
          lit: !!occupant,
          person: occupant
        });
      }
      queue.forEach(function (p, i) {
        var o = roomOrigin(siteIndex);
        placed.push({
          person: p,
          siteIndex: siteIndex,
          x: o.x + 8.35,
          y: o.y + 4.7 + i * 0.95,
          pose: "stand",
          kind: "queue"
        });
      });
      hold.forEach(function (p, i) {
        var o = roomOrigin(siteIndex);
        var cols = siteIndex === 1 ? 8 : 5;
        var col = i % cols;
        var row = Math.floor(i / cols);
        placed.push({
          person: p,
          siteIndex: siteIndex,
          x: o.x + 0.9 + col * 1.05,
          y: o.y + 10.7 + row * 1.15,
          pose: "sit",
          kind: "hold"
        });
      });
    });
    return placed;
  }

  function draw(canvas, state) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = canvas.clientWidth || 1200;
    var cssH = canvas.clientHeight || 680;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    var morning = state.morning || 0;
    var bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, morning > 0.4 ? "#3a4a58" : "#172028");
    bg.addColorStop(1, morning > 0.4 ? "#24303a" : "#0c1116");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    var fullBounds = [[0.8, 0.8], [36.6, 0.8], [36.6, 15.2], [0.8, 15.2]];
    var bounds = fullBounds;
    var cameraT = state.cameraT || 0;
    var focusSite = state.focusSite || (cameraT > 0 ? state.cameraSite : null);
    if (focusSite && (state.focusSite || cameraT > 0)) {
      var fi = ["east", "west", "mobile"].indexOf(focusSite);
      var fo = roomOrigin(fi < 0 ? 0 : fi);
      var focusBounds = [[fo.x - 0.3, fo.y - 0.2], [fo.x + ROOM_W + 0.4, fo.y - 0.2], [fo.x + ROOM_W + 0.4, fo.y + ROOM_D + 0.6], [fo.x - 0.3, fo.y + ROOM_D + 0.6]];
      var t = state.focusSite ? 1 : cameraT;
      bounds = fullBounds.map(function (pt, i) {
        return [pt[0] + (focusBounds[i][0] - pt[0]) * t, pt[1] + (focusBounds[i][1] - pt[1]) * t];
      });
    }
    bounds.forEach(function (pt) {
      var p = iso(0, 0, pt[0], pt[1]);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    });
    var floorMinY = minY;
    minY -= 58;
    var insetBottom = state.insetBottom || 0;
    var scale = Math.min((cssW - 8) / (maxX - minX), (cssH - insetBottom - 8) / (maxY - minY));
    if (state.focusSite) {
      scale = (cssW - 8) / (maxX - minX);
      var floorH = (maxY - floorMinY) * scale;
      if (floorH > cssH - 40) scale *= (cssH - 40) / floorH;
    } else if (cameraT > 0) scale *= 1.22 + 0.38 * cameraT;
    else scale *= 1.16;
    var ox = (cssW - (maxX - minX) * scale) / 2 - minX * scale;
    var oy = ((cssH - insetBottom) - (maxY - minY) * scale) / 2 - minY * scale;
    if (state.focusSite) {
      var placedH = (maxY - floorMinY) * scale;
      var floorTop = Math.max(20, (cssH - placedH) / 2);
      if (floorTop + placedH > cssH - 18) floorTop = Math.max(16, cssH - 18 - placedH);
      oy = floorTop - floorMinY * scale;
    }
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    if (state.focusSite || cameraT > 0.92) {
      var clipIndex = ["east", "west", "mobile"].indexOf(state.focusSite || state.cameraSite);
      var clipO = roomOrigin(clipIndex < 0 ? 0 : clipIndex);
      ctx.beginPath();
      var clipPts = [
        iso(0, 0, clipO.x - 0.2, clipO.y - 0.2, 56),
        iso(0, 0, clipO.x + ROOM_W + 0.3, clipO.y - 0.2, 56),
        iso(0, 0, clipO.x + ROOM_W + 0.3, clipO.y + ROOM_D + 0.9),
        iso(0, 0, clipO.x - 0.2, clipO.y + ROOM_D + 0.9)
      ];
      ctx.moveTo(clipPts[0].x, clipPts[0].y);
      clipPts.forEach(function (pt) { ctx.lineTo(pt.x, pt.y); });
      ctx.closePath();
      ctx.clip();
    }

    // outer ground
    for (var gx = 0; gx < 38; gx++) {
      for (var gy = 0; gy < 16; gy++) {
        poly(ctx, [
          iso(0, 0, gx, gy),
          iso(0, 0, gx + 1, gy),
          iso(0, 0, gx + 1, gy + 1),
          iso(0, 0, gx, gy + 1)
        ], ((gx + gy) % 2) ? "#1a232c" : "#172028");
      }
    }

    var lights = state.lights || { east: 3, west: 1, mobile: 2 };
    drawRoom(ctx, 0, 0, 0, lights.east, state.doorsOpen, morning);
    drawRoom(ctx, 0, 0, 1, lights.west, state.doorsOpen, morning);
    drawRoom(ctx, 0, 0, 2, lights.mobile, state.doorsOpen, morning);

    // interior doors between rooms
    [1, 2].forEach(function (index) {
      var o = roomOrigin(index);
      var wallFill = index === 1 ? "#3c3438" : "#354652";
      wall(ctx, 0, 0, o.x, o.y, o.x, o.y + 5.2, 48, shade(wallFill, -14));
      wall(ctx, 0, 0, o.x, o.y + 7.4, o.x, o.y + ROOM_D, 48, shade(wallFill, -14));
    });

    // front corridor
    for (var cx = 1; cx < 37; cx++) {
      poly(ctx, [
        iso(0, 0, cx, 15),
        iso(0, 0, cx + 1, 15),
        iso(0, 0, cx + 1, 15.8),
        iso(0, 0, cx, 15.8)
      ], "#1c262f", "rgba(255,255,255,0.03)");
    }

    [0, 1, 2].forEach(function (index) {
      var o = roomOrigin(index);
      poly(ctx, [
        iso(0, 0, o.x + 7.9, o.y + 4.3),
        iso(0, 0, o.x + 8.9, o.y + 4.3),
        iso(0, 0, o.x + 8.9, o.y + 9.4),
        iso(0, 0, o.x + 7.9, o.y + 9.4)
      ], index === 1 ? "rgba(196, 140, 90, 0.16)" : "rgba(232, 206, 140, 0.14)");
    });

    var placed = layoutPeople(state.people, state.week);
    var actors = state.actors || {};
    var preview = state.previewIds || {};
    var drawables = [];
    var hits = [];
    placed.forEach(function (item) {
      if (item.kind === "post") {
        var away = item.person && actors[item.person.id];
        drawables.push({
          depth: item.post.x + item.post.y + 0.4,
          draw: function () {
            var fresh = item.person && state.freshIds && state.freshIds[item.person.id];
            var westDim = item.siteIndex === 1 && lights.west < 2 && !(morning > 0.45);
            drawDesk(ctx, 0, 0, item.post.x, item.post.y, item.lit, westDim, away ? null : item.person, state.week, fresh || (state.morning > 0.55 && item.lit));
          }
        });
        if (item.person && !away) {
          hits.push({ kind: "person", id: item.person.id, x: item.post.x + 0.5, y: item.post.y + 0.78, site: ["east", "west", "mobile"][item.siteIndex] });
        }
      } else if (!actors[item.person.id]) {
        drawables.push({
          depth: item.x + item.y + 0.15,
          draw: function () {
            var p = iso(0, 0, item.x, item.y);
            if (preview[item.person.id]) {
              ctx.strokeStyle = "#f0c36a";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(p.x, p.y - 8, 12, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (state.hoverId === item.person.id || state.focusId === item.person.id) {
              ctx.strokeStyle = "#f4efe6";
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(p.x, p.y - 10, 14, 0, Math.PI * 2);
              ctx.stroke();
            }
            drawPerson(ctx, p.x, p.y, item.person, state.week, 1, item.pose);
          }
        });
        hits.push({ kind: "person", id: item.person.id, x: item.x, y: item.y, site: item.person.site });
      }
    });
    Object.keys(actors).forEach(function (id) {
      var person = state.people.filter(function (p) { return p.id === id; })[0];
      var actor = actors[id];
      if (!person || !actor) return;
      drawables.push({
        depth: actor.x + actor.y + 0.2,
        draw: function () {
          var p = iso(0, 0, actor.x, actor.y);
          drawPerson(ctx, p.x, p.y, person, state.week, 1, actor.pose || "stand");
        }
      });
      hits.push({ kind: "person", id: id, x: actor.x, y: actor.y, site: person.site });
    });
    coaches.forEach(function (coach, index) {
      var home = coachHome(index, state);
      var pose = (state.coaches && state.coaches[coach.id]) || home;
      if (state.carry && state.carry.id === coach.id) return;
      drawables.push({
        depth: pose.x + pose.y,
        draw: function () {
          var p = iso(0, 0, pose.x, pose.y);
          drawCoach(ctx, p.x, p.y, coach, 1, pose.labelShift || 0, !!state.focusSite);
        }
      });
      hits.push({ kind: "coach", id: coach.id, x: pose.x, y: pose.y, site: coach.id });
    });
    drawables.push({
      depth: 27.4 + 11.4,
      draw: function () { drawVan(ctx, 0, 0, state.time || 0); }
    });
    drawables.sort(function (a, b) { return a.depth - b.depth; });
    drawables.forEach(function (d) { d.draw(); });

    var labels = ["East clinic", "West clinic", "Mobile bay"];
    if (!state.focusSite) {
      labels.forEach(function (text, index) {
        var o = roomOrigin(index);
        var p = iso(0, 0, o.x + 6, o.y + 0.15, 46);
        ctx.fillStyle = index === 1 ? "#f0c2b4" : "#e7eef3";
        ctx.font = "700 13px IBM Plex Sans, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(text, p.x, p.y);
      });
    }

    if (state.carry) {
      var carried = coaches.filter(function (c) { return c.id === state.carry.id; })[0];
      if (carried) {
        var cp = iso(0, 0, state.carry.x, state.carry.y);
        drawCoach(ctx, cp.x, cp.y - 8, carried, 1.08, 0, !!state.focusSite);
      }
    }

    if (state.station && state.station.site) {
      var siteIndex = ["east", "west", "mobile"].indexOf(state.station.site);
      var so = roomOrigin(siteIndex);
      var sp = iso(0, 0, so.x + 8.4, so.y + 1.6, 8);
      glow(ctx, sp.x, sp.y, 28, "rgba(240,196,106,0.28)");
      if (state.station.label) {
        ctx.fillStyle = "#f4efe6";
        ctx.font = "600 11px IBM Plex Sans, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(state.station.label, sp.x, sp.y - 16);
      }
    }

    if (state.dropSite) {
      var di = ["east", "west", "mobile"].indexOf(state.dropSite);
      var d0 = roomOrigin(di);
      ctx.strokeStyle = "rgba(240,196,106,0.85)";
      ctx.lineWidth = 2;
      poly(ctx, [
        iso(0, 0, d0.x, d0.y),
        iso(0, 0, d0.x + ROOM_W, d0.y),
        iso(0, 0, d0.x + ROOM_W, d0.y + ROOM_D),
        iso(0, 0, d0.x, d0.y + ROOM_D)
      ], null, "rgba(240,196,106,0.9)");
    }

    ctx.restore();

    if (state.focusSite) {
      var focusIndex = ["east", "west", "mobile"].indexOf(state.focusSite);
      var focusOrigin = roomOrigin(focusIndex < 0 ? 0 : focusIndex);
      var roomLabel = iso(0, 0, focusOrigin.x + 6, focusOrigin.y + 0.15, 46);
      var roomName = labels[focusIndex < 0 ? 0 : focusIndex];
      ctx.font = "700 12px IBM Plex Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = focusIndex === 1 ? "#f0c2b4" : "#e7eef3";
      var roomHalf = ctx.measureText(roomName).width / 2;
      var roomX = Math.max(roomHalf + 6, Math.min(cssW - roomHalf - 6, ox + roomLabel.x * scale));
      var roomY = Math.max(16, oy + roomLabel.y * scale);
      ctx.fillText(roomName, roomX, roomY);
      coaches.forEach(function (coach, index) {
        if (state.carry && state.carry.id === coach.id) return;
        var pose = (state.coaches && state.coaches[coach.id]) || coachHome(index, state);
        if (pose.x < focusOrigin.x - 0.4 || pose.x > focusOrigin.x + ROOM_W + 0.6 || pose.y < focusOrigin.y - 0.4 || pose.y > focusOrigin.y + ROOM_D + 0.8) return;
        var cp = iso(0, 0, pose.x, pose.y);
        var cx = ox + cp.x * scale;
        var cy = oy + cp.y * scale;
        if (cx < 0 || cx > cssW || cy < 0 || cy > cssH) return;
        var coachName = coach.name.split(" ")[0];
        ctx.font = "600 12px IBM Plex Sans, sans-serif";
        ctx.fillStyle = "#f4efe6";
        var coachHalf = ctx.measureText(coachName).width / 2;
        cx = Math.max(coachHalf + 4, Math.min(cssW - coachHalf - 4, cx));
        ctx.fillText(coachName, cx, Math.min(cssH - 4, cy + 18));
      });
    }

    var tip = null;
    if (state.hoverId || state.focusId) {
      var tipId = state.hoverId || state.focusId;
      var tipHit = hits.filter(function (h) { return h.id === tipId; })[0];
      var tipPerson = state.people.filter(function (p) { return p.id === tipId; })[0];
      if (tipHit && tipPerson) {
        var tp = iso(0, 0, tipHit.x, tipHit.y);
        tip = {
          x: ox + tp.x * scale,
          y: oy + (tp.y - 28) * scale,
          text: tipPerson.name
        };
        ctx.fillStyle = "rgba(16,22,28,0.92)";
        ctx.font = "600 12px IBM Plex Sans, sans-serif";
        var tw = ctx.measureText(tip.text).width + 12;
        ctx.fillRect(tip.x - tw / 2, tip.y - 16, tw, 18);
        ctx.fillStyle = "#f4efe6";
        ctx.textAlign = "center";
        ctx.fillText(tip.text, tip.x, tip.y - 3);
      }
    }

    canvas._floor = {
      scale: scale,
      ox: ox,
      oy: oy,
      focusSite: state.focusSite || null,
      placed: placed,
      hits: hits.map(function (hit) {
        var p = iso(0, 0, hit.x, hit.y);
        return { kind: hit.kind, id: hit.id, site: hit.site, x: ox + p.x * scale, y: oy + p.y * scale };
      }),
      rooms: ["east", "west", "mobile"].map(function (site, index) {
        var o = roomOrigin(index);
        function project(pts) {
          return pts.map(function (pt) {
            var p = iso(0, 0, pt[0], pt[1]);
            return { x: ox + p.x * scale, y: oy + p.y * scale };
          });
        }
        var c = iso(0, 0, o.x + ROOM_W / 2, o.y + ROOM_D / 2);
        return {
          site: site,
          corners: project([[o.x, o.y], [o.x + ROOM_W, o.y], [o.x + ROOM_W, o.y + ROOM_D], [o.x, o.y + ROOM_D]]),
          pad: project([[o.x - 0.2, o.y - 0.15], [o.x + ROOM_W + 0.2, o.y - 0.15], [o.x + ROOM_W + 0.2, o.y + ROOM_D + 0.85], [o.x - 0.2, o.y + ROOM_D + 0.85]]),
          cx: ox + c.x * scale,
          cy: oy + c.y * scale
        };
      })
    };
  }

  function coachHome(index, state) {
    var o = roomOrigin(index);
    var step = 0;
    if (state && state.time && !state.reduced) step = Math.sin(state.time / 1400 + index) * 0.35;
    return { x: o.x + 9.15, y: o.y + 3.2 + step };
  }

  function stationSpot(siteId, slot) {
    var index = ["east", "west", "mobile"].indexOf(siteId);
    var o = roomOrigin(index);
    if (slot === "signoff") return { x: o.x + 8.3, y: o.y + 3.6 };
    return { x: o.x + 8.5, y: o.y + 2.1 };
  }

  function homeOf(person, people, week) {
    var placed = layoutPeople(people, week);
    for (var i = 0; i < placed.length; i++) {
      var item = placed[i];
      if (item.kind === "post" && item.person && item.person.id === person.id) {
        return { x: item.post.x + 0.5, y: item.post.y + 0.78, pose: "work" };
      }
      if (item.person && item.person.id === person.id) {
        return { x: item.x, y: item.y, pose: item.pose };
      }
    }
    return { x: 4, y: 4, pose: "stand" };
  }

  function localPoint(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var view = canvas._floor;
    if (!view) return null;
    return {
      x: (clientX - rect.left - view.ox) / view.scale,
      y: (clientY - rect.top - view.oy) / view.scale
    };
  }

  function pointInPoly(x, y, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      var hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function edgeDepth(x, y, pts) {
    var best = Infinity;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var ax = pts[j].x, ay = pts[j].y, bx = pts[i].x, by = pts[i].y;
      var dx = bx - ax, dy = by - ay;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (len * len)));
      var px = ax + dx * t, py = ay + dy * t;
      var d = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
      if (d < best) best = d;
    }
    return best;
  }

  function siteAt(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;
    var rooms = (canvas._floor && canvas._floor.rooms) || [];
    if (canvas._floor && canvas._floor.focusSite) {
      rooms = rooms.filter(function (room) { return room.site === canvas._floor.focusSite; });
    }
    function pick(key) {
      var best = null;
      var bestD = -1;
      rooms.forEach(function (room) {
        if (!pointInPoly(x, y, room[key])) return;
        var d = edgeDepth(x, y, room[key]);
        if (d > bestD) {
          bestD = d;
          best = room.site;
        }
      });
      return best;
    }
    return pick("corners") || pick("pad");
  }

  function hit(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;
    var hits = (canvas._floor && canvas._floor.hits) || [];
    var best = null;
    var bestD = 18;
    hits.forEach(function (item) {
      var dx = item.x - x;
      var dy = item.y - 12 - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    });
    return best;
  }

  function worldFromClient(canvas, clientX, clientY) {
    var local = localPoint(canvas, clientX, clientY);
    if (!local) return null;
    var a = local.x / TW;
    var b = local.y / TH;
    return { x: (a + b) / 2, y: (b - a) / 2 };
  }

  window.TRAINING_FLOOR = {
    draw: draw,
    statusOf: statusOf,
    lookOf: lookOf,
    hit: hit,
    siteAt: siteAt,
    homeOf: homeOf,
    stationSpot: stationSpot,
    coachHome: function (siteId, state) { return coachHome(["east", "west", "mobile"].indexOf(siteId), state); },
    visitorSpot: function (siteId, index) {
      var o = roomOrigin(["east", "west", "mobile"].indexOf(siteId));
      return { x: o.x + 6.15, y: o.y + 3.35 + index * 1.85, labelShift: index ? 18 : -18 };
    },
    worldFromClient: worldFromClient
  };
})();
