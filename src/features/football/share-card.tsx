import { useRef, useState, type ReactNode } from "react";
import { Download, MessageCircle, LoaderCircle, Trophy, Fish } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BrandLogo } from "./brand-logo";

export interface FifaCardData {
  variant: "mvp" | "bagre";
  rating: number | string;
  positionShort: string;
  nickname: string;
  groupName: string;
  matchDate: string;
  initials: string;
  stats: {
    nota: string;
    gols: number;
    assist: number;
    ritmo: number;
    chute: number;
    passe: number;
  };
}

export function ShareCard({
  open,
  onClose,
  title,
  subtitle,
  filename,
  text,
  fifa,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  filename: string;
  text: string;
  fifa?: FifaCardData;
  children?: ReactNode;
}) {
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
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (share) toast.success("Imagem baixada. Anexe o card na conversa do WhatsApp.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        toast.error(error instanceof Error ? error.message : "Não foi possível gerar o card.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{subtitle}</DialogDescription>

        {fifa ? (
          <div className="flex justify-center py-2">
            <div ref={ref} className={`fut-card fut-card--${fifa.variant}`}>
              <div className="fut-card__shine" />
              <div className="fut-card__top">
                <div className="fut-card__meta">
                  <span className="fut-card__ovr">{fifa.rating}</span>
                  <span className="fut-card__pos">{fifa.positionShort}</span>
                  <div className="fut-card__divider" />
                  <BrandLogo className="fut-card__crest" decorative />
                  <span className="fut-card__badge-tag">
                    {fifa.variant === "mvp" ? (
                      <>
                        <Trophy className="h-3 w-3" /> MVP
                      </>
                    ) : (
                      <>
                        <Fish className="h-3 w-3" /> BAGRE
                      </>
                    )}
                  </span>
                </div>

                <div className="fut-card__portrait">
                  <div className="fut-card__avatar">{fifa.initials}</div>
                </div>
              </div>

              <div className="fut-card__nameplate">
                <h2>{fifa.nickname}</h2>
                <span>
                  {fifa.groupName} · {fifa.matchDate}
                </span>
              </div>

              <div className="fut-card__stats">
                <div>
                  <strong>{fifa.stats.nota}</strong>
                  <span>NOT</span>
                </div>
                <div>
                  <strong>{fifa.stats.gols}</strong>
                  <span>GOL</span>
                </div>
                <div>
                  <strong>{fifa.stats.assist}</strong>
                  <span>ASS</span>
                </div>
                <div>
                  <strong>{fifa.stats.ritmo}</strong>
                  <span>RIT</span>
                </div>
                <div>
                  <strong>{fifa.stats.chute}</strong>
                  <span>CHU</span>
                </div>
                <div>
                  <strong>{fifa.stats.passe}</strong>
                  <span>PAS</span>
                </div>
              </div>

              <div className="fut-card__footer">BORAFUT FC · OFICIAL</div>
            </div>
          </div>
        ) : (
          <div ref={ref} className="football-share-card">
            <div className="share-brand">
              <BrandLogo decorative />
              <span>
                BORAFUT <strong>FC</strong>
              </span>
            </div>
            <span className="eyebrow">{title}</span>
            {children}
            <div className="share-card-footer">BoraFut FC · Dentro de campo, juntos.</div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => exportCard(true)}>
            {busy ? <LoaderCircle className="animate-spin" /> : <MessageCircle />}
            Compartilhar imagem
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => exportCard(false)}>
            <Download />
            Baixar card
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}