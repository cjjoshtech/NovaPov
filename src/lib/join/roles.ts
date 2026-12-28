export const JOIN_CATEGORIES = [
  {
    id: "newsroom",
    name: "Newsroom & Journalism",
    purpose: "Find, check and write the stories NovaPov publishes.",
    roles: ["Beat writer (Technology)", "Beat writer (Science)", "Beat writer (Culture)", "Beat writer (Gaming)", "Reporter", "Fact-checker", "Proofreader", "Other newsroom role"],
  },
  {
    id: "creative",
    name: "Creative Studio",
    purpose: "Make the visuals that go with our stories.",
    roles: ["Graphic designer", "Thumbnail and cover designer", "Illustrator", "Video editor", "Other creative role"],
  },
  {
    id: "technology",
    name: "Technology & Product",
    purpose: "Help test, review and improve the NovaPov website and apps.",
    roles: ["Web developer", "UI/UX designer", "Software tester", "Other technical role"],
  },
  {
    id: "audience",
    name: "Audience, Social Media & Growth",
    purpose: "Reach readers and look after our community.",
    roles: ["Social media manager", "Community contributor", "Comment moderator", "Audience researcher", "Other audience role"],
  },
  {
    id: "media",
    name: "Media & Multimedia",
    purpose: "Bring NovaPov to life in audio and video.",
    roles: ["Presenter", "Podcast contributor", "Interviewer", "Other media role"],
  },
] as const;

export type JoinCategoryId = (typeof JOIN_CATEGORIES)[number]["id"];

export const APPLICATION_STATUSES = ["New", "Under Review", "Shortlisted", "Contacted", "Accepted", "Not Selected", "Withdrawn"] as const;
