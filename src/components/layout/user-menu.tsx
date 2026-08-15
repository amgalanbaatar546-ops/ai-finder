"use client";

import { LayoutDashboard, LogOut, Package, Settings, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { signOutAction } from "@/actions/auth.actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/constants/routes";
import type { Dictionary } from "@/i18n";
import { initialsOf } from "@/utils/format";

export interface UserMenuProps {
  user: {
    name: string | null;
    email: string;
    image: string | null;
    isStaff: boolean;
  };
  dict: Dictionary["userMenu"];
}

export function UserMenu({ user, dict }: UserMenuProps) {
  const [isSigningOut, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label={dict.label}>
          <Avatar className="size-8">
            {user.image ? <AvatarImage src={user.image} alt="" /> : null}
            <AvatarFallback>{initialsOf(user.name, user.email)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-[15rem]">
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-2.5">
          {user.name ? (
            <span className="text-sm font-medium text-foreground">{user.name}</span>
          ) : null}
          <span className="truncate text-xs font-normal">{user.email}</span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href={routes.dashboard}>
              <LayoutDashboard />
              {dict.dashboard}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={routes.orders}>
              <Package />
              {dict.orders}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={routes.profile}>
              <User />
              {dict.profile}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={routes.settings}>
              <Settings />
              {dict.settings}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        {user.isStaff ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={routes.admin}>
                <ShieldCheck />
                {dict.adminPanel}
              </Link>
            </DropdownMenuItem>
          </>
        ) : null}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isSigningOut}
          onSelect={(event) => {
            // Keeps the menu mounted while the transition runs, so the item
            // does not disappear mid-action.
            event.preventDefault();
            startTransition(() => {
              void signOutAction();
            });
          }}
        >
          <LogOut />
          {isSigningOut ? dict.signingOut : dict.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
