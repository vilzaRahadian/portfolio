import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  designProjects,
  musicProjects,
  ProjectItem,
} from "../data/portfolioData";

interface TrailMediaItem {
  indexLabel: string;
  projectId: string;
  projectTitle: string;
  src: string;
  isVideo: boolean;
}

interface ActiveCardState {
  el: HTMLDivElement;
  width: number;
  height: number;
  tilt: number;
}

const isYouTubeUrl = (url: string) =>
  /(?:youtu\.be\/|youtube\.com\/)/i.test(url);

const isVideoFile = (url: string) =>
  /\.(mp4|webm|ogg)(\?[^#]*)?(#.*)?$/i.test(url);

const normalizeMediaUrl = (url: string) => {
  const clean = url.split("#")[0].trim();
  if (!clean) return "";
  if (clean.startsWith("http")) return clean;
  return `${import.meta.env.BASE_URL}${clean.replace(/^\/+/, "")}`;
};

function buildCuratedPool(projects: ProjectItem[]): TrailMediaItem[] {
  const pool: TrailMediaItem[] = [];

  projects.forEach((project, pIdx) => {
    const validMedia = project.images
      .map((raw) => raw.trim())
      .filter((raw) => raw.length > 0 && !isYouTubeUrl(raw));

    if (validMedia.length === 0) return;

    // 1 media urutan pertama + 2 media acak dari tiap project
    const first = validMedia[0];
    const rest = validMedia.slice(1);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }

    const selected = [first, ...rest.slice(0, 2)];
    const indexLabel = String(pIdx + 1).padStart(2, "0");

    selected.forEach((rawUrl) => {
      const normalized = normalizeMediaUrl(rawUrl);
      pool.push({
        indexLabel,
        projectId: project.id,
        projectTitle: project.sidebarTitle,
        src: normalized,
        isVideo: isVideoFile(normalized),
      });
    });
  });

  // Acak urutan kemunculan antar-project supaya trail terasa organik
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool;
}

interface CreativeArtworkProps {
  onSelectProject?: (projectId: string) => void;
}

export function CreativeArtwork({ onSelectProject }: CreativeArtworkProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const trailLayerRef = useRef<HTMLDivElement | null>(null);

  const pool = useMemo(
    () => buildCuratedPool([...designProjects, ...musicProjects]),
    [],
  );

  const cursorPoolIdxRef = useRef<number>(0);
  const lastSpawnPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastSpawnTimeRef = useRef<number>(0);
  const lastInteractionRef = useRef<number>(0);
  const activeCardRef = useRef<ActiveCardState | null>(null);

  const [latestItem, setLatestItem] = useState<TrailMediaItem | null>(() =>
    pool.length > 0 ? pool[0] : null,
  );

  const releaseCardToTrail = useCallback(
    (cardState: ActiveCardState | null) => {
      if (!cardState) return;
      const { el, tilt } = cardState;

      const exitAnim = el.animate(
        [
          {
            opacity: 1,
            transform: `scale(1) rotate(${tilt}deg)`,
          },
          {
            opacity: 1,
            transform: `scale(1) rotate(${tilt}deg)`,
            offset: 0.45,
          },
          {
            opacity: 0,
            transform: `scale(0.92) translateY(10px) rotate(${tilt * 1.2}deg)`,
          },
        ],
        {
          duration: 950,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        },
      );

      exitAnim.onfinish = () => {
        el.remove();
      };
    },
    [],
  );

  const createActiveCard = useCallback(
    (x: number, y: number): ActiveCardState | null => {
      const layer = trailLayerRef.current;
      if (!layer || pool.length === 0) return null;

      const item = pool[cursorPoolIdxRef.current % pool.length];
      cursorPoolIdxRef.current += 1;
      setLatestItem(item);

      const isMobile = window.innerWidth <= 760;
      const cardWidth = isMobile ? 148 : 228;
      const cardHeight = Math.round(cardWidth * (9 / 16));
      const tilt = (Math.random() - 0.5) * 7; // -3.5deg s/d +3.5deg

      const card = document.createElement("div");
      card.className = "trail-card";
      card.style.width = `${cardWidth}px`;
      card.style.height = `${cardHeight}px`;
      card.style.left = `${x - cardWidth / 2}px`;
      card.style.top = `${y - cardHeight / 2}px`;
      card.style.opacity = "1";
      card.style.transform = `scale(1) rotate(${tilt}deg)`;

      if (item.isVideo) {
        const video = document.createElement("video");
        video.src = item.src;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.autoplay = true;
        video.preload = "auto";
        video.className = "trail-card-media";
        card.appendChild(video);
        video.play().catch(() => {});
      } else {
        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.projectTitle;
        img.draggable = false;
        img.className = "trail-card-media";
        card.appendChild(img);
      }

      layer.appendChild(card);

      // Batasi maksimal 14 kartu di layar agar performa tetap ringan
      while (layer.childElementCount > 14) {
        const oldest = layer.firstElementChild;
        if (oldest && oldest !== card) {
          oldest.remove();
        } else {
          break;
        }
      }

      // Animasi muncul saja, lalu stay di opacity: 1 selama masih di kursor
      card.animate(
        [
          {
            opacity: 0,
            transform: `scale(0.84) rotate(${tilt * 0.5}deg)`,
          },
          {
            opacity: 1,
            transform: `scale(1) rotate(${tilt}deg)`,
          },
        ],
        {
          duration: 180,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        },
      );

      return {
        el: card,
        width: cardWidth,
        height: cardHeight,
        tilt,
      };
    },
    [pool],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleMove = (clientX: number, clientY: number) => {
      const rect = stage.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const now = performance.now();

      lastInteractionRef.current = now;

      // Jika belum ada kartu aktif di kursor, buat baru
      if (!activeCardRef.current) {
        activeCardRef.current = createActiveCard(x, y);
        lastSpawnPosRef.current = { x, y };
        lastSpawnTimeRef.current = now;
        return;
      }

      // Selalu gerakkan kartu aktif mengikuti posisi kursor
      const current = activeCardRef.current;
      current.el.style.left = `${x - current.width / 2}px`;
      current.el.style.top = `${y - current.height / 2}px`;

      const lastPos = lastSpawnPosRef.current ?? { x, y };
      const minDistance = window.innerWidth <= 760 ? 58 : 82;
      const dist = Math.hypot(x - lastPos.x, y - lastPos.y);

      if (dist >= minDistance && now - lastSpawnTimeRef.current > 45) {
        // Lepas kartu lama di posisi terakhir agar menjadi trail dan fade-out
        releaseCardToTrail(current);

        // Buat kartu baru yang menempel di posisi kursor sekarang
        activeCardRef.current = createActiveCard(x, y);
        lastSpawnPosRef.current = { x, y };
        lastSpawnTimeRef.current = now;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      handleMove(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (activeCardRef.current) {
        releaseCardToTrail(activeCardRef.current);
        activeCardRef.current = null;
      }
      lastSpawnPosRef.current = null;
      handleMove(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      if (activeCardRef.current) {
        releaseCardToTrail(activeCardRef.current);
        activeCardRef.current = null;
      }
      lastSpawnPosRef.current = null;
    };

    // Ambient trail pelan khusus mobile ketika layar tidak disentuh selama 2.6 detik
    const ambientTimer = window.setInterval(() => {
      if (window.innerWidth > 760) return;
      if (performance.now() - lastInteractionRef.current < 2600) return;

      const rect = stage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const padX = rect.width * 0.24;
      const padY = rect.height * 0.28;
      const rx = padX + Math.random() * (rect.width - padX * 2);
      const ry = padY + Math.random() * (rect.height - padY * 2);

      const ambientCard = createActiveCard(rx, ry);
      releaseCardToTrail(ambientCard);
    }, 1500);

    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.clearInterval(ambientTimer);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [createActiveCard, releaseCardToTrail]);

  return (
    <div
      ref={stageRef}
      className="home-artwork home-statement-stage"
      aria-label="Creative statement and interactive archive trail"
    >
      {/* Bar metadata atas */}
      <div className="statement-topbar">
        <span>ART DIRECTION &amp; BRAND SYSTEMS</span>
        <span>BANDUNG / JAKARTA</span>
      </div>

      {/* Layer tempat munculnya jejak gambar/video */}
      <div ref={trailLayerRef} className="trail-layer" aria-hidden="true" />

      {/* Tipografi Statement Utama */}
      <div className="statement-center">
        <h1 className="statement-headline">
          Unearthing <span className="statement-accent">brand DNA</span> through
          cohesive identity systems, art direction, and motion.
        </h1>
      </div>

      {/* Bar metadata bawah & tombol akses cepat ke project aktif */}
      <div className="statement-bottombar">
        <span className="statement-hint">MOVE CURSOR TO EXPLORE ARCHIVE</span>

        {latestItem && (
          <button
            type="button"
            className="statement-active-project"
            onClick={() => onSelectProject?.(latestItem.projectId)}
          >
            <span className="statement-index">[{latestItem.indexLabel}]</span>{" "}
            <span>{latestItem.projectTitle}</span>
          </button>
        )}
      </div>
    </div>
  );
}
