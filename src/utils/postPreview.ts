export type AnyPost = {
  id: string;
  title?: string;
  content?: string;
  images?: string[];
  blocks?: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; url: string; widthPct?: number; aspectRatio?: number }
  >;
};

export function firstImageFrom(post: AnyPost): string | undefined {
  if (post.blocks && Array.isArray(post.blocks)) {
    const img = post.blocks.find((b: any) => b?.type === 'image' && b?.url);
    return (img as any)?.url as string | undefined;
  }
  return post.images?.[0];
}

export function textPreviewFrom(post: AnyPost, maxLen = 120): string {
  let text = '';
  if (post.blocks && Array.isArray(post.blocks)) {
    text = post.blocks
      .filter((b: any) => b?.type === 'text' && typeof b?.text === 'string')
      .map((b: any) => b.text)
      .join('\n')
      .trim();
  } else if (typeof post.content === 'string') {
    text = post.content;
  }
  if (!text) return '';
  return text.length > maxLen ? text.slice(0, maxLen) + '…' : text;
}
