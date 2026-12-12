(() => {
  // Use "hud" for a fixed chapter caption and "bubble" for nearby object captions.
  // Bubble anchors are offsets from an object's groundline unless they set origin: "canvas".
  window.JOURNEY_CONTENT = {
    levels: [
      {
        id: "theatre",
        captionMode: "bubble",
        title: "Music School / Theatre",
        signTitle: "7 Years of Piano Education",
        signDetail: "Music School No. 15 named after Rauf Hajiyev",
        captionObjects: [
          {
            id: "piano",
            caption: "7 Years of Piano Education · Music School No. 15 named after Rauf Hajiyev",
            position: 740 / 2700,
            parallax: .9,
            anchor: { x: 112, y: -195 }
          }
        ]
      },
      {
        id: "sat",
        captionMode: "bubble",
        title: "SAT Journey",
        achievement: "I SCORED 1550!",
        carriesBook: true,
        captionObjects: [
          {
            id: "sat-study",
            caption: "I study for the SAT",
            position: .2,
            anchor: { x: 70, y: -137 }
          },
          {
            id: "sat-score",
            captionKey: "achievement",
            position: .4,
            anchor: { x: 0, y: -233 }
          }
        ]
      },
      {
        id: "university",
        captionMode: "hud",
        title: "ADA University",
        achievement: "I GOT ACCEPTED TO ADA UNIVERSITY!",
        program: "Computer Science"
      },
      {
        id: "personal",
        captionMode: "bubble",
        title: "Skills & Hobbies",
        exitCaption: "Thanks for walking with me.",
        // Edit the order, labels, or captions here; positions are fractions of the level width.
        items: [
          { id: "reading", label: "READING", caption: "I read to slow down and escape into other worlds.", position: .18, anchor: { x: 0, y: -168 } },
          { id: "singing", label: "SINGING", caption: "I sing for fun, and it goes well with my years of piano.", position: .38, anchor: { x: 0, y: -168 } },
          { id: "drawing", label: "DRAWING", caption: "I draw to relax and to bring my ideas to life.", position: .58, anchor: { x: 0, y: -168 } },
          { id: "coding", label: "CODING", caption: "I build websites with HTML, CSS, JavaScript and Git.", position: .78, anchor: { x: 0, y: -168 } }
        ],
        captionObjects: [
          {
            id: "personal-exit",
            captionKey: "exitCaption",
            position: 2530 / 2700,
            anchor: { x: 55, y: -220 }
          }
        ]
      }
    ]
  };
})();
