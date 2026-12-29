/* Sample training films for the showcase video page. */
window.SHOWCASE_VIDEOS = {
  enabled: true,
  videos: [
    {
      title: "The 3-Part Shift Handoff",
      duration: "1:19",
      description: "A short workplace training video that teaches a three-part shift handoff, with a worked example and a quick check.",
      src: "the-3-part-shift-handoff.mp4",
      poster: "the-3-part-shift-handoff-poster.jpg",
      captions: "the-3-part-shift-handoff.vtt",
      music: {
        title: "Clean Soul",
        artist: "Kevin MacLeod",
        site: "https://incompetech.com",
        siteLabel: "incompetech.com",
        license: "Creative Commons Attribution 4.0",
        licenseUrl: "http://creativecommons.org/licenses/by/4.0/"
      }
    },
    {
      title: "Why Time Zones Zig-Zag",
      duration: "1:12",
      description: "A short map explainer on how Earth's rotation sets the time zone grid and why real borders bend around communities.",
      src: "why-time-zones-zig-zag.mp4",
      poster: "why-time-zones-zig-zag-poster.jpg",
      captions: "why-time-zones-zig-zag.vtt",
      music: {
        title: "Beauty Flow",
        artist: "Kevin MacLeod",
        site: "https://incompetech.com",
        siteLabel: "incompetech.com",
        license: "Creative Commons Attribution 4.0",
        licenseUrl: "http://creativecommons.org/licenses/by/4.0/"
      },
      sources: [
        { label: "U.S. DOT Bureau of Transportation Statistics time zones", href: "https://geodata.bts.gov/" },
        { label: "U.S. Census Bureau TIGER/Line counties" },
        { label: "Natural Earth basemaps", href: "https://www.naturalearthdata.com/" },
        { label: "National Park Service Joshua Tree sunset timelapse", href: "https://commons.wikimedia.org/wiki/File:Timelapse_Joshua_Tree_Clouds_and_Sunset_Near_West_Entrance.webm" },
        { label: "GazeboJake Chicago skyline, CC0", href: "https://commons.wikimedia.org/wiki/File:Chicago_Loop_Skyline_at_Sunset.jpg" }
      ]
    }
  ]
};
