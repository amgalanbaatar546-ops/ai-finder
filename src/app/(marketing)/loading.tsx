import { Container } from "@/components/shared/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Streaming fallback for the marketing shell.
 *
 * Mirrors the hero's dimensions so that when the real content streams in,
 * nothing moves — the difference between a page that feels fast and one that
 * feels janky is almost entirely layout stability.
 */
export default function MarketingLoading() {
  return (
    <Container className="flex flex-col items-center gap-6 pt-40">
      <Skeleton className="h-8 w-64 rounded-full" />
      <Skeleton className="h-20 w-full max-w-3xl rounded-2xl" />
      <Skeleton className="h-6 w-full max-w-xl" />
      <Skeleton className="mt-6 h-64 w-full max-w-2xl rounded-3xl" />
    </Container>
  );
}
