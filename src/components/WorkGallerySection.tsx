import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { works, type Work } from "../data/works";
import { ProjectImage } from "./ProjectImage";

function WorkCardLink({
  work,
  children,
}: {
  work: Work;
  children: React.ReactNode;
}) {
  if (work.href && (work.isLive || work.locked)) {
    return (
      <Link to={work.href} className="block h-full">
        {children}
      </Link>
    );
  }

  return <div className="h-full">{children}</div>;
}

function WorkCover({ work }: { work: Work }) {
  if (work.locked) {
    return (
      <div className="relative grid h-full place-items-center bg-[#b8b3ac]">
        {work.heroImage && (
          <img loading="lazy" decoding="async"
            src={work.heroImage}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-contain opacity-70 blur-[6px]"
          />
        )}
        <span className="relative inline-flex items-center rounded-full bg-[#171717]/85 p-3 text-sm text-white">
          <Lock aria-hidden="true" size={20} strokeWidth={1.6} />
          <span className="work-access-label grid grid-cols-[1fr] motion-safe:transition-[grid-template-columns,opacity] motion-safe:duration-300">
            <span className="overflow-hidden whitespace-nowrap">
              <span className="pl-2 pr-1">Available upon request</span>
            </span>
          </span>
        </span>
      </div>
    );
  }

  return (
    <ProjectImage
      src={work.heroImage}
      alt={work.title}
      placeholderLabel={work.title}
      accent={work.accent}
      className={`h-full w-full object-cover ${work.coverPosition ?? ""} transition-transform duration-500 group-hover:scale-[1.02]`}
    />
  );
}

function WorkCard({ work, index }: { work: Work; index: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: Math.min(index, 2) * 0.035 }}
      tabIndex={work.locked && !work.href ? 0 : undefined}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black [a:hover_&]:shadow-[3px_3px_0px_rgba(17,17,17,0.12)]"
    >
      <div className="aspect-[8/5] w-full shrink-0 overflow-hidden bg-[#f3f3f3]">
        <WorkCover work={work} />
      </div>

      <div className="flex flex-1 flex-col px-4 py-3.5 md:px-6 md:py-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-medium tracking-tight text-[#111] md:text-xl">
            {work.title}
          </h3>
          {!work.isLive && (
            <span className="self-center font-mono text-[10px] uppercase tracking-widest text-gray-500">
              {work.locked ? "Private" : "Soon"}
            </span>
          )}
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-600 md:text-[15px]">
          {work.subtitle}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {work.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="font-mono text-[8px] uppercase tracking-wider text-gray-500"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.article>
  );
}

export function WorkGallerySection() {
  if (!works.length) return null;

  return (
    <section
      id="work"
      className="relative z-20 flex w-full flex-col items-center bg-[#fcfcfc] px-4 pb-8 pt-6 md:px-6 md:pb-10 md:pt-7 lg:px-8"
    >
      <motion.p
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        className="mx-auto mb-4 w-full max-w-[min(96vw,1760px)] font-mono text-[10px] uppercase tracking-[0.2em] md:mb-5"
      >
        <span className="text-gray-500">[ 02 ]</span>{" "}
        <span className="font-bold text-gray-900">Selected Work</span>
      </motion.p>

      {/* Put the second item of each pair underneath the first. Extra cards wrap normally. */}
      <div className="mx-auto grid w-full max-w-[min(96vw,1760px)] auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 sm:[&>:nth-child(2)]:row-start-2 md:gap-5 lg:grid-cols-3 lg:gap-6 lg:[&>:nth-child(4)]:row-start-2">
        {works.map((work, index) => (
          <WorkCardLink key={work.slug} work={work}>
            <WorkCard work={work} index={index} />
          </WorkCardLink>
        ))}
      </div>
    </section>
  );
}
