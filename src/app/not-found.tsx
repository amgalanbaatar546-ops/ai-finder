import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";
import { getRequestDictionary } from "@/i18n/server";

export default async function NotFound() {
  const dict = await getRequestDictionary();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-5 text-center">
      <Logo />

      <div className="flex flex-col items-center gap-3">
        <p
          data-numeric
          className="text-7xl font-semibold tracking-[-0.04em] text-muted-foreground/20"
        >
          404
        </p>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{dict.notFound.title}</h1>
        <p className="max-w-md leading-relaxed text-pretty text-muted-foreground">
          {dict.notFound.description}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href={routes.home}>{dict.common.backToHome}</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link href={routes.dashboard}>{dict.common.goToDashboard}</Link>
        </Button>
      </div>
    </div>
  );
}
