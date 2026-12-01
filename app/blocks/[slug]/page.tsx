import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BlockView from "@/components/BlockView";
import { blocks, getBlock } from "@/lib/blocks";

export const dynamicParams = false;

export function generateStaticParams() {
  return blocks.map((b) => ({ slug: b.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const block = getBlock((await params).slug);
  return block ? { title: block.name, description: block.description } : {};
}

export default async function BlockPage({ params }: Params) {
  const { slug } = await params;
  if (!getBlock(slug)) notFound();
  return (
    <Suspense fallback={<div className="mx-auto mt-20 h-[560px] max-w-7xl rounded-3xl bg-tactile-bg" />}>
      <BlockView slug={slug} />
    </Suspense>
  );
}
