"use client";
/**
 * The signed-in session: when it ends, a link to the public site and sign-out.
 * "Sign out of all devices" ends every management session (for example after
 * using a shared computer) and is explained in the menu itself.
 */
import { ChevronsUpDown, ExternalLink, LogOut, MonitorX } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { signOutAction } from "@/app/admin/login/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Addis_Ababa",
});

const item =
  "flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-[0.9375rem] text-ink outline-none focus:bg-cloud data-[highlighted]:bg-cloud [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:text-ink-muted";

export function AccountMenu({
  expiresAt,
  compact = false,
}: {
  expiresAt: string;
  compact?: boolean;
}) {
  const signOut = useRef<HTMLFormElement>(null);
  const signOutAll = useRef<HTMLFormElement>(null);
  const ends = DATE.format(new Date(expiresAt));

  return (
    <>
      <form ref={signOut} action={signOutAction} hidden />
      <form ref={signOutAll} action={signOutAction} hidden>
        <input type="hidden" name="scope" value="everywhere" />
      </form>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "flex items-center gap-3 rounded-xl text-left transition-colors outline-none hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-lime data-[state=open]:bg-white/[0.08]",
            compact ? "p-1" : "w-full p-2",
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime font-display text-sm font-semibold text-canopy-950"
          >
            EG
          </span>
          {compact ? (
            <span className="sr-only">Management account, signed in until {ends}</span>
          ) : (
            <>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold text-white">Management</span>
                <span className="text-xs text-mint-muted">Signed in until {ends}</span>
              </span>
              <ChevronsUpDown aria-hidden="true" className="size-4 text-mint-muted" />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={compact ? "bottom" : "top"}
          align={compact ? "end" : "start"}
          sideOffset={8}
          className="w-72 rounded-2xl border border-line bg-white p-1.5 text-ink shadow-float"
        >
          <DropdownMenuLabel className="px-3 pt-2 pb-2.5 font-normal">
            <span className="block text-sm font-semibold text-ink">Signed in to management</span>
            <span className="block text-[0.8125rem] text-ink-muted">
              Stays signed in on this device until {ends}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="mx-1.5 my-1 bg-line" />
          <DropdownMenuItem asChild className={item}>
            <Link href="/">
              <ExternalLink aria-hidden="true" />
              View the public site
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem className={item} onSelect={() => signOut.current?.requestSubmit()}>
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
          <DropdownMenuSeparator className="mx-1.5 my-1 bg-line" />
          <DropdownMenuItem className={item} onSelect={() => signOutAll.current?.requestSubmit()}>
            <MonitorX aria-hidden="true" />
            <span className="flex flex-col">
              Sign out of all devices
              <span className="text-[0.8125rem] leading-snug text-ink-muted">
                Ends every management session, including on other computers.
              </span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
