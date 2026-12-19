import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { X, Heart, Trash2, Send, CornerDownRight, BadgeCheck } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import { adjustPostCommentCount } from "@/redux/slices/socialSlice";

const SocialCommentDrawer = ({ post, currentUserId, onClose, onCommentDelta }) => {
  const dispatch = useDispatch();
  const router = useRouter();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [replyTarget, setReplyTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const postId = post?._id;
  const postAuthorId = post?.author?._id || post?.author;

  useEffect(() => {
    if (!postId) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await axiosInstance.get(`/api/social/posts/${postId}/comments?page=1&limit=30`);
        if (active) setComments(data.comments || []);
      } catch {
        if (active) toast.error("Failed to load comments");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [postId]);

  if (!post) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUserId) {
      toast.info("Please sign in to comment");
      router.push("/user/login");
      return;
    }
    const clean = text.trim();
    if (!clean) return;

    setSubmitting(true);
    try {
      const { data } = await axiosInstance.post(`/api/social/posts/${postId}/comments`, {
        text: clean,
        parentComment: replyTarget?._id || null,
      });
      const created = data.comment;
      if (created) {
        if (replyTarget?._id) {
          setComments((prev) =>
            prev.map((c) =>
              c._id === replyTarget._id
                ? { ...c, replies: [...(c.replies || []), created], repliesCount: (c.repliesCount || 0) + 1 }
                : c
            )
          );
        } else {
          setComments((prev) => [{ ...created, replies: [] }, ...prev]);
        }
        dispatch(adjustPostCommentCount({ postId, delta: 1 }));
        if (onCommentDelta) onCommentDelta(1);
      }
      setText("");
      setReplyTarget(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (commentId, isReply = false, parentId = null) => {
    if (!currentUserId) {
      toast.info("Sign in to like comments");
      return;
    }
    try {
      const { data } = await axiosInstance.post(`/api/social/comments/${commentId}/like`);
      const liked = Boolean(data.liked);
      const likesCount = Number(data.likesCount ?? 0);

      setComments((prev) =>
        prev.map((c) => {
          if (!isReply && c._id === commentId) {
            return { ...c, liked, viewerLiked: liked, likesCount };
          }
          if (isReply && c._id === parentId) {
            return {
              ...c,
              replies: (c.replies || []).map((r) =>
                r._id === commentId ? { ...r, liked, viewerLiked: liked, likesCount } : r
              ),
            };
          }
          return c;
        })
      );
    } catch {
      // ignore
    }
  };

  const handleDelete = async (commentId, isReply = false, parentId = null) => {
    try {
      await axiosInstance.delete(`/api/social/comments/${commentId}`);
      if (isReply && parentId) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === parentId
              ? { ...c, replies: (c.replies || []).filter((r) => r._id !== commentId) }
              : c
          )
        );
      } else {
        setComments((prev) => prev.filter((c) => c._id !== commentId));
      }
      dispatch(adjustPostCommentCount({ postId, delta: -1 }));
      if (onCommentDelta) onCommentDelta(-1);
      toast.success("Comment removed");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Cannot delete comment");
    }
  };

  const renderComment = (item, isReply = false, parentId = null) => {
    const prof = item.authorProfile || {};
    const cAuthorId = item.author?._id || item.author;
    const canDelete =
      currentUserId &&
      (String(currentUserId) === String(cAuthorId) || String(currentUserId) === String(postAuthorId));

    return (
      <div key={item._id} className={`flex gap-2.5 ${isReply ? "ml-8 mt-2.5 pl-3 border-l-2 border-gray-100" : ""}`}>
        <Link href={prof.handle ? `/social/u/${prof.handle}` : "#"} className="shrink-0">
          <div className="w-8 h-8 rounded-full overflow-hidden bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
            {prof.avatarUrl ? (
              <img src={prof.avatarUrl} alt={prof.displayName} className="w-full h-full object-cover" />
            ) : (
              (prof.displayName || prof.handle || "U").slice(0, 2).toUpperCase()
            )}
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="bg-gray-50 rounded-2xl px-3.5 py-2">
            <div className="flex items-center gap-1 flex-wrap">
              <Link href={prof.handle ? `/social/u/${prof.handle}` : "#"} className="text-xs font-bold text-gray-900 hover:underline">
                {prof.displayName || "Member"}
              </Link>
              {prof.isVerified && <BadgeCheck size={12} className="text-emerald-600" />}
              <span className="text-[11px] text-gray-400">@{prof.handle || "user"}</span>
            </div>
            <p className="text-sm text-gray-800 mt-0.5 break-words">{item.text}</p>
          </div>

          <div className="flex items-center gap-4 px-2 mt-1 text-xs text-gray-500">
            <button
              type="button"
              onClick={() => handleToggleLike(item._id, isReply, parentId)}
              className={`inline-flex items-center gap-1 hover:text-red-600 cursor-pointer ${
                (item.liked ?? item.viewerLiked) ? "text-red-600 font-semibold" : ""
              }`}
            >
              <Heart size={12} fill={(item.liked ?? item.viewerLiked) ? "currentColor" : "none"} />
              <span>{item.likesCount || 0}</span>
            </button>

            {!isReply && (
              <button
                type="button"
                onClick={() => setReplyTarget({ _id: item._id, handle: prof.handle || "member" })}
                className="inline-flex items-center gap-1 hover:text-emerald-600 font-medium cursor-pointer"
              >
                <CornerDownRight size={12} /> Reply
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => handleDelete(item._id, isReply, parentId)}
                className="inline-flex items-center gap-1 text-gray-400 hover:text-red-600 cursor-pointer"
                aria-label="Delete comment"
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="bg-white w-full md:max-w-lg rounded-t-2xl md:rounded-2xl max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h3 className="text-sm font-bold text-gray-900">
            Comments ({post.commentsCount || comments.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
            aria-label="Close comments"
          >
            <X size={18} />
          </button>
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex gap-2.5 animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-gray-200" />
                  <div className="flex-1 h-12 rounded-2xl bg-gray-100" />
                </div>
              ))}
            </div>
          ) : comments.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-10">No comments yet. Start the conversation!</p>
          ) : (
            comments.map((comment) => (
              <div key={comment._id}>
                {renderComment(comment, false, null)}
                {(comment.replies || []).map((reply) => renderComment(reply, true, comment._id))}
              </div>
            ))
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="border-t border-gray-200 p-3 bg-white rounded-b-2xl">
          {replyTarget && (
            <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg mb-2">
              <span>Replying to @{replyTarget.handle}</span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="font-semibold hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={replyTarget ? `Reply to @${replyTarget.handle}...` : "Write a comment..."}
              maxLength={1000}
              className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={submitting || !text.trim()}
              aria-label="Send comment"
              className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
            >
              <Send size={16} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SocialCommentDrawer;
