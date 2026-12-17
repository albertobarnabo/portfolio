import type { Metadata } from "next";
import Link from "next/link";
import { HOME_PATH, PROJECTS_PATH } from "@/data/routes";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="neo-pagehead neo-notfound" aria-labelledby="page-title">
      <div className="neo-wrap">
        <h1 id="page-title" className="neo-page-h1">Page not found</h1>
        <p className="neo-page-lede">This page doesn’t exist, or it has moved.</p>
        <div className="neo-ctas">
          <Link href={HOME_PATH} className="neo-btn neo-btn-blue">Home</Link>
          <Link href={PROJECTS_PATH} className="neo-btn neo-btn-ghost">See projects</Link>
        </div>
      </div>
    </section>
  );
}
