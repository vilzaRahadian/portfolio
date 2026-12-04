import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  MouseEvent,
} from "react";
import { motion, animate } from "framer-motion";
import {
  profileData,
  designExperienceData,
  musicExperienceData,
  designProjects,
  musicProjects,
  ProjectItem,
  ExperienceItem,
} from "./data/portfolioData";
import { CreativeArtwork } from "./components/CreativeArtwork";

const allProjects: ProjectItem[] = [...designProjects, ...musicProjects];

type ViewState =
  | { type: "home" }
  | { type: "about" }
  | { type: "project"; projectId: string };

type TitleSnapshot = {
  id: string;
  top: number;
};

function useIsMobile(breakpoint = 760) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= breakpoint : false,
  );

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [breakpoint]);

  return isMobile;
}

type SidebarProps = {
  view: ViewState;
  sidebarMode: "main" | "project";
  isMobile: boolean;
  onSelectHome: () => void;
  onSelectAbout: () => void;
  onSelectProject: (id: string) => void;
  onBackToMenu: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (val: boolean) => void;
};

function Sidebar({
  view,
  sidebarMode,
  isMobile,
  onSelectHome,
  onSelectAbout,
  onSelectProject,
  onBackToMenu,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
}: SidebarProps) {
  const titleSnapshotRef = useRef<TitleSnapshot | null>(null);
  const returningIdRef = useRef<string | null>(null);
  const projectTitleRef = useRef<HTMLHeadingElement | null>(null);
  const listTitleRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const isAboutActive = view.type === "about";
  const activeProjectId = view.type === "project" ? view.projectId : null;

  const activeProject =
    activeProjectId !== null
      ? allProjects.find((p) => p.id === activeProjectId) || null
      : null;

  const showProjectSidebar =
    !isMobile && sidebarMode === "project" && activeProject !== null;

  useLayoutEffect(() => {
    if (isMobile) return;
    const snapshot = titleSnapshotRef.current;
    if (!snapshot) return;

    if (showProjectSidebar && activeProject?.id === snapshot.id) {
      const targetEl = projectTitleRef.current;
      if (targetEl) {
        const targetRect = targetEl.getBoundingClientRect();
        const deltaY = snapshot.top - targetRect.top;

        if (Math.abs(deltaY) > 1) {
          animate(
            targetEl,
            { y: [deltaY, 0] },
            { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
          );
        }
      }
    } else if (!showProjectSidebar) {
      const targetEl = listTitleRefs.current[snapshot.id];
      if (targetEl) {
        const targetRect = targetEl.getBoundingClientRect();
        const deltaY = snapshot.top - targetRect.top;

        if (Math.abs(deltaY) > 1) {
          animate(
            targetEl,
            { y: [deltaY, 0] },
            { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
          );
        }
      }
    }

    const timer = window.setTimeout(() => {
      titleSnapshotRef.current = null;
      returningIdRef.current = null;
    }, 60);

    return () => window.clearTimeout(timer);
  }, [showProjectSidebar, activeProject?.id, isMobile]);

  const handleHome = () => {
    titleSnapshotRef.current = null;
    returningIdRef.current = null;
    onSelectHome();
    setIsMobileMenuOpen(false);
  };

  const handleAbout = () => {
    titleSnapshotRef.current = null;
    returningIdRef.current = null;
    onSelectAbout();
    setIsMobileMenuOpen(false);
  };

  const handleSelectProject = (
    id: string,
    e: MouseEvent<HTMLButtonElement>,
  ) => {
    if (!isMobile) {
      const spanEl = listTitleRefs.current[id] || e.currentTarget;
      const rect = spanEl.getBoundingClientRect();
      titleSnapshotRef.current = { id, top: rect.top };
      returningIdRef.current = null;
    }

    onSelectProject(id);
    setIsMobileMenuOpen(false);
  };

  const handleBack = () => {
    if (!isMobile && activeProject && projectTitleRef.current) {
      const rect = projectTitleRef.current.getBoundingClientRect();
      titleSnapshotRef.current = { id: activeProject.id, top: rect.top };
      returningIdRef.current = activeProject.id;
    }
    onBackToMenu();
  };

  return (
    <>
      <aside className="sidebar">
        <div
          className={`logo-container ${isMobileMenuOpen ? "menu-open" : ""} ${
            view.type === "home" ? "is-home" : ""
          }`}
        >
          <button
            className="name name-button"
            type="button"
            onClick={handleHome}
            aria-label="Home"
          >
            {profileData.name}
          </button>
        </div>

        <div
          className={`sidebar-menu-overlay ${isMobileMenuOpen ? "is-open" : ""}`}
        >
          <div className="sidebar-views-wrapper">
            {!showProjectSidebar ? (
              <div className="menu-sections">
                <motion.div
                  className="about-nav"
                  initial={false}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25 }}
                >
                  <button
                    type="button"
                    className={isAboutActive ? "is-active" : undefined}
                    onClick={handleAbout}
                    aria-current={isAboutActive ? "page" : undefined}
                  >
                    About &amp; Experience
                  </button>
                </motion.div>

                <section className="work-section design-work">
                  <h2>Design Selected Work</h2>
                  <ul>
                    {designProjects.map((project) => {
                      const isActive = activeProjectId === project.id;
                      const isReturning = returningIdRef.current === project.id;
                      return (
                        <li key={project.id}>
                          <motion.button
                            type="button"
                            className={isActive ? "is-active" : undefined}
                            onClick={(e) => handleSelectProject(project.id, e)}
                            aria-current={isActive ? "page" : undefined}
                            initial={{ opacity: isReturning ? 1 : 0 }}
                            animate={{ opacity: 1 }}
                            transition={{
                              duration: 0.28,
                              delay: isReturning ? 0 : 0.06,
                            }}
                          >
                            <span
                              ref={(el) => {
                                listTitleRefs.current[project.id] = el;
                              }}
                              className="project-title-shared"
                            >
                              {project.sidebarTitle}
                            </span>
                          </motion.button>
                        </li>
                      );
                    })}
                  </ul>
                </section>

                <section className="work-section music-work">
                  <h2>Music &amp; Show Selected Work</h2>
                  <ul>
                    {musicProjects.map((project) => {
                      const isActive = activeProjectId === project.id;
                      const isReturning = returningIdRef.current === project.id;
                      return (
                        <li key={project.id}>
                          <motion.button
                            type="button"
                            className={isActive ? "is-active" : undefined}
                            onClick={(e) => handleSelectProject(project.id, e)}
                            aria-current={isActive ? "page" : undefined}
                            initial={{ opacity: isReturning ? 1 : 0 }}
                            animate={{ opacity: 1 }}
                            transition={{
                              duration: 0.28,
                              delay: isReturning ? 0 : 0.06,
                            }}
                          >
                            <span
                              ref={(el) => {
                                listTitleRefs.current[project.id] = el;
                              }}
                              className="project-title-shared"
                            >
                              {project.sidebarTitle}
                            </span>
                          </motion.button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            ) : (
              activeProject && (
                <div className="project-sidebar-view">
                  <motion.button
                    type="button"
                    className="back-btn"
                    onClick={handleBack}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25, delay: 0.12 }}
                  >
                    &lt; Back
                  </motion.button>

                  <div className="project-sidebar-content">
                    <h3
                      ref={projectTitleRef}
                      className="project-sidebar-title project-title-shared"
                    >
                      {activeProject.sidebarTitle}
                    </h3>
                    <motion.p
                      className="project-desc"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.28, delay: 0.14 }}
                    >
                      {activeProject.description}
                    </motion.p>
                  </div>

                  <motion.table
                    className="project-meta-table"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.28, delay: 0.18 }}
                  >
                    <tbody>
                      <tr>
                        <th>YEAR</th>
                        <td>{activeProject.year || "—"}</td>
                      </tr>
                      <tr>
                        <th>CLIENT</th>
                        <td>{activeProject.client || "—"}</td>
                      </tr>
                      <tr>
                        <th>DISCIPLINE</th>
                        <td className="discipline-col">
                          {activeProject.discipline
                            ? activeProject.discipline
                                .split("\n")
                                .map((item) => item.trim())
                                .filter(Boolean)
                                .join(" • ")
                            : "—"}
                        </td>
                      </tr>
                    </tbody>
                  </motion.table>
                </div>
              )
            )}
          </div>

          <address className="contact">
            <a href={`mailto:${profileData.email}`}>{profileData.email}</a>
            <a href={`tel:${profileData.phoneRaw}`}>{profileData.phone}</a>
          </address>
        </div>
      </aside>

      <button
        type="button"
        className={`mobile-menu-btn ${isMobileMenuOpen ? "is-open" : ""}`}
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? "Close" : "Menu"}
      </button>
    </>
  );
}

