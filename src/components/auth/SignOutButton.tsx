import { signOut } from "@/lib/auth/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-elevated/60 px-5 text-[0.9375rem] font-medium text-fg transition-colors hover:border-fg-2/50 hover:bg-elevated motion-reduce:transition-none"
      >
        Log out
      </button>
    </form>
  );
}
