import React, { useState, useEffect, useRef } from 'react';
import { FaTimes, FaArrowUp } from 'react-icons/fa';
import { API_BASE_URL } from '../../services/api';

const CommentBottomSheet = ({ veedId, isOpen, onClose, theme }) => {
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [posting, setPosting] = useState(false);
    const bottomSheetRef = useRef(null);

    // Format date helper
    const formatDate = (timestamp) => {
        if (!timestamp) return '';
        try {
            const date = new Date(timestamp);
            const now = new Date();
            const diff = (now - date) / 1000; // seconds

            if (diff < 60) return 'Just now';
            if (diff < 3600) return `${Math.floor(diff / 60)}m`;
            if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
            return `${Math.floor(diff / 86400)}d`;
        } catch {
            return '';
        }
    };

    // Fetch comments
    useEffect(() => {
        if (!isOpen || !veedId) return;

        const fetchComments = async () => {
            setLoading(true);
            try {
                const authToken = localStorage.getItem('authToken');
                const headers = {};
                if (authToken) {
                    headers['Authorization'] = authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`;
                }

                const response = await fetch(`${API_BASE_URL}/comments/${veedId}`, { headers });
                if (response.ok) {
                    const data = await response.json();
                    const commentsList = Array.isArray(data) ? data : (data.comments || []);
                    setComments(commentsList);
                } else {
                    console.error('Failed to fetch comments');
                }
            } catch (error) {
                console.error('Error fetching comments:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchComments();

        // Optional: Polling
        const interval = setInterval(fetchComments, 5000);
        return () => clearInterval(interval);

    }, [isOpen, veedId]);

    // Handle Post Comment
    const handlePostComment = async () => {
        if (!newComment.trim()) return;

        setPosting(true);
        try {
            const authToken = localStorage.getItem('authToken');
            if (!authToken) {
                alert('Please login to comment');
                return;
            }

            const payload = {
                news_id: String(veedId),
                user_comment: newComment.trim()
            };

            const response = await fetch(`${API_BASE_URL}/comments/`, {
                method: 'POST',
                headers: {
                    'Authorization': authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const newCommentData = await response.json();
                const formattedComment = {
                    ...newCommentData,
                    user_name: newCommentData.user_name || 'You',
                    created_at: newCommentData.created_at || new Date().toISOString()
                };
                setComments(prev => [formattedComment, ...prev]);
                setNewComment('');
            } else {
                console.error('Failed to post comment');
                alert('Failed to post comment');
            }
        } catch (error) {
            console.error('Error posting comment:', error);
            alert('Error posting comment');
        } finally {
            setPosting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="absolute inset-x-0 bottom-0 top-[40%] z-50 rounded-t-3xl shadow-[0_-5px_30px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden animate-slide-up bg-white dark:bg-[#121212]"
            onClick={(e) => e.stopPropagation()}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-white/10 shrink-0">
                <h3 className="font-bold text-sm dark:text-gray-200">
                    Comments <span className="text-xs font-normal text-gray-500">({comments.length})</span>
                </h3>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                    }}
                    className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                >
                    <FaTimes className="text-gray-500 dark:text-gray-400" size={14} />
                </button>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-white/20">
                {loading ? (
                    <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="text-center py-10 text-gray-500 text-sm">
                        No comments yet. Be the first to say something!
                    </div>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id || Math.random()} className="flex gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                {comment.user_name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-xs font-bold text-gray-900 dark:text-gray-200">
                                        {comment.user_name || 'User'}
                                    </span>
                                    <span className="text-[10px] text-gray-500">
                                        {formatDate(comment.created_at)}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-700 dark:text-gray-300 mt-0.5 leading-relaxed">
                                    {comment.user_comment}
                                </p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#121212] shrink-0 pb-safe">
                <div className="flex items-center gap-2 bg-gray-100 dark:bg-[#1E1E1E] rounded-full px-4 py-2">
                    <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 bg-transparent text-sm border-none focus:outline-none text-gray-900 dark:text-white placeholder-gray-500"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handlePostComment();
                        }}
                    />
                    <button
                        onClick={handlePostComment}
                        disabled={!newComment.trim() || posting}
                        className={`p-2 rounded-full ${newComment.trim() ? 'bg-blue-600 text-white' : 'bg-gray-300 dark:bg-white/10 text-gray-500'} transition-all`}
                    >
                        {posting ? (
                            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                            <FaArrowUp size={12} />
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CommentBottomSheet;