function MobileProjectDrawer({ project }: { project: ProjectItem }) {
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    setIsExpanded(true);
  }, [project.id]);

  return (
    <section className="mobile-project-drawer" aria-label="Project description">
      <div className="mobile-drawer-header">
        <h2 className="mobile-drawer-title">{project.title}</h2>
        <button
          type="button"
          className="mobile-drawer-toggle"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
        >
          {isExpanded ? "[CLOSE]" : "[EXPAND]"}
        </button>
      </div>

      <motion.div
        initial={false}
        animate={{
          height: isExpanded ? "auto" : 0,
          opacity: isExpanded ? 1 : 0,
        }}
        transition={{
          height: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
          opacity: { duration: 0.24, ease: "easeOut" },
        }}
        style={{ overflow: "hidden" }}
      >
        <p className="mobile-drawer-desc">{project.description}</p>
      </motion.div>
    </section>
  );
}

function ExperienceSection({
  title,
  items,
}: {
  title: string;
  items: ExperienceItem[];
}) {
  return (
    <section className="experience-group">
      <h2 className="experience-section-title">{title}</h2>
      <div className="experience-list">
        {items.map((item) => (
          <article className="experience" key={`${item.company}-${item.year}`}>
            <p className="company">{item.company}</p>
            <p className="role">{item.role}</p>
            <p className="year">{item.year}</p>
            <div className="experience-copy">
              {item.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
              {item.clients && (
                <div className="clients">
                  <h3>{item.clientsLabel || "KEY CLIENTS"}</h3>
                  <p>{item.clients}</p>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function AboutExperience() {
  return (
    <main className="resume view">
      <p className="intro">{profileData.intro}</p>

      <div className="skills" aria-label="Areas of expertise">
        {profileData.skills.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>

      <ExperienceSection
        title="Design & Brand Experience"
        items={designExperienceData}
      />

      <ExperienceSection
        title="Music & Show Experience"
        items={musicExperienceData}
      />
    </main>
  );
}

function getYouTubeId(url: string): string | null {
  const cleanUrl = url.split("#")[0];
  const match = cleanUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([^&?/]+)/,
  );
  return match ? match[1] : null;
}

const resolveAssetUrl = (url: string): string => {
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("http")) return trimmed;
  return `${import.meta.env.BASE_URL}${trimmed.replace(/^\/+/, "")}`;
};

function LoopingVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const restartVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.play().catch(() => {});
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.play().catch(() => {});

    const watchdog = window.setInterval(() => {
      if (!video) return;
      if (
        video.ended ||
        (video.duration > 0 && video.duration - video.currentTime <= 0.08)
      ) {
        video.currentTime = 0;
        video.play().catch(() => {});
      } else if (video.paused && video.readyState >= 2) {
        video.play().catch(() => {});
      }
    }, 250);

    return () => window.clearInterval(watchdog);
  }, [src]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    if (video.duration - video.currentTime <= 0.08) {
      restartVideo();
    }
  };

  return (
    <video
      ref={videoRef}
      src={src}
      className="project-media project-video-native"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      onTimeUpdate={handleTimeUpdate}
      onEnded={restartVideo}
    />
  );
}

function Project({ project }: { project: ProjectItem }) {
  return (
    <main className="project view">
      <div className="project-gallery">
        {project.images.map((rawUrl, index) => {
          if (!rawUrl) {
            return (
              <div
                key={index}
                className="project-media"
                aria-label="Project image placeholder"
              />
            );
          }

          const mediaUrl = resolveAssetUrl(rawUrl);
          const ytId = getYouTubeId(mediaUrl);

          if (ytId) {
            const isSilentLoop = /#loop\b/i.test(mediaUrl);
            const src = isSilentLoop
              ? `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&rel=0&iv_load_policy=3&playsinline=1`
              : `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&playsinline=1`;

            return (
              <div
                key={index}
                className={`project-media project-video-wrapper ${
                  isSilentLoop ? "is-loop" : ""
                }`}
              >
                <iframe
                  className="project-video"
                  src={src}
                  title={`${project.title} video ${index + 1}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  tabIndex={isSilentLoop ? -1 : 0}
                />
              </div>
            );
          }

          if (/\.(mp4|webm|ogg)(\?[^#]*)?(#.*)?$/i.test(mediaUrl)) {
            const hasSound = /#sound\b/i.test(mediaUrl);
            if (hasSound) {
              return (
                <video
                  key={index}
                  src={mediaUrl}
                  className="project-media project-video-player"
                  controls
                  playsInline
                  preload="metadata"
                />
              );
            }
            return <LoopingVideo key={index} src={mediaUrl} />;
          }

          if (/\.pdf(\?[^#]*)?(#.*)?$/i.test(mediaUrl)) {
            return (
              <div key={index} className="project-pdf-container">
                <iframe
                  src={`${mediaUrl}#view=FitH`}
                  title={`${project.title} deck ${index + 1}`}
                  className="project-media project-pdf"
                />
                <a
                  href={mediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-pdf-link"
                >
                  [OPEN DECK IN NEW TAB ↗]
                </a>
              </div>
            );
          }

          return (
            <img
              key={index}
              src={mediaUrl}
              alt={`${project.title} ${index + 1}`}
              className="project-media project-image"
              loading="lazy"
            />
          );
        })}
      </div>
    </main>
  );
}

export default function App() {
  const [view, setView] = useState<ViewState>({ type: "home" });
  const [sidebarMode, setSidebarMode] = useState<"main" | "project">("main");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile(760);

  const activeProject =
    view.type === "project"
      ? allProjects.find((p) => p.id === view.projectId) || null
      : null;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
  }, [isMobileMenuOpen]);

  return (
    <div className="portfolio-shell">
      <Sidebar
        view={view}
        sidebarMode={sidebarMode}
        isMobile={isMobile}
        onSelectHome={() => {
          setView({ type: "home" });
          setSidebarMode("main");
        }}
        onSelectAbout={() => {
          setView({ type: "about" });
          setSidebarMode("main");
        }}
        onSelectProject={(id) => {
          setView({ type: "project", projectId: id });
          setSidebarMode("project");
        }}
        onBackToMenu={() => {
          setSidebarMode("main");
        }}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />
      <div className="content-scroll-area" ref={scrollContainerRef}>
        {view.type === "home" && (
          <CreativeArtwork
            onSelectProject={(id) => {
              setView({ type: "project", projectId: id });
              setSidebarMode("project");
            }}
          />
        )}
        {view.type === "about" && <AboutExperience />}
        {view.type === "project" && activeProject && (
          <Project project={activeProject} />
        )}
      </div>

      {isMobile && view.type === "project" && activeProject && (
        <MobileProjectDrawer project={activeProject} />
      )}
    </div>
  );
}
