export const SCOPES = [
  { id: "stories:read", label: "Read published stories and its own drafts", on: true },
  { id: "stories:draft", label: "Write and edit its own hidden drafts", on: true },
  { id: "stories:submit", label: "Send its drafts to the Review Queue (a human still approves)", on: true },
  { id: "covers:upload", label: "Upload cover and story pictures", on: true },
  { id: "analytics:read", label: "Read site traffic numbers", on: true },
] as const;
