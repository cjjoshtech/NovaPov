export type FormState =
  | {
      status: "error" | "success";
      message?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      /** Non-sensitive values to put back in the form. Never passwords. */
      values?: Record<string, string>;
    }
  | undefined;
