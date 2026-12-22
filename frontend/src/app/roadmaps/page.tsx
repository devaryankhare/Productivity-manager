"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listRoadmaps, type RoadmapSummary } from "@/lib/api";

export default function RoadmapsPage() {
  const [items, setItems] = useState<RoadmapSummary[]>([]);
  const [message, setMessage] = useState("Loading roadmaps...");

  useEffect(() => {
    listRoadmaps().then(data => {
      setItems(data);
      setMessage(data.length ? "" : "No saved roadmaps yet.");
    }).catch(err => setMessage(err instanceof Error ? err.message : "Unable to load roadmaps."));
  }, []);

  return (
    <section className="mx-auto max-w-4xl p-8 space-y-5">
      <h1 className="text-3xl font-bold">Saved roadmaps</h1>
      <Link href="/goals/new" className="text-teal-700 underline">Create a goal</Link>
      {message && <p role="status">{message}</p>}
      {items.map(item => (
        <Link key={item._id} href={"/roadmaps/" + item._id}
          className="block rounded-2xl bg-white p-6 shadow hover:shadow-lg">
          <h2 className="text-xl font-semibold">{item.title}</h2>
          <p className="text-sm text-teal-700">{item.timeframe}</p>
          <p>{item.summary}</p>
        </Link>
      ))}
    </section>
  );
}
