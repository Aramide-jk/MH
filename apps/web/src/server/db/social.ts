import crypto from "node:crypto";
import { getPool } from "./client";

export type DbSocialComment = Readonly<{
  id: string;
  postId: string;
  author: Readonly<{ id: string; name: string }>;
  body: string;
  createdAt: string;
}>;

export async function findUserIdForAuth(authUserId: string): Promise<string | null> {
  const result = await getPool().query<{ id: string }>("SELECT id FROM users WHERE auth_user_id = $1 LIMIT 1", [authUserId]);
  return result.rows[0]?.id ?? null;
}

export async function listPostComments(postId: string): Promise<{ items: readonly DbSocialComment[]; comments: number } | null> {
  const pool = getPool();
  const [post, comments] = await Promise.all([
    pool.query<{ comments: number }>("SELECT comments FROM social_posts WHERE id = $1", [postId]),
    pool.query<{ id: string; post_id: string; user_id: string; name: string; body: string; created_at: Date }>("SELECT c.id, c.post_id, c.user_id, u.name, c.body, c.created_at FROM social_post_comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = $1 ORDER BY c.created_at DESC", [postId]),
  ]);
  if (!post.rows[0]) return null;
  return { comments: post.rows[0].comments, items: comments.rows.map((row) => ({ id: row.id, postId: row.post_id, author: { id: row.user_id, name: row.name }, body: row.body, createdAt: row.created_at.toISOString() })) };
}

export async function togglePostLike(postId: string, userId: string): Promise<{ likes: number; comments: number; liked: boolean } | null> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const post = await client.query<{ id: string }>("SELECT id FROM social_posts WHERE id = $1 FOR UPDATE", [postId]);
    if (!post.rows[0]) { await client.query("ROLLBACK"); return null; }
    const existing = await client.query("SELECT 1 FROM social_post_likes WHERE post_id = $1 AND user_id = $2", [postId, userId]);
    const liked = existing.rowCount === 0;
    if (liked) await client.query("INSERT INTO social_post_likes(post_id, user_id) VALUES($1, $2)", [postId, userId]);
    else await client.query("DELETE FROM social_post_likes WHERE post_id = $1 AND user_id = $2", [postId, userId]);
    const counts = await client.query<{ likes: number; comments: number }>("UPDATE social_posts SET likes = (SELECT COUNT(*)::integer FROM social_post_likes WHERE post_id = $1), comments = (SELECT COUNT(*)::integer FROM social_post_comments WHERE post_id = $1) WHERE id = $1 RETURNING likes, comments", [postId]);
    await client.query("COMMIT");
    return { ...counts.rows[0]!, liked };
  } catch (cause) { await client.query("ROLLBACK"); throw cause; } finally { client.release(); }
}

export async function addPostComment(postId: string, userId: string, body: string): Promise<{ comment: DbSocialComment; engagement: { likes: number; comments: number; liked: boolean } } | null> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const post = await client.query<{ id: string }>("SELECT id FROM social_posts WHERE id = $1 FOR UPDATE", [postId]);
    if (!post.rows[0]) { await client.query("ROLLBACK"); return null; }
    const id = `comment-${crypto.randomUUID()}`;
    const created = await client.query<{ created_at: Date; name: string }>("WITH inserted AS (INSERT INTO social_post_comments(id, post_id, user_id, body) VALUES($1, $2, $3, $4) RETURNING created_at) SELECT inserted.created_at, users.name FROM inserted JOIN users ON users.id = $3", [id, postId, userId, body]);
    const counts = await client.query<{ likes: number; comments: number; liked: boolean }>("UPDATE social_posts SET likes = (SELECT COUNT(*)::integer FROM social_post_likes WHERE post_id = $1), comments = (SELECT COUNT(*)::integer FROM social_post_comments WHERE post_id = $1) WHERE id = $1 RETURNING likes, comments, EXISTS(SELECT 1 FROM social_post_likes WHERE post_id = $1 AND user_id = $2) AS liked", [postId, userId]);
    await client.query("COMMIT");
    return { comment: { id, postId, author: { id: userId, name: created.rows[0]!.name }, body, createdAt: created.rows[0]!.created_at.toISOString() }, engagement: counts.rows[0]! };
  } catch (cause) { await client.query("ROLLBACK"); throw cause; } finally { client.release(); }
}
