"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/design-system/components/button";

/** Lien de parrainage avec bouton de copie. */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="bg-surface-2 flex items-center gap-2 rounded-[12px] p-2 pl-3">
      <code className="text-fg-muted min-w-0 flex-1 truncate text-[0.875rem]" title={url}>
        {url}
      </code>
      <Button
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        {copied ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}
