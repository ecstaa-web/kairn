import { cn } from "@/lib/cn";

/** Habillage typographique du contenu Markdown (HTML issu de fichiers du dépôt, HTML brut échappé). */
export function Prose({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={cn(
        "max-w-[42rem] text-[1.0625rem] leading-[1.75] text-fg-muted",
        "[&_h2]:text-fg [&_h2]:mt-14 [&_h2]:text-[1.75rem] [&_h2]:leading-tight [&_h3]:text-fg [&_h3]:mt-10 [&_h3]:text-[1.25rem]",
        "[&_p]:mt-5 [&_ul]:mt-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mt-2",
        "[&_strong]:text-fg [&_strong]:font-[620] [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2",
        "[&_code]:rounded-[6px] [&_code]:bg-surface-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em]",
        "[&_blockquote]:mt-6 [&_blockquote]:rounded-[12px] [&_blockquote]:bg-warn-soft [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote]:text-fg [&_blockquote_p]:mt-0",
        "[&_table]:mt-6 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:text-[0.9375rem] [&_th]:text-fg [&_th]:border-b [&_th]:border-border-strong [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-[600] [&_td]:border-b [&_td]:border-border [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
