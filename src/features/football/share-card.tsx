import { useRef, useState, type ReactNode } from "react";
import { Download, MessageCircle, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BrandLogo } from "./brand-logo";
export function ShareCard({ open, onClose, title, subtitle, filename, text, children }: { open: boolean; onClose: () => void; title: string; subtitle: string; filename: string; text: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  async function exportCard(share: boolean) {
    const node = ref.current;
    if (!node || busy) return;
    setBusy(true);
    try {
      await document.fonts.ready;
      await Promise.all(Array.from(node.querySelectorAll("img")).map((img) => img.decode()));
      const { toBlob } = await import("html-to-image");
      const blob = await toBlob(node, { pixelRatio: 3, skipFonts: true, cacheBust: false });
      if (!blob) throw new Error("Não foi possível gerar a imagem.");
      const file = new File([blob], `${filename}.png`, { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (share) toast.success("Imagem baixada. Anexe o card na conversa do WhatsApp.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) toast.error(error instanceof Error ? error.message : "Não foi possível gerar o card.");
    } finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={(value) => { if (!value) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{subtitle}</DialogDescription>
      <div ref={ref} className="football-share-card">
        <div className="share-brand"><BrandLogo decorative /><span>BORAFUT <strong>FC</strong></span></div>
        <span className="eyebrow">{title}</span>
        {children}
        <div className="share-card-footer">BoraFut FC · Dentro de campo, juntos.</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => exportCard(true)}>{busy ? <LoaderCircle className="animate-spin" /> : <MessageCircle />}Compartilhar imagem</Button>
        <Button variant="outline" disabled={busy} onClick={() => exportCard(false)}><Download />Baixar card</Button>
      </div>
    </DialogContent>
  </Dialog>;
}
