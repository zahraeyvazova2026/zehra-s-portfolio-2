(() => {
  window.JOURNEY_CONTENT = {
    levels: [
      {
        id: "music-school",
        title: "Music School",
        facts: [
          "Music School No. 15 named after Rauf Hajiyev",
          "Piano",
          "7 years"
        ],
        note: "[EDIT ME: what music meant to me]",
        captions: [
          { id: "music-sat-study", text: "I study for the SAT" }
        ],
        items: [
          {
            id: "piano",
            title: "Piano",
            icon: "piano",
            position: .72,
            facts: [
              "Music School No. 15 named after Rauf Hajiyev",
              "Piano",
              "7 years"
            ],
            description: "[EDIT ME: what music meant to me]"
          },
          {
            id: "sat-study-book",
            title: "SAT Study Book",
            icon: "book",
            position: .87,
            carryBook: true,
            hideWhenCollected: true,
            facts: [],
            description: "[EDIT ME: add a short note about SAT study]"
          }
        ]
      },
      {
        id: "sat",
        title: "SAT",
        facts: [],
        note: "",
        captions: [
          { id: "sat-study", text: "I study for the SAT" },
          { id: "sat-score", text: "I scored 1550", badge: "1550" }
        ],
        items: []
      },
      {
        id: "ada-university",
        title: "ADA University",
        facts: [
          "ADA University",
          "Computer Science",
          "2026 intake"
        ],
        note: "",
        captions: [
          { id: "ada-acceptance", text: "I have been accepted to the CS major at ADA University" },
          { id: "ada-program", text: "Computer Science, class of 2026 intake" },
          { id: "ada-excitement", text: "[EDIT ME: what excites me about CS]" }
        ],
        items: []
      },
      {
        id: "projects",
        title: "Projects",
        facts: [],
        note: "[EDIT ME: add a short projects introduction]",
        captions: [
          { id: "projects-highlight", text: "[EDIT ME: project highlight]" }
        ],
        items: [
          { id: "project-one", title: "Project 1", icon: "project", glyph: "01", position: .2, facts: [], description: "[EDIT ME: add an accurate description of Project 1]" },
          { id: "hour-of-code", title: "Hour of Code", icon: "project", glyph: "</>", position: .51, facts: [], description: "[EDIT ME: add an accurate description of Hour of Code]" },
          { id: "robotics", title: "Robotics", icon: "project", glyph: "+", position: .82, facts: [], description: "[EDIT ME: add an accurate description of Robotics]" }
        ]
      },
      {
        id: "skills",
        title: "Skills",
        facts: [],
        note: "[EDIT ME: add a short skills introduction]",
        captions: [
          { id: "skills-highlight", text: "[EDIT ME: skill highlight]" }
        ],
        items: [
          { id: "skill-one", title: "[EDIT ME: skill 1]", icon: "skill", position: .12, facts: [], description: "[EDIT ME: add a short note about this skill]" },
          { id: "skill-two", title: "[EDIT ME: skill 2]", icon: "skill", position: .27, facts: [], description: "[EDIT ME: add a short note about this skill]" },
          { id: "skill-html", title: "HTML", icon: "skill", position: .42, facts: [], description: "[EDIT ME: add a short note about this skill]" },
          { id: "skill-css", title: "CSS", icon: "skill", position: .57, facts: [], description: "[EDIT ME: add a short note about this skill]" },
          { id: "skill-javascript", title: "JavaScript", icon: "skill", position: .72, facts: [], description: "[EDIT ME: add a short note about this skill]" },
          { id: "skill-git", title: "Git", icon: "skill", position: .87, facts: [], description: "[EDIT ME: add a short note about this skill]" }
        ]
      },
      {
        id: "contact",
        title: "Get in touch",
        facts: [],
        note: "[EDIT ME: add a closing line]",
        captions: [
          { id: "contact-caption", text: "[EDIT ME: closing message]" }
        ],
        items: []
      }
    ],
    contact: {
      githubUrl: "[EDIT ME: replace with your GitHub profile URL]",
      githubLabel: "[EDIT ME: add your GitHub profile URL]",
      email: ""
    }
  };
})();
